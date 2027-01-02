<template>
    <form autocomplete="off" @submit.prevent="submit">
        <fieldset :disabled="saving || readOnly">
            <label>{{ $t('持卡人名字') }}
                <input v-model.trim="fields.first_name" required maxlength="40" :placeholder="readOnly ? $t('请输入持卡人名字') : $t('姓名仅限ASCII字符')">
            </label>
            <label>{{ $t('持卡人姓氏') }}
                <input v-model.trim="fields.last_name" required maxlength="40" :placeholder="readOnly ? $t('请输入持卡人姓氏') : $t('姓名仅限ASCII字符')">
            </label>
            <label>{{ $t('邮箱') }}
                <input v-model.trim="fields.email" type="email" required maxlength="100" :placeholder="$t('请输入邮箱')">
            </label>
            <label>{{ $t('出生日期') }}
                <button type="button" class="picker-field" :aria-expanded="dateOpen" aria-haspopup="dialog" @click="openBirthday">
                    <span :class="{ 'picker-hint': !fields.date_of_birth }">{{ fields.date_of_birth || $t('请选择出生日期') }}</span>
                    <van-icon v-if="!readOnly" name="calendar-o" class="main size34" />
                </button>
            </label>
            <label v-for="picker in pickers" :key="picker.key">{{ $t(picker.title) }}
                <button type="button" class="picker-field" aria-haspopup="dialog"
                    :aria-expanded="pickerOpen && activeKey === picker.key" @click="openPicker(picker.key)">
                    <span :class="{ 'picker-hint': !fields[picker.key] }">
                        {{ picker.options.find(option => option.value === fields[picker.key])?.label || fields[picker.key] || $t('请选择') }}
                    </span>
                    <van-icon v-if="!readOnly" name="arrow" class="gray" />
                </button>
            </label>
            <label>{{ $t('证件号码') }}
                <input v-if="readOnly" :value="holder?.identity_number || ''" :placeholder="$t('请输入证件号码')">
                <span v-else class="gray ml10">{{ holder?.identity_number }}</span>
                <input v-if="!readOnly" v-model.trim="fields.identity_number" :required="numberRequired" maxlength="64"
                    :placeholder="numberRequired ? $t('请输入证件号码') : $t('不修改请留空')">
            </label>
            <label v-for="row in legacyDetails" :key="row.label">{{ $t(row.label) }}
                <input :value="row.value" readonly>
            </label>
            <div v-if="!readOnly" class="mb30">
                {{ $t('证件正面') }}
                <span v-if="!requiresDocument(holder) && !fileUrl" class="gray ml10">{{ $t('不修改请留空') }}</span>
                <div v-if="fileUrl" class="document-preview mt20">
                    <button v-if="imageUrl" type="button" class="thumbnail" :aria-label="$t('点击图片查看大图')"
                        @click="previewImgs([imageUrl])">
                        <img :src="imageUrl" :alt="$t('证件正面')" @error="imageUrl = ''">
                    </button>
                    <div v-else class="file-summary flex ac jc col">
                        <van-icon name="description" size="26" />
                        <span class="size24 mt10">{{ fileName }}</span>
                    </div>
                    <button type="button" class="remove-file" :aria-label="$t('取消') + ' ' + fileName" @click="removeFile">
                        <img src="@/assets/otc/7.png" alt="">
                    </button>
                </div>
                <button v-else type="button" class="upload flex ac jc col"
                    :aria-label="$t('证件正面')" :disabled="uploading" @click="chooseFile">
                    <van-icon name="photograph" size="26" />
                    <span class="size24 mt10">JPG / JPEG / PNG · ≤ 2 MB</span>
                </button>
            </div>
            <button v-if="!readOnly && canSubmit" type="submit" :disabled="uploading" class="mainBtn bold6">{{ $t(saving ? '处理中...' : fullSubmission ? '提交' : '保存') }}</button>
            <button v-if="holder && !readOnly && dirty" type="button" class="mainButton main mt20" @click="emit('cancel')">{{ $t('取消') }}</button>
        </fieldset>
    </form>
    <CusPicker v-if="pickerOpen && activePicker" v-model:show="pickerOpen"
        :list="activePicker.options" :title="$t(activePicker.title)" :default-index="pickerIndex"
        @change="confirmPicker">
        <template #default="{ item }">
            <span class="option-label">{{ item.label }}</span>
        </template>
    </CusPicker>
    <van-popup v-model:show="dateOpen" round position="bottom" teleport="#app"
        class="birthday-sheet" safe-area-inset-bottom destroy-on-close>
        <van-date-picker v-model="draftDate" :title="$t('出生日期')" :visible-option-num="5"
            :min-date="range.minDate" :max-date="range.maxDate"
            :cancel-button-text="$t('取消')" :confirm-button-text="$t('确定')"
            @cancel="dateOpen = false" @confirm="confirmBirthday" />
    </van-popup>
