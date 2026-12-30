<template>
    <RouterView v-slot="{ Component }">
        <keep-alive>
            <component :is="Component" v-if="$route.meta.keepAlive" />
        </keep-alive>
        <component :is="Component" v-if="!$route.meta.keepAlive" />
    </RouterView>

    <CusLoading v-model="dappLoading"></CusLoading>

    <div
        v-show="token"
        ref="kefu"
        class="kefu"
        :class="{ 'kefu-pair': aiSupportUrl, 'kefu-dragging': dragging }"
        :style="kefuStyle"
        @pointerdown="startDrag"
        @pointermove="moveDrag"
        @pointerup="endDrag"
        @pointercancel="endDrag"
        @click.capture="guardDragClick"
    >
        <button type="button" class="support-button" @click="routerPush('/chat')">
            <span class="headset">
                <img src="@/assets/support-headset.png" :alt="$t('客服')" draggable="false">
            </span>
        </button>
        <a v-if="aiSupportUrl" :href="aiSupportUrl" draggable="false">
            <img src="@/assets/kefu.png" :alt="$t('AI客服')" draggable="false">
        </a>
    </div>
</template>

<script setup lang="ts">
import CusLoading from '@/components/CusLoading/index.vue'
import { storeToRefs } from 'pinia';
import { useAppStore, useDappStore, useUserStore } from './store';
import { delToken } from './config/storage';
import { routerPush, routerReplace } from './router';
import { checkChain, getConnectedAddress } from './dapp';
import detectEthereumProvider from '@metamask/detect-provider';
import { computed, ref } from 'vue';
import { apiConfig } from './api/home';

const dappStore = useDappStore()
const { dappLoading } = storeToRefs(dappStore)

const appStore = useAppStore()
const { isH5 } = storeToRefs(appStore)

const userStore = useUserStore()
const { token } = storeToRefs(userStore)
let ethereum:any = null
const aiSupportUrl = ref('')
const loadSupportUrl = async () => {
    try {
        const { kf_url } = await apiConfig() as unknown as { kf_url?: string }
        if (!kf_url?.trim()) return
        const url = new URL(kf_url.trim(), window.location.origin)
        if (url.protocol === 'https:' || url.protocol === 'http:') aiSupportUrl.value = url.href
    } catch {
        aiSupportUrl.value = ''
    }
}
loadSupportUrl()

const kefu = ref<HTMLElement>()
const dragging = ref(false)
const position = ref<{ left: number, top: number }>()
const kefuStyle = computed(() => position.value && ({
    left: `clamp(0px, ${position.value.left}px, 100vw - var(--size))`,
    top: `clamp(0px, ${position.value.top}px, 100% - var(--height))`,
    right: 'auto',
    bottom: 'auto'
}))

let drag: { id: number, x: number, y: number, left: number, top: number } | undefined
let suppressClick = false

function startDrag(event: PointerEvent) {
    if (!event.isPrimary || event.button !== 0 || !kefu.value) return
    const { left, top } = kefu.value.getBoundingClientRect()
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, left, top }
    suppressClick = false
    const target = event.target as Element
    target.setPointerCapture(event.pointerId)
}

function moveDrag(event: PointerEvent) {
    if (!drag || drag.id !== event.pointerId) return
    const dx = event.clientX - drag.x
    const dy = event.clientY - drag.y
    if (!dragging.value && Math.hypot(dx, dy) < 5) return
    dragging.value = true
    suppressClick = true
    position.value = { left: drag.left + dx, top: drag.top + dy }
}

function endDrag(event: PointerEvent) {
    if (!drag || drag.id !== event.pointerId) return
    drag = undefined
    if (!dragging.value || !kefu.value || !position.value) return
    dragging.value = false
    const width = kefu.value.offsetWidth
    const inset = Math.max(0, 70 - width)
    position.value.left = position.value.left + width / 2 < window.innerWidth / 2
        ? inset : window.innerWidth - width - inset
}

function guardDragClick(event: MouseEvent) {
    if (!suppressClick || event.detail === 0) return
    event.preventDefault()
    event.stopPropagation()
}

// 检测钱包环境
const detectProvider = async () => {
    dappStore.providerStatus = 0
    const _ethereum = (window as any).ethereum
    if(_ethereum){
        dappStore.providerStatus = 1
        ethereum = _ethereum
        return;
    }
    const provider = await detectEthereumProvider({
        mustBeMetaMask: false,
        silent: true,
        timeout: 6000
    })
    if(provider){
        dappStore.providerStatus = 1
        ethereum = provider
        return;
    }
    dappStore.providerStatus = 2
}

// 回调：账户切换、断开钱包链接、网络切换
const handlerChanged = async () => {
    delToken()
    dappStore.walletAddress = ''
    removeListener();
    routerReplace('/')
    await init();
}

// 创建监听
const createListener = () => {
    ethereum.on('accountsChanged', handlerChanged); // 账户切换或断开钱包链接
    ethereum.on('chainChanged',  handlerChanged); // 网络切换
}
// 移除监听
const removeListener = () => {
    ethereum.off('accountsChanged', handlerChanged);
    ethereum.off('chainChanged',  handlerChanged);
}

const init = async () => {
    await detectProvider()
    if(!ethereum)return
    dappStore.walletAddress = await getConnectedAddress()
    await checkChain() // 检查网络
    createListener() // 创建监听
}

if(isH5.value)init()
</script>

<style scoped>
.kefu {
    --size: 106px;
    --height: var(--size);
    position: fixed;
    z-index: 100;
    right: 30px;
    bottom: calc(130px + env(safe-area-inset-bottom));
    width: var(--size);
    height: var(--height);
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    border-radius: 53px;
    touch-action: none;
    user-select: none;
    transition: left 0.3s ease, top 0.3s ease;
}
.kefu-pair {
    --height: 218px;
    background: #000c;
    box-shadow: inset 0 0 0 0.26667vw #cc943e;
}
.kefu-dragging {
    transition: none;
}
.kefu > a, .support-button {
    display: grid;
    place-items: center;
    width: var(--size);
    height: var(--size);
    cursor: pointer;
    border-radius: 50%;
    -webkit-touch-callout: none;
}
.support-button {
    padding: 0;
    border: 0;
    background: #000c;
    box-shadow: inset 0 0 0 0.26667vw #f9cc6f;
}
.kefu img, .headset {
    pointer-events: none;
    display: block;
}
.kefu a img {
    width: var(--size);
    height: var(--size);
}
.headset {
    position: relative;
    width: 84px;
    height: 84px;
    overflow: hidden;
}
.headset img {
    position: absolute;
    width: 116.22%;
    max-width: none;
    top: -8.11%;
    left: -6.64%;
}
</style>
