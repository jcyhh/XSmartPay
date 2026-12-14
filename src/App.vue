<template>
    <RouterView v-slot="{ Component }">
        <keep-alive>
            <component :is="Component" v-if="$route.meta.keepAlive" />
        </keep-alive>
        <component :is="Component" v-if="!$route.meta.keepAlive" />
    </RouterView>

    <CusLoading v-model="dappLoading"></CusLoading>

    <img
        ref="kefu"
        :src="isHome ? homeSupport : support"
        :alt="$t('客服')"
        class="kefu"
        :class="{ 'home-kefu': isHome, 'home-kefu-start': isHome && !kefuMoved }"
        :style="kefuStyle"
        v-show="token"
        @click="openKefu"
        @touchstart="onKefuTouchStart"
        @touchmove="onKefuTouchMove"
        @touchend="onKefuTouchEnd"
    >
</template>

<script setup lang="ts">
import CusLoading from '@/components/CusLoading/index.vue'
import { storeToRefs } from 'pinia';
import { useAppStore, useDappStore, useUserStore } from './store';
import { delToken } from './config/storage';
import { routerPush, routerReplace } from './router';
import { checkChain, getConnectedAddress } from './dapp';
import detectEthereumProvider from '@metamask/detect-provider';
import { computed, onMounted, ref } from 'vue';
import { apiConfig } from './api/home';
import { useRoute } from 'vue-router';
import support from '@/assets/kefu.png';
import homeSupport from '@/assets/home/redesign/support.webp';
// import { openLink } from './utils';

const dappStore = useDappStore()
const { dappLoading } = storeToRefs(dappStore)

const appStore = useAppStore()
const { isH5 } = storeToRefs(appStore)

const userStore = useUserStore()
const { token } = storeToRefs(userStore)
const route = useRoute()
const isHome = computed(() => route.path === '/home/index')

let ethereum:any = null
const kefu = ref<HTMLImageElement>()
const getDefaultKefuPosition = () => {
    if (typeof window === 'undefined') {
        return { left: 0, top: 0 }
    }
    return {
        left: Math.max(window.innerWidth - 70, 0),
        top: Math.max(window.innerHeight - 150, 0)
    }
}

const openKefu = () => {
    routerPush('/chat')
}

const getKefuSnapEdgeLeft = (side: 'left' | 'right') => {
    if (typeof window === 'undefined') return 0
    const width = kefu.value?.offsetWidth || 100
    const rightSnapLeft = getDefaultKefuPosition().left
    const visibleWidth = window.innerWidth - rightSnapLeft
    const leftSnapLeft = visibleWidth - width
    return side === 'left' ? leftSnapLeft : rightSnapLeft
}

const defaultKefuPosition = getDefaultKefuPosition()
const kefuLeft = ref(defaultKefuPosition.left)
const kefuTop = ref(defaultKefuPosition.top)
const kefuDragging = ref(false)
const kefuReady = ref(false)
const kefuMoved = ref(false)
const dragOffsetX = ref(0)
const dragOffsetY = ref(0)

const kf_url = ref()
const loadData = async () => {
    const res:any = await apiConfig()
    kf_url.value = res.kf_url
}
loadData()

const getKefuMaxPosition = () => {
    const width = kefu.value?.offsetWidth || 100
    const height = kefu.value?.offsetHeight || 100
    return {
        maxLeft: Math.max(window.innerWidth - width, 0),
        maxTop: Math.max(window.innerHeight - height, 0)
    }
}

const clampKefuPosition = (left: number, top: number) => {
    const { maxLeft, maxTop } = getKefuMaxPosition()
    return {
        left: Math.min(Math.max(left, 0), maxLeft),
        top: Math.min(Math.max(top, 0), maxTop)
    }
}

const snapKefuToEdge = (left: number, top: number) => {
    const position = clampKefuPosition(left, top)
    const centerX = window.innerWidth / 2
    const currentCenterX = position.left + (kefu.value?.offsetWidth || 100) / 2
    const snapLeft = currentCenterX <= centerX ? getKefuSnapEdgeLeft('left') : getKefuSnapEdgeLeft('right')
    return {
        left: snapLeft,
        top: position.top
    }
}

const kefuStyle = computed(() => ({
    left: isHome.value && !kefuMoved.value ? undefined : `${kefuLeft.value}px`,
    top: isHome.value && !kefuMoved.value ? undefined : `${kefuTop.value}px`,
    transition: !kefuReady.value || kefuDragging.value ? 'none' : 'left 0.3s ease, top 0.3s ease'
}))

const onKefuTouchStart = (event: TouchEvent) => {
    const touch = event.touches[0]
    if (!touch) return
    const position = kefu.value?.getBoundingClientRect()
    kefuDragging.value = true
    dragOffsetX.value = touch.clientX - (position?.left ?? kefuLeft.value)
    dragOffsetY.value = touch.clientY - (position?.top ?? kefuTop.value)
}

const onKefuTouchMove = (event: TouchEvent) => {
    const touch = event.touches[0]
    if (!touch) return
    kefuMoved.value = true
    const position = clampKefuPosition(
        touch.clientX - dragOffsetX.value,
        touch.clientY - dragOffsetY.value
    )
    kefuLeft.value = position.left
    kefuTop.value = position.top
}

const onKefuTouchEnd = () => {
    kefuDragging.value = false
    const position = snapKefuToEdge(kefuLeft.value, kefuTop.value)
    kefuLeft.value = position.left
    kefuTop.value = position.top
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

onMounted(() => {
    kefuLeft.value = getKefuSnapEdgeLeft('right')
    kefuTop.value = Math.max(window.innerHeight - 150, 0)
    kefuReady.value = true
})

if(isH5.value)init()
</script>

<style scoped>
.kefu{
	width: 100px;
	height: 100px;
	position: fixed;
	z-index: 100;
	touch-action: none;
	user-select: none;
}
.home-kefu {
    width: 106px;
    height: 106px;
    border: 2px solid #facd6f;
    border-radius: 50%;
    object-fit: cover;
}
.home-kefu-start {
    right: 30px;
    bottom: calc(168px + env(safe-area-inset-bottom));
}
</style>
