<template>
    <main class="home-page">
        <section class="home-banners">
            <div v-if="messages?.length" class="ticker">
                <span class="ticker-brand">
                    <img src="@/assets/home/redesign/brand.webp" alt="">
                </span>
                <div class="ticker-messages" tabindex="0">
                    <div ref="tickerTrack" class="ticker-track" :style="{ animationDuration: tickerDuration + 's' }">
                        <div v-for="copy in 2" :key="copy" class="ticker-group" :aria-hidden="copy === 2 ? true : undefined">
                            <span v-for="(item, index) in messages" :key="index">
                                {{ $t('恭喜') }} "{{ item.user_email }}" {{ $t('开通') }} “{{ item.product_name }}” {{ $t('一卡付全球') }}
                            </span>
                        </div>
                    </div>
                </div>
            </div>

            <van-swipe
                v-if="banners.length"
                class="banner-swiper"
                :show-indicators="false"
                :autoplay="3000"
            >
                <van-swipe-item v-for="(banner, index) in banners" :key="index">
                    <img :src="banner.img_url" :alt="banner.title || ''" class="banner-image">
                </van-swipe-item>
            </van-swipe>
        </section>

        <section class="market">
            <div class="aix-quote">
                <div class="aix-values">
                    <div v-init="stats?.private_equity_amount"></div>
                    <div>≈$<span v-init="stats?.private_equity_price"></span></div>
                </div>
                <div class="aix-label">{{ assetAIX }} {{ $t('总量') }}</div>
                <div class="aix-price">
                    {{ $t('实时币价') }}：$<span v-init="stats?.aix_price"></span>
                </div>
            </div>

            <div class="token-quote">
                <div class="token-values">
                    <div class="token-price">$<span v-init="stats?.nftc_price"></span></div>
                    <div class="token-label">{{ $t('实时币价') }}</div>
                </div>
                <span class="token-name">
                    <img src="@/assets/home/redesign/nftc.svg" alt="" class="img48">
                    {{ assetNFTC }}
                </span>
            </div>

            <div class="token-quote">
                <div class="token-values">
                    <div class="token-price">$<span v-init="stats?.axe_price"></span></div>
                    <div class="token-label">{{ $t('实时币价') }}</div>
                </div>
                <span class="token-name">
                    <img src="@/assets/home/redesign/axe.webp" alt="" class="img48">
                    {{ assetAXE }}
                </span>
            </div>
        </section>

        <section class="announcements">
            <RouterLink class="announcement-heading" to="/notice">
                <h2>
                    <img src="@/assets/home/redesign/announcement.svg" alt="" class="img36">
                    {{ $t('平台公告') }}
                </h2>
                <span class="announcement-more">{{ $t('更多') }}</span>
            </RouterLink>
            <van-swipe
                class="announcement-list"
                :show-indicators="false"
                :vertical="true"
                :autoplay="3000"
            >
                <van-swipe-item v-for="item in noticeList" :key="item.id">
                    <RouterLink class="announcement-link" :to="`/notice/${item.id}`">{{ item.title }}</RouterLink>
                </van-swipe-item>
            </van-swipe>
        </section>

        <!-- 购买节点入口暂时隐藏。
        <Node></Node> -->

        <section class="services">
            <div class="quant" @click="goToAix">
                <div class="quant-heading">
                    <h2>AIX-Quant</h2>
                    <span>{{ $t('双系统互联') }}</span>
                </div>
                <button class="mainBtn quant-button" type="button">{{ $t('点击进入') }}</button>
            </div>
            <h2 class="cards-heading">{{ appName }} {{ $t('开卡') }}</h2>
            <Cards></Cards>
        </section>

        <!-- 赚币宝入口暂时隐藏。
        <div class="flex ac mt40">
            <img src="@/assets/home/4.png" class="img48 mr10">
            <div class="main size28 bold6">{{ $t('赚币宝') }}</div>
        </div>

        <div class="card mt30">
            <div class="flex jb ac">
                <div class="tag flex ac">
                    <img src="@/assets/common/usdt.png" class="img32 mr6">
                    <div class="size24 bold6">{{ assetUSDT }}</div>
                </div>
                <div class="flex ac size24 opc5" @click="routerPush('/yueBao')">
                    <div class="mr5">{{ $t('查看明细') }}</div>
                    <van-icon name="arrow" />
                </div>
            </div>
            <div class="flex ac mt30">
                <div class="flex1">
                    <div class="size40 bold6 main">
                        <CusNumber :amount="yuebao?.total_income" sizeClass="size28"></CusNumber>
                    </div>
                    <div class="size24 opc5 mt10">{{ $t('合计收益') }}</div>
                </div>
                <div class="cardLine mr60 ml60"></div>
                <div class="flex1">
                    <div class="size40 bold6 main">
                        <CusNumber :amount="yuebao?.yesterday_income" sizeClass="size28"></CusNumber>
                    </div>
                    <div class="size24 opc5 mt10">{{ $t('昨日收益') }}</div>
                </div>
            </div>
        </div> -->
    </main>

    <Popup v-model:show="show"></Popup>

    <van-popup v-model:show="showNoticePop" style="background-color: transparent !important;" overlay-class="cusMask" teleport="#app">
        <div class="popupCenter mainCard">
            <div class="size28 bold">{{ noticePopInfo.title }}</div>

            <div class="size24 opc6 mt10">{{ noticePopInfo.updated_at }}</div>

            <div class="noticecontent mt30" v-html="noticePopInfo.content"></div>

            <div class="flex ac mt60 font2 size28">
                <div class="mainBtn flex1 flex jc ac" @click="readNotice">{{ $t('知道了') }}</div>
            </div>
        </div>
    </van-popup>
