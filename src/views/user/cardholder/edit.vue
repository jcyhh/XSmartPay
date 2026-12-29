<template>
    <CusNav :title="$t('持卡人信息')" :show-bg="false" />
    <div class="pl30 pr30 pt30 size28">
        <div v-if="failed" class="main mb30" @click="refresh">{{ $t('加载失败，点击重试') }}</div>
        <div v-if="holder && view" class="cell summary mb30">
            <span :class="view.color">{{ $t(view.label) }}</span>
            <div v-if="holder.kyc_reason?.trim() && ['FAILED','INCOMPLETE'].includes(holder.status)" class="mt20">
                {{ holder.kyc_reason }}
            </div>
            <button v-if="!dirty && verificationLink(holder)" class="mainBtn mt20" @click="verify">{{ $t('继续验证') }}</button>
        </div>
        <KycForm v-if="adding || holder" :key="formVersion"
            :holder="holder" :read-only="!adding && !view?.editable"
            @changed="onChange" @saved="saved" @cancel="cancel" />
        <div v-else-if="!failed">{{ $t('加载中...') }}</div>
        <button v-if="holder && canOpenCard(holder) && !dirty" class="mainBtn"
            @click="routerPush('/home/index', { holder: holder.id })">{{ $t('开卡') }}</button>
    </div>
    <div class="gap130"></div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import CusNav from '@/components/CusNav/index.vue'
import KycForm from './KycForm.vue'
import { apiCardholderInfo } from '@/api/user'
import { useKycRefresh } from '@/hooks/useKycRefresh'
import { canOpenCard, needsRefresh, statusView, verificationLink, type Cardholder } from '@/utils/cardholder'
import { routerPush, routerReplace } from '@/router'

const route = useRoute()
const adding = computed(() => route.params.id === 'add')
const dirty = ref(false)
const formVersion = ref(0)
const holder = ref<Cardholder>()
const view = computed(() => holder.value && statusView(holder.value))

const { refresh, failed } = useKycRefresh(async () => {
    if (!route.params.id || adding.value || dirty.value) return false
    const id = Number(route.params.id)
    if (!Number.isSafeInteger(id) || id < 1) throw new Error('Invalid cardholder ID')
    const version = formVersion.value
    const result = await apiCardholderInfo(id)
    if (version !== formVersion.value || dirty.value || id !== Number(route.params.id)) return false
    if (!result?.id) {
        holder.value = undefined
        throw new Error('Missing cardholder')
    }
    holder.value = result
    return !dirty.value && needsRefresh(result)
})

watch(() => route.params.id, () => {
    holder.value = undefined
    formVersion.value++
    dirty.value = false
    refresh()
})

function onChange(value: boolean) {
    dirty.value = value
    if (!value && holder.value && needsRefresh(holder.value)) refresh()
}

function saved(result: Cardholder) {
    if (adding.value) return routerReplace(`/cardholder/${result.id}`)
    holder.value = result
    formVersion.value++
    dirty.value = false
    if (needsRefresh(result)) refresh()
}

function cancel() {
    formVersion.value++
    dirty.value = false
    refresh()
}

function verify() {
    const link = holder.value && verificationLink(holder.value)
    if (link) window.location.assign(link)
    else refresh()
}
</script>

<style scoped>
.summary { padding: 24px; border-radius: 20px; overflow-wrap: anywhere; }
.mainBtn { width: 100%; min-height: 88px; border: none; font-size: 28px; font-weight: 600; }
</style>
