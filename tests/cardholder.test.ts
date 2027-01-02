import assert from 'node:assert/strict'
import test from 'node:test'
import {
    birthdayRange, buildKycRequest, canOpenCard, collectHolders, hasKycChanges, initialFields, needsRefresh, requiresEnrollment, statusView,
    validBirthday, validFile, prepareKycImage, verificationLink, type Cardholder
} from '../src/utils/cardholder'

const holder: Cardholder = {
    id: 42, cardholder_id: 'provider-uuid', status: 'SUCCESS',
    kyc_reason: '', idv_verification_url: '', idv_url_expires_at: '',
    first_name: 'Test', last_name: 'Example', email: 'test@example.org',
    gender: 'FEMALE', nationality: 'CN', country_code: 'CN',
    date_of_birth: '1990-01-01', identity_type: 'PASSPORT', identity_number: '****1234'
}
const imageUrl = '/uploads/sample.jpg'

test('reverting all fields and removing an attachment restores the original KYC form', () => {
    const original = initialFields(holder)
    const fields = { ...original }
    assert.equal(hasKycChanges(fields, holder), false)
    for (const key of Object.keys(fields) as (keyof typeof fields)[]) {
        assert.ok(hasKycChanges({ ...fields, [key]: fields[key] ? '' : 'NEW123' }, holder))
    }
    fields.first_name = 'New'
    fields.gender = 'MALE'
    fields.first_name = ' ' + original.first_name + ' '
    assert.ok(hasKycChanges(fields, holder))
    fields.gender = original.gender
    assert.ok(hasKycChanges(fields, holder, imageUrl))
    assert.equal(hasKycChanges(fields, holder), false)
    assert.equal(hasKycChanges(initialFields(), undefined), false)
})

test('creation submits the document URL and only KYC fields', () => {
    const fields = { ...initialFields(holder), identity_number: 'ABC1234' }
    const data = buildKycRequest(fields, imageUrl)
    assert.deepEqual(JSON.parse(JSON.stringify(data)), { ...fields, front_file: imageUrl })
    assert.throws(() => buildKycRequest(fields))
    assert.throws(() => buildKycRequest({ ...fields, first_name: '张' }, imageUrl))
    assert.throws(() => buildKycRequest({ ...fields, last_name: ' '.repeat(5) }, imageUrl))
    assert.throws(() => buildKycRequest({ ...fields, last_name: 'x'.repeat(41) }, imageUrl))
})

test('edits use provider ID, never echo the mask, and allow replacing documents', () => {
    const fields = initialFields(holder)
    assert.equal(fields.identity_number, '')
    fields.last_name = 'New'
    assert.deepEqual(buildKycRequest(fields, undefined, holder), {
        cardholder_id: holder.cardholder_id, last_name: 'New'
    })
    fields.identity_number = '****4321'
    assert.throws(() => buildKycRequest(fields, undefined, holder))
    fields.identity_number = 'NEW4321'
    const data = buildKycRequest(fields, imageUrl, holder)
    assert.equal(data.identity_number, 'NEW4321')
    assert.equal(data.front_file, imageUrl)
})

test('birthday picker excludes the 80th birthday and handles leap days', () => {
    assert.deepEqual(birthdayRange(new Date(2026, 11, 29)), {
        minDate: new Date(1946, 11, 30), maxDate: new Date(2008, 11, 29)
    })
    assert.deepEqual(birthdayRange(new Date(2024, 1, 29)), {
        minDate: new Date(1944, 2, 1), maxDate: new Date(2006, 1, 28)
    })
})

test('age limits use calendar birthdays', () => {
    const today = new Date(2026, 11, 29)
    assert.ok(validBirthday('2008-12-29', today))
    assert.ok(!validBirthday('2008-12-30', today))
    assert.ok(!validBirthday('1946-12-29', today))
    assert.ok(validBirthday('1946-12-30', today))
    assert.ok(!validBirthday('2007-02-29', today))
})