</template>

<script setup lang="ts">
import { apiBanner, apiConfig, apiMessage } from '@/api/home';
import { appName, assetAIX, assetAXE, assetNFTC } from '@/config';
import { onMounted, ref, watch } from 'vue';
import { routerPush } from '@/router';
import { useNotice } from '@/hooks/useNotice';
import Cards from './components/Cards.vue';
import { useUserStore, useAppStore } from '@/store';
import Popup from './components/Popup.vue';
import { storeToRefs } from 'pinia';
import { apiUserInfo } from '@/api/user';

const show = ref(false)

const userStore = useUserStore()
const { userInfo } = storeToRefs(userStore)

const appStore = useAppStore()
const { isH5 } = storeToRefs(appStore)


const goToAix = () => {
    if (!isH5.value) {
        const flutterWindow = window as Window & {
            sendMessageToFlutter?: (message: string) => void
        }
        if (typeof flutterWindow.sendMessageToFlutter === 'function') {
            flutterWindow.sendMessageToFlutter(JSON.stringify({ type: 'openAix' }))
        }
        return
    }

    window.location.href = 'https://www.aixquant.net/aix'
}

const loadUserInfo = async () => {
    userInfo.value = await apiUserInfo()
    if(userInfo.value?.email && Number(userInfo.value.google_enabled) === 0){
        routerPush('/googleAuthenticator')
        return
    }
    if(!userInfo.value?.finance_level){
        show.value = true
    }
}
loadUserInfo()

// 统计
const stats = ref()
const loadStats = async () => {
    stats.value = await apiConfig()
}

// 轮播图
const banners = ref<{ img_url: string; title?: string }[]>([])
const loadBanners = async () => {
    const response = await apiBanner() as unknown as { banners?: typeof banners.value }
    banners.value = response?.banners ?? []
}

// 通知
const messages = ref()
const loadMessage = async () => {
    const res:any = await apiMessage(1)
    messages.value = res.list
}
const tickerTrack = ref<HTMLDivElement>()
const tickerDuration = ref(20)
const tickerSpeed = 42

watch(tickerTrack, (track, _, onCleanup) => {
    const group = track?.firstElementChild
    if (!group) return

    const updateDuration = () => {
        const width = group.getBoundingClientRect().width
        if (width > 0) tickerDuration.value = width / tickerSpeed
    }
    updateDuration()
    if (typeof ResizeObserver === 'undefined') return

    const observer = new ResizeObserver(updateDuration)
    observer.observe(group)
    onCleanup(() => observer.disconnect())
}, { flush: 'post' })

// 公告
const { noticeList, loadNotice, loadNoticePop, showNoticePop, readNotice, noticePopInfo } = useNotice()

onMounted(()=>{
    loadStats()
    loadBanners()
    loadMessage()
    loadNotice()
    loadNoticePop()
})
</script>

<style lang="scss" scoped>
.home-page {
    --home-gold: #f4b42a;
    background-color: #000;
}

.home-banners {
    position: relative;
    height: 750px;
}

.banner-swiper {
    height: 100%;
}

.banner-image {
    width: 100%;
    height: 100%;
    object-fit: cover;
}

