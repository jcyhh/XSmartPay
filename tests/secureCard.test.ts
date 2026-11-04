import assert from 'node:assert/strict'
import test from 'node:test'
import type { Element as EmbeddedElement, IssuingCardSecureOptions } from '@uqpay/embedded-sdk'
import { mountSecureCard, parseSecureCardUrl, type SecureCardDependencies, type SecureCardOptions } from '../src/utils/secureCard'

test('accepts an HTTPS hosted URL unchanged and rejects executable or insecure schemes', () => {
    const url = 'https://embedded.example.com/iframe/card?token=single-use&cardId=card'
    assert.equal(parseSecureCardUrl(url).href, url)
    for (const value of [undefined, '', 'javascript:alert(1)', 'data:text/html,card', 'http://embedded.example.com/card', 'https://user:password@embedded.example.com/card']) {
        assert.throws(() => parseSecureCardUrl(value))
    }
})

function harness() {
    const calls: string[] = []
    const listeners = new Map<string, (event?: unknown) => void>()
    let elementOptions: IssuingCardSecureOptions | undefined
    let current = true
    const element = {
        on: (name: string, handler: (event?: unknown) => void) => { listeners.set(name, handler) },
        mount: () => { calls.push('mount') },
        destroy: () => { calls.push('destroy') }
    } as unknown as EmbeddedElement
    const dependencies: SecureCardDependencies = {
        init: async () => { calls.push('init') },
        getCardId: async ({ card_id }) => {
            calls.push(`id:${card_id}`)
            return { pan_card_id: 'fresh-sdk-card-id' }
        },
        getToken: async ({ card_id, jkt }) => {
            calls.push(`token:${card_id}:${jkt}`)
            return { token: 'single-use-ticket' }
        },
        createElement: async (options) => {
            calls.push('create')
            elementOptions = options
            return element
        }
    }
    const options: SecureCardOptions = {
        cardId: 12,
        target: {} as HTMLElement,
        lang: 'zh',
        isCurrent: () => current,
        onRendered: () => { calls.push('rendered') },
        onError: () => { calls.push('error') }
    }
    return { calls, listeners, dependencies, options, element, get elementOptions() { return elementOptions! }, close: () => { current = false } }
}

test('uses separate API and SDK IDs and requests a ticket only when the iframe supplies jkt', async () => {
    const h = harness()
    await mountSecureCard(h.options, h.dependencies)
    assert.deepEqual(h.calls, ['init', 'id:12', 'create', 'mount'])
    assert.equal(h.elementOptions.cardId, 'fresh-sdk-card-id')
    assert.equal(h.elementOptions.showData, false)
    assert.equal(await h.elementOptions.getToken!('iframe-key-thumbprint'), 'single-use-ticket')
    assert.equal(h.calls.at(-1), 'token:12:iframe-key-thumbprint')
    h.listeners.get('rendered')!()
    assert.equal(h.calls.at(-1), 'rendered')
})

test('fetches a fresh SDK ID on each new mount', async () => {
    const h = harness()
    let requested = 0
    h.dependencies.getCardId = async () => ({ pan_card_id: `fresh-id-${++requested}` })
    await mountSecureCard(h.options, h.dependencies)
    assert.equal(h.elementOptions.cardId, 'fresh-id-1')
    await mountSecureCard(h.options, h.dependencies)
    assert.equal(h.elementOptions.cardId, 'fresh-id-2')
})

test('does not create an iframe after the view closes while fetching its SDK ID', async () => {
    const h = harness()
    h.dependencies.getCardId = async () => {
        h.close()
        return { pan_card_id: 'stale-sdk-id' }
    }
    assert.equal(await mountSecureCard(h.options, h.dependencies), null)
    assert.deepEqual(h.calls, ['init'])
})

test('destroys an element created after its view was replaced', async () => {
    const h = harness()
    h.dependencies.createElement = async () => {
        h.close()
        return h.element
    }
    assert.equal(await mountSecureCard(h.options, h.dependencies), null)
    assert.equal(h.calls.at(-1), 'destroy')
    assert.ok(!h.calls.includes('mount'))
})

test('does not deliver a ticket or apply events after navigating away', async () => {
    const h = harness()
    await mountSecureCard(h.options, h.dependencies)
    h.dependencies.getToken = async () => {
        h.close()
        return { token: 'stale-single-use-ticket' }
    }
    await assert.rejects(async () => h.elementOptions.getToken!('key'), /CARD_VIEW_CLOSED/)
    h.listeners.get('rendered')!()
    h.listeners.get('error')!({ code: 'INVALID_TOKEN' })
    assert.ok(!h.calls.includes('rendered'))
    assert.ok(!h.calls.includes('error'))
})

test('rejects invalid local IDs without contacting the SDK or backend', async () => {
    const h = harness()
    for (const cardId of [0, -1, 1.5, NaN, Infinity]) {
        await assert.rejects(mountSecureCard({ ...h.options, cardId }, h.dependencies), /INVALID_CARD_ID/)
    }
    assert.deepEqual(h.calls, [])
})

test('stops before creating the iframe when the card ID API fails', async () => {
    const h = harness()
    h.dependencies.getCardId = async () => { throw new Error('Access token unavailable') }
    await assert.rejects(mountSecureCard(h.options, h.dependencies), /Access token unavailable/)
    assert.deepEqual(h.calls, ['init'])
})

test('rejects a missing token rather than handing an invalid response to the iframe', async () => {
    const h = harness()
    await mountSecureCard(h.options, h.dependencies)
    h.dependencies.getToken = async () => ({ token: '' })
    await assert.rejects(async () => h.elementOptions.getToken!('key'), /INVALID_TOKEN/)
})

test('destroys the iframe when mounting fails', async () => {
    const h = harness()
    h.element.mount = () => { throw new Error('mount failed') }
    await assert.rejects(mountSecureCard(h.options, h.dependencies), /mount failed/)
    assert.equal(h.calls.at(-1), 'destroy')
})
