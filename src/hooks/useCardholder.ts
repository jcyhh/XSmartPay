import { apiGetCardList } from "@/api/card"
import { apiCardholder, apiCardholderInfo } from "@/api/user"
import { computed, onUnmounted, ref } from "vue"
import { canOpenCard, type Cardholder } from "@/utils/cardholder"
import { routerPush } from "@/router"
import { message } from "@/utils/message"
import { t } from "@/locale"

export function useCardholder () {
    const pickerCurrent = ref(0)
    const pickerShow = ref(false)
    const pickerList = ref<Cardholder[]>([])
    const currentPicker = computed(() => pickerList.value[pickerCurrent.value])
    const hasRecords = ref(false)
    const loading = ref(false)
    const failed = ref(false)
    const submitting = ref(false)

    let active = true
    onUnmounted(() => { active = false })

    const loadPickerList = async (preferredId?: number) => {
        if (loading.value) return
        const selected = currentPicker.value?.cardholder_id
        loading.value = true
        failed.value = false
        pickerList.value = []
        try {
            const holders = await apiCardholder()
            hasRecords.value = holders.length > 0
            pickerList.value = holders.filter(canOpenCard)
            const index = pickerList.value.findIndex(item => selected
                ? item.cardholder_id === selected
                : item.id === preferredId)
            pickerCurrent.value = index >= 0 ? index : preferredId ? -1 : 0
        } catch {
            failed.value = true
        } finally {
            loading.value = false
        }
    }

    const emptyAction = computed(() => {
        if (loading.value) return '加载中...'
        if (failed.value) return '重新加载'
        return hasRecords.value ? '持卡人管理' : '添加持卡人'
    })

    const handleEmpty = () => {
        if (loading.value) return
        if (failed.value) return loadPickerList()
        pickerShow.value = false
        routerPush(hasRecords.value ? '/cardholder' : '/cardholder/add')
    }

    const submitWithHolder = async (action: (uuid: string) => Promise<void>) => {
        if (submitting.value || loading.value) return
        const selected = currentPicker.value
        if (!selected) {
            pickerShow.value = true
            return
        }
        submitting.value = true
        const review = () => routerPush(`/cardholder/${selected.id}`)
        try {
            const latest = await apiCardholderInfo(selected.id)
            if (!active || selected !== currentPicker.value) return
            if (latest?.id !== selected.id || latest.cardholder_id !== selected.cardholder_id || !canOpenCard(latest)) {
                review()
                return
            }
            await action(latest.cardholder_id)
        } catch (error) {
            if (!active || !(error instanceof Error)) return
            if (error.message === '持卡人不存在或状态异常' || error.message === '请先按新规则更新持卡人证件资料') {
                review()
            } else if (error.message === 'Error') message(t('请检查网络后重试'))
        } finally {
            submitting.value = false
        }
    }

    return {
        pickerShow, pickerList, pickerCurrent, currentPicker, loadPickerList,
        emptyAction, handleEmpty, submitWithHolder, submitting
    }
}

export function useCard () {
    const pickerCurrent = ref(0)

    const pickerShow = ref(false)

    const pickerList = ref<any[]>([])

    const currentPicker = computed(()=>pickerList.value.length==0?null:pickerList.value[pickerCurrent.value])

    const loadPickerList = async () => {
        const res:any = await apiGetCardList({
            pay_status: 2
        })
        pickerList.value = res.data.filter((item:any)=>item.complete_card_number)
    }

    return {
        pickerShow,
        pickerList,
        pickerCurrent,
        currentPicker,
        loadPickerList
    }
}
