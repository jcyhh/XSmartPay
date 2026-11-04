<template>
    <div>
        <div v-if="loading || failed" class="frameStatus size26" aria-live="polite">
            <van-loading v-if="loading" size="18">{{ $t('加载中...') }}</van-loading>
            <button v-else-if="failed" type="button" class="retryButton main" @click="retry++">
                {{ $t('加载失败，点击重试') }}
            </button>
        </div>
        <p v-if="failed && apiError" class="frameError size26" role="alert">{{ apiError }}</p>
        <div :key="sessionKey" ref="container" class="secureCardContainer" :aria-busy="loading">
            <iframe
                v-if="hostedUrl"
                ref="hostedFrame"
                :src="hostedUrl"
                :height="hostedHeight"
                :title="$t('卡片信息')"
                sandbox="allow-scripts allow-same-origin"
                allow="clipboard-write"
                referrerpolicy="strict-origin-when-cross-origin"
            ></iframe>
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import type { Element as EmbeddedElement } from '@uqpay/embedded-sdk'
import { apiCardInfo, apiCardPanId, apiCardPanToken } from '@/api/card'
import { secureCardEnvironment } from '@/config/card'
import { i18n } from '@/locale'
import { mountSecureCard, parseSecureCardUrl, readHostedCardMessage } from '@/utils/secureCard'

const props = defineProps<{ cardId: number }>()
const container = ref<HTMLElement>()
const hostedFrame = ref<HTMLIFrameElement>()
const hostedUrl = ref('')
const hostedHeight = ref(184)
const loading = ref(true)
const failed = ref(false)
const apiError = ref('')
const retry = ref(0)
const lang = computed(() => {
    const locale = i18n.global.locale.value
    return locale === 'hk' ? 'zh-TW' : locale === 'zh' ? 'zh' : 'en'
})
const sessionKey = computed(() => `${props.cardId}:${lang.value}:${retry.value}`)

watch(sessionKey, async (_, __, onCleanup) => {
    let current = true
    let element: EmbeddedElement | null = null
    let timeout: ReturnType<typeof setTimeout> | undefined
    let hostedOrigin = ''
    const onHostedMessage = (event: MessageEvent) => {
        const message = readHostedCardMessage(event, hostedOrigin, hostedFrame.value?.contentWindow ?? null)
        if (!current || !message) return
        if (message.type === 'uq:resize') hostedHeight.value = message.height
        else onError(message)
    }
    onCleanup(() => {
        current = false
        clearTimeout(timeout)
        element?.destroy()
        window.removeEventListener('message', onHostedMessage)
    })

    loading.value = true
    failed.value = false
    apiError.value = ''
    hostedUrl.value = ''
    hostedHeight.value = 184
    const cardId = props.cardId
    const isCurrent = () => current
    const reportApiError = (error: unknown): never => {
        if (current && error instanceof Error) {
            apiError.value = error.message.replace(/\bpan_[A-Za-z0-9_-]+/g, '[redacted]').slice(0, 240)
        }
        throw error
    }
    const onError = (error: unknown) => {
        if (!current) return
        clearTimeout(timeout)
        loading.value = false
        failed.value = true
        // Log a code only, never the response, card ID, URL or token.
        const code = error && typeof error === 'object' && 'code' in error ? error.code : undefined
        console.warn('[SecureCard]', typeof code === 'string' && /^[A-Z_]{1,64}$/.test(code) ? code : 'LOAD_FAILED')
    }
    try {
        await nextTick()
        const target = container.value
        if (!current || !target) return
        if (!Number.isSafeInteger(cardId) || cardId < 1) throw new Error('INVALID_CARD_ID')

        timeout = setTimeout(() => {
            if (!current) return
            loading.value = false
            failed.value = true
            current = false
            element?.destroy()
        }, 30000)

        if (secureCardEnvironment === 'production') {
            const response = await apiCardInfo({ card_id: cardId }).catch(reportApiError)
            if (!current) return
            const url = parseSecureCardUrl(response?.url)
            hostedOrigin = url.origin
            window.addEventListener('message', onHostedMessage)
            hostedUrl.value = url.href
            clearTimeout(timeout)
            loading.value = false
            return
        }

        const sdk = await import('@uqpay/embedded-sdk')
        const mounted = await mountSecureCard({
            cardId,
            target,
            lang: lang.value,
            isCurrent,
            onError,
            onRendered: () => {
                clearTimeout(timeout)
                loading.value = false
                failed.value = false
            }
        }, {
            init: () => sdk.init({ env: 'sandbox', enabledElements: ['issuing'] }),
            getCardId: (params) => apiCardPanId(params).catch(reportApiError),
            getToken: (params) => apiCardPanToken(params).catch(reportApiError),
            createElement: (options) => sdk.createElement('issuingCardSecure', options)
        })
        if (!current) mounted?.destroy()
        else element = mounted
    } catch (error) {
        onError(error)
    }
}, { immediate: true, flush: 'post' })
</script>

<style lang="scss" scoped>
.frameStatus{
    min-height: 50px;
    display: flex;
    align-items: center;
    justify-content: center;
    margin-bottom: 20px;
}
.retryButton{
    padding: 14px 24px;
    background: transparent;
    border: 1px solid rgba($main-color, 0.4);
    border-radius: 12px;
}
.frameError{
    margin-bottom: 20px;
    line-height: 1.5;
    overflow-wrap: anywhere;
    color: $gray;
    text-align: center;
}
.secureCardContainer{
    width: 100%;
    :deep(iframe){
        display: block;
        width: 100%;
        border: 0;
    }
}
</style>
