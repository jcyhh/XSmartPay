<template>
    <div class="head flex jb ac" :class="{ 'home-head': isHome }">
        <div class="flex ac">
            <img :src="isHome ? homeBrand : brand" class="logo" alt="">
            <div class="size24 bold ml10">{{ appName }}</div>
        </div>
        <div class="flex ac">
            <div class="flex ac level mr20 animate__animated animate__zoomIn ani5" v-if="userInfo?.is_council">
                <img :src="isHome ? homeCouncil : council" class="img44 mr8" alt="">
                <div class="linearTxt size20 bold">{{ $t('理事会') }}</div>
            </div>
            <button v-if="isHome" class="home-language img52" type="button" :aria-label="$t('切换语言')" @click="show=true">
                <img src="@/assets/home/redesign/language.svg" alt="" class="img32">
            </button>
            <img v-else src="@/assets/common/lang.png" class="img52" @click="show=true">
            <RouterLink v-if="showWalletLink" class="mainBtn home-wallet" to="/bindAddress">
                {{ $t('绑定钱包') }}
            </RouterLink>
        </div>
    </div>
    <div :class="isHome ? 'home-head-gap' : 'gap100'"></div>

    <div class="content">
        <RouterView></RouterView>
    </div>

    <div class="gap100"></div>
    <div class="safeArea"></div>
    <div class="tabbar" :class="{ 'home-tabbar': isHome }">
        <div class="bar flex ac">

            <div v-for="item in tabbar" :key="item.path" class="flex1 flex col ac" @click="routerReplace(item.path)">
                <div v-if="isHome && item.path === '/home/index'" class="home-tab-icon img44">
                    <img :src="redesignedHomeIcon" class="img36" alt="">
                </div>
                <img v-else :src="navigationIcon(item)" class="img44" alt="">
                <div class="size24 mt4 tc" :class="isActive(item.path) ? 'main' : ''">{{ item.name }}</div>
            </div>
        </div>
        <div class="safeArea"></div>
    </div>

    <CusLang v-model:show="show"></CusLang>
</template>

<script setup lang="ts">
import CusLang from '@/components/CusLang/index.vue';
import { computed, ref } from 'vue';
import { appName } from '@/config';
import { useRoute } from 'vue-router';
import brand from '@/assets/tabbar/logo.png'
import council from '@/assets/tabbar/level.png'
import homeBrand from '@/assets/home/redesign/brand.webp'
import homeCouncil from '@/assets/home/redesign/council.webp'
import redesignedHomeIcon from '@/assets/home/redesign/tab-home.svg'
import redesignedPayIcon from '@/assets/home/redesign/tab-pay.svg'
import redesignedMineIcon from '@/assets/home/redesign/tab-mine.svg'
import homeIcon from '@/assets/tabbar/home.png'
import homeActIcon from '@/assets/tabbar/homeAct.png'
import payIcon from '@/assets/tabbar/pay.png'
import payActIcon from '@/assets/tabbar/payAct.png'
import benefitIcon from '@/assets/tabbar/benefit.png'
import benefitActIcon from '@/assets/tabbar/benefitAct.png'
// import cardIcon from '@/assets/tabbar/card.png'
// import cardActIcon from '@/assets/tabbar/cardAct.png'
import userIcon from '@/assets/tabbar/user.png'
import userActIcon from '@/assets/tabbar/userAct.png'
import newsIcon from '@/assets/tabbar/news.png'
import newsActIcon from '@/assets/tabbar/newsAct.png'
import { t } from '@/locale';
import { routerReplace } from '@/router';
import { useAppStore, useDappStore, useUserStore } from '@/store';
import { storeToRefs } from 'pinia';

const userStore = useUserStore()
const { userInfo } = storeToRefs(userStore)
const appStore = useAppStore()
const { isH5, lang } = storeToRefs(appStore)
const { providerStatus } = storeToRefs(useDappStore())

const tabbarLocaleMap: Record<string, { home: string; pay: string; benefit: string; draw: string; forum: string; mine: string }> = {
    zh: { home: '首页', pay: '支付', benefit: '权益', draw: '抢卡', forum: '论坛', mine: '我的' },
    hk: { home: '首頁', pay: '支付', benefit: '權益', draw: '搶卡', forum: '論壇', mine: '我的' },
    en: { home: 'Home', pay: 'Pay', benefit: 'Benefits', draw: 'Card', forum: 'Forum', mine: 'Me' },
    ko: { home: '홈', pay: '결제', benefit: '혜택', draw: '카드', forum: '포럼', mine: '내정보' },
    ja: { home: 'ホーム', pay: '決済', benefit: '特典', draw: 'カード', forum: '掲示板', mine: 'マイ' },
    ru: { home: 'Дом', pay: 'Оплата', benefit: 'Преимущества', draw: 'Карта', forum: 'Форум', mine: 'Мой' },
    ma: { home: 'Utama', pay: 'Bayar', benefit: 'Manfaat', draw: 'Kad', forum: 'Forum', mine: 'Saya' },
    id: { home: 'Home', pay: 'Bayar', benefit: 'Manfaat', draw: 'Kartu', forum: 'Forum', mine: 'Saya' },
    vi: { home: 'Home', pay: 'Pay', benefit: 'Quyền lợi', draw: 'Thẻ', forum: 'Forum', mine: 'Tôi' },
    hi: { home: 'होम', pay: 'पे', benefit: 'लाभ', draw: 'कार्ड', forum: 'फोरम', mine: 'मेरी' }
}

