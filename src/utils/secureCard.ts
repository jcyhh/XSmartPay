import type { Element as EmbeddedElement, IssuingCardSecureOptions } from '@uqpay/embedded-sdk'

export function parseSecureCardUrl(value: unknown) {
    if (typeof value !== 'string' || !value.trim()) throw new Error('INVALID_CARD_URL')
    const url = new URL(value)
    if (url.protocol !== 'https:' || url.username || url.password) throw new Error('INVALID_CARD_URL')
    return url
}

type HostedCardMessage = { type: 'uq:resize'; height: number } | { type: 'uq:error'; code: string }

export function readHostedCardMessage(
    event: Pick<MessageEvent, 'origin' | 'source' | 'data'>,
    origin: string,
    source: MessageEventSource | null
): HostedCardMessage | null {
    if (!source || event.source !== source || event.origin !== origin) return null
    const data: unknown = event.data
    if (!data || typeof data !== 'object' || !('type' in data)) return null
    if (data.type === 'uq:error' && 'code' in data && typeof data.code === 'string') {
        return { type: 'uq:error', code: data.code }
    }
    if (data.type === 'uq:resize' && 'height' in data && typeof data.height === 'number' && Number.isFinite(data.height) && data.height > 0) {
        return { type: 'uq:resize', height: Math.min(2000, Math.max(120, Math.ceil(data.height))) }
    }
    return null
}

export interface SecureCardDependencies {
    init(): Promise<unknown>
    getCardId(params: { card_id: number }): Promise<{ pan_card_id: string }>
    getToken(params: { card_id: number; jkt: string }): Promise<{ token: string }>
    createElement(options: IssuingCardSecureOptions): Promise<EmbeddedElement>
}

export interface SecureCardOptions {
    cardId: number
    target: HTMLElement
    lang: string
    isCurrent(): boolean
    onRendered(): void
    onError(error: unknown): void
}

// Local IDs belong to our API; only the fresh pan_card_id is passed to the SDK.
export async function mountSecureCard(options: SecureCardOptions, dependencies: SecureCardDependencies) {
    const { cardId, target, lang, isCurrent, onRendered, onError } = options
    if (!Number.isSafeInteger(cardId) || cardId < 1) throw new Error('INVALID_CARD_ID')
    if (!isCurrent()) return null

    await dependencies.init()
    if (!isCurrent()) return null

    const { pan_card_id } = await dependencies.getCardId({ card_id: cardId })
    if (!isCurrent()) return null
    if (typeof pan_card_id !== 'string' || !pan_card_id) throw new Error('INVALID_CARD_ID')

    const element = await dependencies.createElement({
        cardId: pan_card_id,
        lang,
        layout: 'card',
        autoResize: true,
        height: 400,
        showData: false,
        getToken: async (jkt) => {
            if (!isCurrent()) throw new Error('CARD_VIEW_CLOSED')
            const response = await dependencies.getToken({ card_id: cardId, jkt })
            if (!isCurrent()) throw new Error('CARD_VIEW_CLOSED')
            if (typeof response.token !== 'string' || !response.token) throw new Error('INVALID_TOKEN')
            return response.token
        }
    })

    if (!isCurrent()) {
        element.destroy()
        return null
    }

    try {
        element.on('rendered', () => { if (isCurrent()) onRendered() })
        element.on('error', (error) => { if (isCurrent()) onError(error) })
        element.mount(target)
        return element
    } catch (error) {
        element.destroy()
        throw error
    }
}