</template>

<script setup lang="ts">
import { computed, ref, watch, onUnmounted } from 'vue'
import CusPicker from '@/components/CusPicker/index.vue'
import { apiCardholder, apiCardholderAdd, apiCardholderUpdate } from '@/api/user'
import { birthdayRange, validBirthday, hasKycChanges, initialFields, buildKycRequest, requiresDocument, requiresEnrollment, validDocumentUrl, validFile, type KycRequest, type Cardholder } from '@/utils/cardholder'
import { getHeaderLang, t } from '@/locale'
import { previewImgs } from '@/utils'
import { message } from '@/utils/message'
import { apiUpload } from '@/utils/request'
import { routerReplace } from '@/router'

const props = defineProps<{ holder?: Cardholder, readOnly?: boolean }>()
const emit = defineEmits<{ saved: [item: Cardholder], cancel: [], changed: [value: boolean] }>()
const fullSubmission = computed(() => !props.holder || requiresEnrollment(props.holder))
const numberRequired = computed(() => fullSubmission.value && !props.holder?.identity_number?.trim())
const fields = ref(initialFields(props.holder))
watch(() => props.holder, holder => {
    fields.value = initialFields(holder)
})

const legacyDetails = computed(() => {
    const item = props.holder
    if (!item) return []
    const country = item.country || item.country_code
    return [
        { label: '电话号码', value: item.phone },
        { label: '国家', value: country !== item.nationality ? country : '' },
        { label: '省/州', value: item.state },
        { label: '城市', value: item.city },
        { label: '街道地址', value: item.address },
        { label: '邮编', value: item.zipcode }
    ].filter(row => row.value)
})

const uploading = ref(false)
const uploadController = new AbortController()
const fileUrl = ref<string>()
const fileName = ref('')
const imageUrl = ref('')

function removeFile() {
    fileUrl.value = undefined
    fileName.value = ''
    imageUrl.value = ''
}

const saving = ref(false)
const dirty = computed(() => hasKycChanges(fields.value, props.holder, fileUrl.value))
const canSubmit = computed(() => fullSubmission.value || props.holder?.status !== 'SUCCESS' || dirty.value)
watch(() => dirty.value || saving.value || uploading.value, value => emit('changed', value))
let active = true
onUnmounted(() => {
    active = false
    uploadController.abort()
})

const codes = 'AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW'
const lang = getHeaderLang()
const names = Intl.DisplayNames && new Intl.DisplayNames(lang, { type: 'region' })
const countries = codes.split(' ').map(code => ({ code, name: names?.of(code) || code }))
    .sort((a, b) => a.name.localeCompare(b.name, lang))

const countryOptions = countries.map(({ code, name }) => ({ value: code, label: name === code ? code : `${name} (${code})` }))
const pickers = computed(() => [
    { key: 'gender' as const, title: '性别', options: [
        { value: 'MALE' as const, label: t('男') },
        { value: 'FEMALE' as const, label: t('女') }
    ] },
    { key: 'nationality' as const, title: '国籍', options: countryOptions },
    { key: 'identity_type' as const, title: '证件类型', options: [
        { value: 'ID_CARD' as const, label: t('身份证') },
        { value: 'PASSPORT' as const, label: t('护照') }
    ] }
])
type PickerKey = typeof pickers.value[number]['key']
const activeKey = ref<PickerKey>()
const pickerOpen = ref(false)
const activePicker = computed(() => pickers.value.find(picker => picker.key === activeKey.value))
const pickerIndex = computed(() => {
    const picker = activePicker.value
    if (!picker) return 0
    return Math.max(0, picker.options.findIndex(option => option.value === fields.value[picker.key]))
})

function openPicker(key: PickerKey) {
    if (props.readOnly || saving.value) return
    activeKey.value = key
    pickerOpen.value = true
}

function confirmPicker(index: number) {
    const picker = activePicker.value
    if (!picker || props.readOnly || saving.value) return
    const option = picker.options[index]
    if (!option || fields.value[picker.key] === option.value) return
    fields.value = { ...fields.value, [picker.key]: option.value }
}

const dateOpen = ref(false)
const range = ref(birthdayRange())
const draftDate = ref<string[]>([])

function openBirthday() {
    if (props.readOnly || saving.value) return
    const today = new Date()
    range.value = birthdayRange(today)
    draftDate.value = validBirthday(fields.value.date_of_birth, today)
        ? fields.value.date_of_birth.split('-')
        : [String(today.getFullYear() - 30), '01', '01']
    dateOpen.value = true
}

function confirmBirthday({ selectedValues }: { selectedValues: string[] }) {
    dateOpen.value = false
    const value = selectedValues.join('-')
    if (props.readOnly || saving.value || value === fields.value.date_of_birth) return
    if (!validBirthday(value)) return message(t('年龄须满18岁且未满80岁'))
    fields.value.date_of_birth = value
}