test('files require a supported format and are limited to 2 MiB', () => {
    const limit = 2 * 1024 * 1024
    assert.ok(!validFile(new File(['document'], 'sample.PDF', { type: 'application/pdf' })))
    assert.ok(validFile(new File(['image'], 'sample.PNG', { type: 'image/png' })))
    assert.ok(validFile(new File([new Uint8Array(limit)], 'photo.jpeg')))
    assert.ok(!validFile(new File([new Uint8Array(limit + 1)], 'photo.jpg')))
    assert.ok(!validFile(new File(['x'], 'photo.svg')))
    assert.ok(!validFile(new File(['x'], 'photo.png', { type: 'image/gif' })))
})

test('an empty response stops pagination and a failed request stays distinguishable', async () => {
    const result = await collectHolders(async (page, size) => {
        assert.equal(page, 1)
        assert.equal(size, 20)
        return []
    })
    assert.deepEqual(result, [])
    await assert.rejects(collectHolders(async () => { throw new Error('offline') }), /offline/)
})

test('each missing identity field blocks a SUCCESS holder until updated', () => {
    for (const key of ['gender', 'nationality', 'date_of_birth', 'identity_type', 'identity_number'] as const) {
        for (const missing of ['', '  ', undefined, null]) {
            const legacy = { ...holder, [key]: missing }
            assert.equal(statusView(legacy).label, '待更新资料')
            assert.equal(requiresEnrollment(legacy), true)
            assert.equal(canOpenCard(legacy), false)
            assert.throws(() => buildKycRequest(initialFields(legacy), undefined, legacy))
            const value = key === 'identity_number' ? 'NEW123' : holder[key]
            const fields = { ...initialFields(legacy), [key]: value }
            const data = buildKycRequest(fields, undefined, legacy)
            assert.deepEqual(data, { cardholder_id: holder.cardholder_id, [key]: value })
            assert.ok(canOpenCard({ ...legacy, [key]: value }))
        }
    }
})

test('legacy holders supplement documents under their existing UUID', () => {
    const legacy: Cardholder = {
        ...holder, gender: '', nationality: '', date_of_birth: '', identity_type: '', identity_number: ''
    }
    const fields = { ...initialFields(holder), identity_number: 'NEW123' }
    assert.throws(() => buildKycRequest({ ...fields, identity_number: '****1234' }, imageUrl, legacy))
    assert.throws(() => buildKycRequest(fields, undefined, legacy), /证件文件/)
    const data = buildKycRequest(fields, imageUrl, legacy)
    assert.deepEqual(data, {
        cardholder_id: legacy.cardholder_id, front_file: imageUrl, gender: holder.gender,
        date_of_birth: holder.date_of_birth, nationality: holder.nationality,
        identity_type: holder.identity_type, identity_number: 'NEW123'
    })
})

test('INCOMPLETE stays editable even without a reason, link or document', () => {
    const review: Cardholder = { ...holder, status: 'INCOMPLETE' }
    for (const feedback of [{}, { kyc_reason: 'Please resubmit' }, { idv_verification_url: 'https://example.org/idv' }]) {
        for (const identity_number of ['', holder.identity_number]) {
            const item = { ...review, ...feedback, identity_number }
            assert.deepEqual(statusView(item), { label: '待补充资料', color: 'red', editable: true })
            assert.ok(needsRefresh(item))
            assert.ok(!requiresEnrollment(item))
            assert.ok(!canOpenCard(item))
        }
    }
    assert.equal(verificationLink(review), '')
    assert.deepEqual(statusView(holder), { label: '已通过', color: 'main', editable: true })
    for (const status of ['PENDING', 'DISABLED', 'FAILED'] as const) {
        const item = { ...holder, status, identity_number: '' }
        assert.equal(statusView(item).editable, status === 'FAILED')
        assert.equal(requiresEnrollment(item), false)
    }
})