.ticker {
    position: fixed;
    z-index: 10;
    top: calc(109px + env(safe-area-inset-top));
    right: 0;
    left: 10px;
    display: flex;
    align-items: center;
    gap: 10px;
    height: 54px;
    border-radius: 999px 0 0 999px;
    background: linear-gradient(90deg, #3e2700ed, #211405a6);
    -webkit-backdrop-filter: blur(20px) saturate(125%);
    backdrop-filter: blur(20px) saturate(125%);
    color: $main-color;

    &::before {
        content: '';
        position: absolute;
        inset: 0;
        padding: 1px 0 1px 1px;
        border-radius: inherit;
        background: linear-gradient(90deg, $main-color, #ffe5a57a 72%, #ffe5a533);
        -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
        -webkit-mask-composite: xor;
        mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
        mask-composite: exclude;
        pointer-events: none;
    }
}

.ticker-messages {
    flex: 1;
    min-width: 0;
    height: 100%;
    overflow: hidden;
    scrollbar-width: none;
    font-size: 28px;
    line-height: 36px;
    white-space: nowrap;

    &:focus-visible {
        overflow-x: auto;
    }

    &:focus-visible .ticker-track {
        animation-play-state: paused;
    }
}

.ticker-track {
    display: flex;
    width: max-content;
    min-width: 200%;
    height: 100%;
    animation: ticker-left linear infinite;
}

.ticker-group {
    flex: 1 0 auto;
    display: flex;
    align-items: center;
    gap: 48px;
    padding-right: 48px;
}

@keyframes ticker-left {
    to {
        transform: translate3d(-50%, 0, 0);
    }
}

.ticker-brand {
    flex: 0 0 54px;
    display: grid;
    place-items: center;
    width: 54px;
    height: 54px;
    background: url('@/assets/home/redesign/ticker-ring.svg') center no-repeat;
    background-size: 54px 54px;

    img {
        width: 32.6px;
        height: 25.1px;
    }
}

@media (prefers-reduced-motion: reduce) {
    .ticker-messages {
        overflow-x: auto;
    }

    .ticker-track {
        min-width: 100%;
        animation: none;
    }

    .ticker-group[aria-hidden='true'] {
        display: none;
    }
}

.market {
    position: relative;
    display: grid;
    gap: 20px;
    margin: -48px 30px 0;
    font-variant-numeric: tabular-nums;
}

.aix-quote,
.token-quote {
    border-radius: 20px;
    padding: 30px;
}

.aix-quote {
    min-height: 223px;
    color: #6b420c;
    background: linear-gradient(90deg, #ffe6b4, #fdc45d);
}

.aix-values {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    flex-wrap: wrap;
    gap: 0 20px;
    font-size: 40px;
    font-weight: 600;
    line-height: 60px;
    overflow-wrap: anywhere;
}

.aix-label {
    color: #6b420c99;
    font-size: 28px;
    line-height: 39px;
}

.aix-price {
    display: inline-block;
    margin-top: 10px;
    padding: 10px 12px;
    border-radius: 12px;
    background: linear-gradient(90deg, #d89756, #844a00);
    color: $white;
    font-size: 24px;
    line-height: 34px;
    overflow-wrap: anywhere;
}

.token-quote {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    min-height: 161px;
    border: 1px solid #cd8d4b80;
    background-color: #cd8d4b1a;
}

.token-values {
    min-width: 0;
}

.token-price {
    font-size: 40px;
    font-weight: 500;
    line-height: 60px;
    overflow-wrap: anywhere;
}

.token-label {
    margin-top: 2px;
    color: #ffffff99;
    font-size: 28px;
    line-height: 39px;
}

.token-name {
    flex-shrink: 0;
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 10px 20px 10px 10px;
    border-radius: 999px;
    background-color: #ffffff1a;
    font-size: 24px;
    font-weight: 500;
}

.announcements {
    padding: 60px 30px;
}

.announcement-heading {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    color: inherit;
}

.announcement-heading h2 {
    display: flex;
    align-items: center;
    gap: 10px;
    font-size: 32px;
    font-weight: 500;
    line-height: 48px;

    img {
        flex-shrink: 0;
    }
}

.announcement-more {
    flex-shrink: 0;
    color: var(--home-gold);
    font-size: 24px;
    text-decoration: underline;
}

.announcement-list {
    height: 39px;
    margin-top: 30px;
}

.announcement-link {
    display: block;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    color: #ffffff80;
    font-size: 28px;
    line-height: 39px;
}

.services {
    overflow: hidden;
    padding: 30px 0 80px;
    background-color: #ffc5621a;
}

.quant {
    padding: 0 30px;
}

.quant-heading {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    min-height: 60px;

    h2 {
        font-weight: 600;
        font-size: 40px;
        line-height: 1.2;
        background: linear-gradient(90deg, #efdbab, #f7f5d6 15.7%, #d2ac6b 78.49%);
        background-clip: text;
        -webkit-text-fill-color: transparent;
    }

    span {
        max-width: 270px;
        font-size: 24px;
        text-align: right;

        &::after {
            content: '';
            display: block;
            width: 60px;
            height: 4px;
            margin: 6px 0 0 auto;
            border-radius: 99px;
            background: linear-gradient(90deg, #efdbab, #f7f5d6 15.7%, #d2ac6b 78.49%);
        }
    }
}

.quant-button {
    width: 100%;
    height: 80px;
    margin-top: 30px;
    padding: 0 20px;
    border: 0;
    border-radius: 20px;
    font-family: inherit;
    font-size: 32px;
    font-weight: 600;
    cursor: pointer;
}

.cards-heading {
    position: relative;
    z-index: 1;
    margin: 80px 30px 40px;
    text-align: center;
    font-size: 48px;
    font-weight: 600;
    line-height: 1.5;
}

.noticecontent {
    width: 100%;
    max-height: 60vh;
    overflow-y: auto;
    scrollbar-width: none;
}
</style>