async function chooseFile() {
    if (uploading.value || saving.value || props.readOnly) return
    uploading.value = true
    try {
        let name = ''
        const { url, path } = await apiUpload({
            uploadType: 'kyc',
            accept: '.jpg,.jpeg,.png',
            signal: uploadController.signal,
            beforeUpload(file) {
                if (!validFile(file)) {
                    message(t('证件文件格式或大小不符合要求'))
                    return false
                }
                name = file.name
                return true
            }
        })
        if (!active) return
        const address = path || url
        if (!validDocumentUrl(address)) return message(t('操作失败'), 'fail')
        fileUrl.value = address
        fileName.value = name || t('证件正面')
        imageUrl.value = url
    } catch (error) {
        if (active && !(error instanceof DOMException && error.name === 'AbortError')) message(t('操作失败'), 'fail')
    } finally {
        uploading.value = false
    }
}

async function submit() {
    if (fullSubmission.value && !fields.value.date_of_birth) return message(t('请选择出生日期'))
    if (uploading.value || saving.value || props.readOnly || !canSubmit.value) return
    if (fullSubmission.value) {
        const missing = pickers.value.find(picker => !fields.value[picker.key])
        if (missing) return openPicker(missing.key)
    }
    let data: KycRequest
    try {
        data = buildKycRequest(fields.value, fileUrl.value, props.holder)
    } catch (error) {
        if (error instanceof Error) message(t(error.message))
        return
    }

    saving.value = true
    let created = false
    try {
        let item: Cardholder | undefined
        if (props.holder) {
            item = await apiCardholderUpdate(data)
        } else {
            const result = await apiCardholderAdd(data)
            created = true
            if (!active) return
            // Creation returns only the provider UUID. Resolve the local detail ID.
            item = (await apiCardholder()).find(entry => entry.cardholder_id === result.cardholder_id)
        }
        if (!active) return
        message(t('提交成功'), 'success')
        if (item?.id) emit('saved', item)
        else routerReplace('/cardholder')
    } catch (error) {
        if (!active) return
        if (created) routerReplace('/cardholder')
        else if (error instanceof Error && error.message === 'Error') message(t('请检查网络后重试'))
    } finally {
        if (!created) saving.value = false
    }
}
</script>

<style scoped lang="scss">
fieldset { border: 0; min-width: 0; }
fieldset:disabled input { opacity: 1; -webkit-text-fill-color: currentColor; }
label { display: block; margin-bottom: 30px; }
input, .upload, .picker-field {
    display: block;
    width: 100%;
    min-width: 0;
    margin-top: 16px;
    padding: 0 24px;
    background: #ffe5a51f;
    color: white;
    color-scheme: dark;
    border: 1px solid #ffffff1a;
    height: 88px;
    border-radius: 14px;
    font: inherit;
}
input::placeholder, .picker-hint {
    color: #ffffff80;
    -webkit-text-fill-color: currentColor;
}
.option-label, .picker-field span {
    display: block;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
}
.option-label { padding: 0 20px; }
.picker-field {
    display: flex;
    align-items: center;
    justify-content: space-between;
    text-align: left;
    &:disabled { opacity: 1; }
}
.birthday-sheet {
    background: #191714;
    --van-picker-background: #191714;
    --van-text-color: #fff;
    --van-picker-confirm-action-color: #efcd80;
    --van-picker-cancel-action-color: #b6b2ab;
    --van-picker-option-text-color: #fff;
    --van-picker-mask-color: linear-gradient(#191714ed, #19171455), linear-gradient(0deg, #191714ed, #19171455);
    :deep(.van-picker__frame) {
        background: #efcd801a;
        border-radius: 16px;
        &::after { border: none; }
    }
    :deep(.van-picker-column__item--selected) {
        color: #efcd80;
        font-weight: 600;
    }
}
.upload {
    display: flex;
    position: relative;
    border: 2px dashed #efcd8080;
    height: 164px;
    color: #efcd80;
    overflow-wrap: anywhere;
    span { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
}
.document-preview {
    position: relative;
    background: #ffe5a51f;
    border: 1px solid #ffffff1a;
    border-radius: 14px;
    overflow: hidden;
    button { border: none; padding: 0; background: transparent; }
    .thumbnail {
        display: block;
        height: 300px;
        img { width: 100%; height: 100%; object-fit: contain; }
    }
    .file-summary {
        padding: 32px 64px;
        color: #efcd80;
        span { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    }
    .remove-file {
        position: absolute;
        top: 0;
        right: 0;
        width: 72px;
        height: 72px;
        display: grid;
        place-items: center;
        img { width: 40px; height: 40px; }
    }
}
button { width: 100%; height: 88px; font-size: 28px; }
.mainBtn { border: none; }
</style>