test('incomplete profiles preserve available values and leave missing fields blank', () => {
    const partial: Cardholder = {
        ...holder, status: 'SUCCESS', gender: '', nationality: '', identity_number: ''
    }
    assert.equal(requiresEnrollment(partial), true)
    assert.deepEqual(initialFields(partial), {
        first_name: holder.first_name, last_name: holder.last_name, email: holder.email,
        date_of_birth: holder.date_of_birth, identity_type: 'PASSPORT',
        gender: '', nationality: '', identity_number: ''
    })
    const existing: Cardholder = { ...holder, status: 'INCOMPLETE' }
    const fields = { ...initialFields(existing), email: 'new@example.org' }
    assert.deepEqual(buildKycRequest(fields, undefined, existing), {
        cardholder_id: holder.cardholder_id, email: fields.email
    })
})

test('only complete approved holders are selectable across pages', async () => {
    const pages: number[] = []
    const result = await collectHolders(async (page, size) => {
        pages.push(page)
        if (page === 1) return Array.from({length: size}, (_, i) => ({
            ...holder, cardholder_id: String(i), status: 'PENDING' as const
        }))
        return [{ ...holder, id: 43, cardholder_id: 'old', identity_number: '', date_of_birth: '' }, holder]
    })
    assert.deepEqual(pages, [1, 2])
    assert.deepEqual(result.filter(canOpenCard).map(item => item.id), [42])
    for (const status of ['PENDING', 'INCOMPLETE', 'FAILED', 'DISABLED', 'SUCCESS'] as const) {
        assert.equal(canOpenCard({ ...holder, status }), status === 'SUCCESS')
        assert.equal(needsRefresh({ ...holder, status }), ['PENDING', 'INCOMPLETE'].includes(status))
    }
})

test('only INCOMPLETE can continue IDV and the link is checked again at expiry', () => {
    const review = { ...holder, status: 'INCOMPLETE' as const, idv_verification_url: 'https://example.org/idv' }
    assert.equal(verificationLink(holder), '')
    assert.equal(verificationLink(review), review.idv_verification_url)
    for (const status of ['PENDING', 'SUCCESS', 'FAILED', 'DISABLED'] as const) {
        assert.equal(verificationLink({ ...review, status }), '')
    }
    assert.ok(needsRefresh({ ...review, status: 'PENDING' }))
    assert.equal(verificationLink({ ...review, idv_verification_url: 'javascript:void(0)' }), '')
    const dated = { ...review, idv_url_expires_at: '2027-01-01T08:00:00+08:00' }
    const expiry = Date.parse('2027-01-01T00:00:00Z')
    assert.equal(verificationLink(dated, expiry - 1), review.idv_verification_url)
    assert.equal(verificationLink(dated, expiry), '')
})

test('KYC preserves the signed URL in front_file on create and update', () => {
    const url = 'https://example.org/document?signature=a%2Fb&expires=123'
    const fields = initialFields(holder)
    assert.ok(hasKycChanges(fields, holder, url))
    for (const data of [
        buildKycRequest({ ...fields, identity_number: 'ABC1234' }, url),
        buildKycRequest(fields, url, holder)
    ]) {
        assert.equal(data.front_file, url)
        assert.equal('front_file_url' in data, false)
    }
    assert.equal('front_file' in buildKycRequest(fields, undefined, holder), false)
})

test('KYC accepts site upload paths and rejects invalid document addresses', () => {
    const fields = initialFields(holder)
    const path = '/uploads/abc.jpg'
    assert.equal(buildKycRequest(fields, path, holder).front_file, path)
    for (const value of ['/' + 'a'.repeat(255), ' ', 'javascript:alert(1)', 'data:image/jpeg;base64,AA', '//external.test/a']) {
        assert.throws(() => buildKycRequest(fields, value, holder))
    }
})

test('KYC keeps compliant images unchanged and rejects unsupported files before decoding', async () => {
    const image = new File([new Uint8Array(2 * 1024 * 1024)], 'original.JPG', { type: 'image/jpeg' })
    assert.equal(await prepareKycImage(image), image)
    await assert.rejects(prepareKycImage(new File(['x'], 'front.pdf')), /证件文件/)
    await assert.rejects(prepareKycImage(new File([], 'front.png')), /证件文件/)
})
