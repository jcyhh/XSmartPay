export type KycStatus = 'SUCCESS' | 'PENDING' | 'INCOMPLETE' | 'FAILED' | 'DISABLED'

export interface KycResult {
    cardholder_id: string
    status: KycStatus
    kyc_reason: string
    idv_verification_url: string
    idv_url_expires_at: string
}

export interface KycFields {
    first_name: string
    last_name: string
    email: string
    date_of_birth: string
    gender: 'MALE' | 'FEMALE' | ''
    nationality: string
    identity_type: 'ID_CARD' | 'PASSPORT' | ''
    identity_number: string
}

export interface Cardholder extends KycResult, KycFields {
    id: number
    country_code: string
    country?: string
    phone?: string
    state?: string
    city?: string
    address?: string
    zipcode?: string
}

const statusViews = {
    SUCCESS: { label: '已通过', color: 'main', editable: true },
    PENDING: { label: '审核中', color: 'gray', editable: false },
    INCOMPLETE: { label: '待补充资料', color: 'red', editable: true },
    FAILED: { label: '审核未通过', color: 'red', editable: true },
    DISABLED: { label: '已禁用，请联系客服', color: 'red', editable: false },
    UPDATE_REQUIRED: { label: '待更新资料', color: 'red', editable: true }
} as const

const identityFields = ['date_of_birth', 'gender', 'nationality', 'identity_type', 'identity_number'] as const

// The API returns a masked number for an existing document.
function hasIdentity(item: Cardholder) {
    return identityFields.every(key => item[key]?.trim())
}

export function requiresEnrollment(item: Cardholder) {
    return item.status === 'SUCCESS' && !hasIdentity(item)
}

// Legacy holders with no identity data must provide the document on first enrollment.
export function requiresDocument(holder?: Cardholder) {
    return !holder || (requiresEnrollment(holder) && identityFields.every(key => !holder[key]?.trim()))
}

export function statusView(item: Cardholder) {
    return requiresEnrollment(item) ? statusViews.UPDATE_REQUIRED : statusViews[item.status]
}

export const needsRefresh = (item: KycResult) =>
    item.status === 'PENDING' || item.status === 'INCOMPLETE'

export const canOpenCard = (item: Cardholder) => item.status === 'SUCCESS' && hasIdentity(item)

export function verificationLink(item: KycResult, now = Date.now()) {
    if (item.status !== 'INCOMPLETE' || !item.idv_verification_url) return ''
    if (item.idv_url_expires_at && !(Date.parse(item.idv_url_expires_at) > now)) return ''
    try {
        const url = new URL(item.idv_verification_url)
        return url.protocol === 'https:' ? url.href : ''
    } catch {
        return ''
    }
}

export async function collectHolders(fetchPage: (page: number, size: number) => Promise<Cardholder[]>) {
    const items = new Map<string, Cardholder>()
    const size = 20
    for (let page = 1; ; page++) {
        const batch = await fetchPage(page, size)
        const before = items.size
        for (const item of batch) items.set(item.cardholder_id, item)
        if (batch.length < size || items.size === before) break
    }
    return [...items.values()]
}

export function initialFields(holder?: Cardholder): KycFields {
    return {
        first_name: holder?.first_name || '',
        last_name: holder?.last_name || '',
        email: holder?.email || '',
        date_of_birth: holder?.date_of_birth || '',
        gender: holder?.gender || '',
        nationality: holder?.nationality || '',
        identity_type: holder?.identity_type || '',
        identity_number: ''
    }
}

export function hasKycChanges(fields: KycFields, holder?: Cardholder, fileUrl?: string) {
    if (fileUrl) return true
    const original = initialFields(holder)
    return (Object.keys(original) as (keyof KycFields)[]).some(key =>
        fields[key].trim() !== original[key].trim()
    )
}

export function birthdayRange(today = new Date()) {
    const month = today.getMonth()
    const yearsAgo = (age: number) => {
        const year = today.getFullYear() - age
        const lastDay = new Date(year, month + 1, 0).getDate()
        return new Date(year, month, Math.min(today.getDate(), lastDay))
    }
    const minDate = yearsAgo(80)
    minDate.setDate(minDate.getDate() + 1)
    return { minDate, maxDate: yearsAgo(18) }
}