const tabbarText = computed(() => tabbarLocaleMap[lang.value] || {
    home: t('首页'),
    pay: t('全球付'),
    benefit: t('权益'),
    draw: t('抢卡'),
    forum: t('论坛'),
    mine: t('我的')
})

const tabbar = computed(()=>([
    {
        name: tabbarText.value.home,
        icon: homeIcon,
        iconAct: homeActIcon,
        path: '/home/index'
    },
    {
        name: tabbarText.value.pay,
        icon: payIcon,
        iconAct: payActIcon,
        path: '/pay/index'
    },
    {
        name: tabbarText.value.benefit,
        icon: benefitIcon,
        iconAct: benefitActIcon,
        path: '/benefit/index'
    },
    // {
    //     name: tabbarText.value.draw,
    //     icon: cardIcon,
    //     iconAct: cardActIcon,
    //     path: '/draw/index'
    // },
    {
        name: tabbarText.value.forum,
        icon: newsIcon,
        iconAct: newsActIcon,
        path: '/news/index'
    },
    {
        name: tabbarText.value.mine,
        icon: userIcon,
        iconAct: userActIcon,
        path: '/user/index'
    }
]))

const show = ref(false)

const route = useRoute()
const currentRoute = computed(()=> route.fullPath)
const isHome = computed(() => route.path === '/home/index')
const showWalletLink = computed(() =>
    isHome.value && !!userInfo.value && !userInfo.value.address && (!isH5.value || providerStatus.value !== 1)
)

const homeNavigationIcons: Record<string, string> = {
    '/pay/index': redesignedPayIcon,
    '/user/index': redesignedMineIcon
}
const isActive = (path: string) => currentRoute.value === path || (isHome.value && path === '/home/index')
const navigationIcon = (item: (typeof tabbar.value)[number]) =>
    (isHome.value && homeNavigationIcons[item.path]) || (isActive(item.path) ? item.iconAct : item.icon)
</script>

<style lang="scss" scoped>
.head {
    width: 100vw;
    height: 100px;
    background-color: #FFFFFF0A;
    z-index: 10;
    padding: 0 30px;
    position: fixed;
    top: 0;
    left: 0;
    z-index: 100;
    backdrop-filter: blur(20px);
    -webkit-backdrop-filter: blur(20px);
    .logo{
        width: 40px;
        height: 30px;
    }

    .level{
        height: 52px;
        border-radius: 26px;
        padding: 0 12px;
        background-color: #F6F6F61A;
        position: relative;
        &::before{
            content: '';
            position: absolute;
            z-index: -1;
            top: -1px;
            left: -1px;
            right: -1px;
            bottom: -1px;
            border-radius: 26px;
            background: linear-gradient(#666666, #F0CC7F);
            mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
            mask-composite: xor;
            -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
            -webkit-mask-composite: xor;
            padding: 1px;
        }
    }
}
.home-head,
.home-head-gap {
    height: calc(100px + env(safe-area-inset-top));
}
.home-head {
    padding-top: env(safe-area-inset-top);
    border-bottom: 1px solid #ffffff1a;

    .level {
        border: 1px solid #f0cc7f;

        &::before {
            content: none;
        }
    }
}
.home-language {
    flex-shrink: 0;
    display: grid;
    place-items: center;
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: url('@/assets/home/redesign/language-ring.svg') center / 52px 52px no-repeat;
    cursor: pointer;

    img {
        -webkit-mask: url('@/assets/home/redesign/language-mask.svg') center / 32px 32px no-repeat;
        mask: url('@/assets/home/redesign/language-mask.svg') center / 32px 32px no-repeat;
    }
}
.home-wallet {
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 52px;
    height: auto;
    margin-left: 20px;
    padding: 5px 20px;
    border-radius: 999px;
    font-size: 24px;
    font-weight: 600;
    line-height: 1.15;
    text-align: center;
}
.tabbar{
    width: 100vw;
    background: linear-gradient(#000000, #222222);
    position: fixed;
    bottom: 0;
    left: 0;
    border: 1px solid transparent;
    z-index: 10;
    border-radius: 30px 30px 0 0;
    &::before{
        content: '';
        position: absolute;
        z-index: -1;
        top: -1px;
        left: -1px;
        right: -1px;
        bottom: -1px;
        border-radius: 30px 30px 0 0;
        background: linear-gradient(rgba(255, 255, 255, 0.2), #FFFFFF00);
        mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
        mask-composite: xor;
        -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
        -webkit-mask-composite: xor;
        padding: 1px;
    }
    .bar{
        height: 100px;
    }
}
.home-tabbar {
    background: url('@/assets/home/redesign/tabbar.png') center top / 100% 98px no-repeat, #222;
    border-color: #ffffff40;
    border-bottom: 0;
    color: #ffffff80;

    &::before {
        content: none;
    }

    .bar {
        height: 98px;
    }

    .main {
        color: #efcd80;
    }
}
.home-tab-icon {
    position: relative;
    display: grid;
    place-items: center;

    &::after {
        content: '';
        position: absolute;
        bottom: 4px;
        left: 17px;
        width: 10px;
        height: 16px;
        border-radius: 5px 5px 0 0;
        background-color: #efcd80;
    }
}
.tc{
    max-width: 100%;
    line-height: 1;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}
</style>