export function validBirthday(value: string, today = new Date()) {
    const date = new Date(value + 'T00:00:00Z')
    if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== value) return false
    const beforeBirthday = today.getMonth() < date.getUTCMonth()
        || (today.getMonth() === date.getUTCMonth() && today.getDate() < date.getUTCDate())
    const age = today.getFullYear() - date.getUTCFullYear() - Number(beforeBirthday)
    return age >= 18 && age < 80
}

const maxImageSize = 2 * 1024 * 1024
const isDocumentImage = (file: File) => file.size > 0
    && /\.(jpe?g|png)$/i.test(file.name)
    && (!file.type || ['image/jpeg', 'image/jpg', 'image/png'].includes(file.type))

export const validFile = (file: File) => isDocumentImage(file) && file.size <= maxImageSize

// Only browser-selected KYC images need local processing. Flutter returns an uploaded URL.
export async function prepareKycImage(file: File): Promise<File> {
    if (validFile(file)) return file
    if (!isDocumentImage(file)) throw new Error('证件文件格式或大小不符合要求')

    const source = URL.createObjectURL(file)
    try {
        const image = new Image()
        image.src = source
        await image.decode()
        const canvas = document.createElement('canvas')
        const context = canvas.getContext('2d')
        if (!context) throw new Error('操作失败')
        const longest = Math.max(image.naturalWidth, image.naturalHeight)
        for (const limit of [3072, 2400, 1920, 1440, 1080]) {
            const scale = Math.min(1, limit / longest)
            canvas.width = Math.max(1, Math.round(image.naturalWidth * scale))
            canvas.height = Math.max(1, Math.round(image.naturalHeight * scale))
            context.fillStyle = '#fff'
            context.fillRect(0, 0, canvas.width, canvas.height)
            context.drawImage(image, 0, 0, canvas.width, canvas.height)
            const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.9))
            if (blob && blob.size > 0 && blob.size <= maxImageSize) {
                return new File([blob], 'front.jpg', { type: 'image/jpeg' })
            }
        }
        throw new Error('证件文件格式或大小不符合要求')
    } finally {
        URL.revokeObjectURL(source)
    }
}

export function validDocumentUrl(value: string) {
    if (typeof value !== 'string' || value.length > 255 || /[\s\\]/.test(value)) return false
    if (/^\/(?![\/\\])/.test(value)) return value.length > 1
    try {
        const url = new URL(value)
        return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password
    } catch {
        return false
    }
}

export type KycRequest = Partial<Record<keyof KycFields | 'cardholder_id' | 'front_file', string>>

export function buildKycRequest(fields: KycFields, fileUrl?: string, holder?: Cardholder) {
    const data: KycRequest = {}
    if (holder) data.cardholder_id = holder.cardholder_id
    if (!holder) {
        if (Object.values(fields).some(value => !value.trim())) throw new Error('待补充资料')
    } else if (requiresEnrollment(holder)) {
        const missing = identityFields.some(key => !fields[key].trim() && !holder[key]?.trim())
        if (missing) throw new Error('待补充资料')
    }
    if (requiresDocument(holder) && !fileUrl) throw new Error('证件文件格式或大小不符合要求')
    for (const key of Object.keys(fields) as (keyof KycFields)[]) {
        const value = fields[key].trim()
        if (!value || value === holder?.[key]?.trim()) continue
        if (key === 'identity_number' && value.includes('*')) throw new Error('请填写完整的证件号码')
        if ((key === 'first_name' || key === 'last_name') && !/^[ -~]{1,40}$/.test(value)) {
            throw new Error('姓名仅限ASCII字符')
        }
        if (key === 'date_of_birth' && !validBirthday(value)) throw new Error('年龄须满18岁且未满80岁')
        data[key] = value
    }
    if (fileUrl !== undefined) {
        if (!validDocumentUrl(fileUrl)) throw new Error('证件文件格式或大小不符合要求')
        data.front_file = fileUrl
    }
    return data
}
