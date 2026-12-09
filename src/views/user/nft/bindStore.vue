<template>
    <div class="benefit-page">
        <img :src="storeHero" alt="" class="benefit-background benefit-background--top animate__animated animate__zoomIn">
        <img :src="pageBackground" alt="" class="benefit-background benefit-background--bottom animate__animated animate__fadeIn">

        <main class="benefit-content pl30 pr30">
            <section class="benefit-intro">
                <h1 class="size60 bold6">{{ $t('绑定优质商城') }}</h1>
                <p class="size24">{{ $t('持有并绑定指定 NFT，共享长期收益') }}</p>
            </section>

            <fieldset class="benefit-fields" :disabled="!canBind">
                <section class="country-card rel mt40">
                    <img :src="cardFrame" alt="" class="country-card__frame">
                    <img v-if="countryFlag" :src="countryFlag" alt="" class="country-card__flag" @error="onCountryLogoError(selectedCountry?.id)">
                    <div class="country-card__details">
                        <div class="country-card__name bold6">{{ selectedCountry?.name || $t('请选择国家') }}</div>
                        <div class="country-card__status flex ac size24">
                            <span class="country-card__dot"></span>
                            {{ $t('绑定国家') }}
                        </div>
                    </div>
                    <button type="button" class="mainButton country-card__select flex jc ac main bold6" @click="openCountryPicker">
                        {{ $t('选择国家') }}
                    </button>
                </section>

                <button type="button" class="binding-select flex jb ac mt40 size28" @click="openNftPicker">
                    <span>{{ $t('选择NFT') }}</span>
                    <span class="flex ac yellow">
                        {{ selectedNft?.name || $t('请选择') }}
                        <van-icon name="arrow" class="binding-select__arrow ml10" />
                    </span>
                </button>

                <button type="button" class="binding-select flex jb ac mt30 size28"
                    :disabled="loadingCards || submitting" @click="openCardPicker">
                    <span class="flex0">{{ $t('选择虚拟卡') }}</span>
                    <span class="binding-select__value flex ac yellow ml20">
                        <span v-if="loadingCards">{{ $t('加载中...') }}</span>
                        <span v-else-if="selectedCard" class="line1 tr">{{ formatCardLabel(selectedCard) }}</span>
                        <span v-else>{{ $t('请选择') }}</span>
                        <van-icon name="arrow" class="binding-select__arrow flex0 ml10" />
                    </span>
                </button>

                <section class="amount-card mt30">
                    <div class="flex jb ac size24">
                        <span class="bold5">{{ $t('绑定金额') }}</span>
                    </div>
                    <div class="amount-card__input flex jb ac">
                        <input v-model="amount" type="number" inputmode="decimal" :placeholder="amountPlaceholder" :aria-label="$t('绑定金额')" class="flex1">
                        <div class="amount-card__currency flex ac bold6 size28">
                            <img :src="usdtIcon" alt="" class="img32 mr6">
                            USDT
                        </div>
                    </div>
                    <div class="amount-card__line"></div>
                    <div class="flex jb ac mt20 size24">
                        <span class="red">≈ <span v-init="estimatedAix"></span> AIX</span>
                        <span class="flex ac">
                            <img :src="walletIcon" alt="" class="img24 mr8">
                            <span v-init="userInfo?.balance_aix"></span> AIX
                            <button type="button" class="amount-card__all green ml10 size24" @click="inputAll">{{ $t('全部') }}</button>
                        </span>
                    </div>
                    <div class="amount-card__rate size24 opc5 mt30">
                        {{ $t('参考汇率') }}：1 USDT ≈ <span v-if="price.isGreaterThan(0)" v-init="aixRate"></span><span v-else>--</span> AIX
                    </div>
                    <p v-if="bindingConfigInvalid" class="amount-card__limit-status size24 mt20">
                        {{ $t('绑定额度未配置') }}
                    </p>
                    <div class="amount-card__password flex jb ac size26">
                        <label for="benefit-pay-password">{{ $t('支付密码') }}</label>
                        <input id="benefit-pay-password" v-model="payPassword" type="password" inputmode="numeric" autocomplete="current-password" :placeholder="$t('请输入')" class="flex1">
                    </div>
                </section>
            </fieldset>

            <button type="button" class="mainBtn benefit-submit flex jc ac bold6 size32 mt40"
                :disabled="primaryLoading || loadingCards || submitting || (canBind && bindingConfigInvalid)" @click="onPrimaryAction">
                {{ primaryButtonText }}
            </button>
            <button type="button" class="mainButton benefit-list flex jc ac main bold6 size28 mt20"
                :disabled="!canBind" @click="routerPush('/benefit/bindings')">
                {{ $t('绑定列表') }}
            </button>
            <div class="gap100"></div>
        </main>
    </div>

    <CusPicker v-if="canBind" v-model:show="countryPickerShow" :list="countries" :default-index="countryPickerCurrent" :is-item-disabled="isCountryDisabled" allow-empty :title="$t('请选择国家')" @change="onCountryChange">
        <template #default="{ item }">
            <div class="flex jc ac">
                <img v-if="getCountryFlag(item)" :src="getCountryFlag(item)" :alt="item.name" class="img48 mr10" @error="onCountryLogoError(item.id)">
                <span class="size28 bold5">{{ item.name }}</span>
                <span v-if="item.status === 0" class="size24 ml10">{{ $t('(待开放)') }}</span>
            </div>
        </template>
    </CusPicker>

    <CusPicker v-if="canBind" v-model:show="nftPickerShow" :list="unboundNfts" :default-index="nftPickerCurrent" allow-empty :title="$t('选择NFT')" @change="nftPickerCurrent = $event">
        <template #default="{ item }">
            <div class="flex jc ac">
                <img :src="item.image" :alt="item.name" class="img48 mr10">
                <span class="size28 bold5">{{ item.name }}</span>
            </div>
        </template>
    </CusPicker>

    <CusPicker v-if="canBind" ref="cardPicker" v-model:show="cardPickerShow" :list="availableCards" :title="$t('选择虚拟卡')" @change="onCardChange">
        <template #default="{ item }">
            <div class="binding-card-option line1 size28 bold5">{{ formatCardLabel(item) }}</div>
        </template>
    </CusPicker>

</template>

<script setup lang="ts">
import CusPicker from '@/components/CusPicker/index.vue'
import { apiConfig } from '@/api/home'
import { apiBindCountry, apiMallBindingCards, apiNftBindingConfig, apiNftOrders, apiNftShops, type MallBindingCard } from '@/api/nft'
import { useUserStore } from '@/store'
import { routerPush } from '@/router'
import { t } from '@/locale'
import { message } from '@/utils/message'
import BigNumber from 'bignumber.js'
import { storeToRefs } from 'pinia'
import { computed, onMounted, ref, shallowRef } from 'vue'
import cardFrame from '@/assets/benefit/benefit-card-frame.webp'
import chinaFlag from '@/assets/benefit/china-flag.png'
import pageBackground from '@/assets/benefit/page-background.webp'
import storeHero from '@/assets/benefit/store-hero.webp'
import walletIcon from '@/assets/benefit/wallet.svg'
import usdtIcon from '@/assets/common/usdt.png'

interface NftOrder {
    id: number
    name: string
    image: string
}

interface Country {
    id: number
    name: string
    logo: string
    status: 0 | 1
}

const userStore = useUserStore()
const { userInfo } = storeToRefs(userStore)
const profileState = ref<'loading' | 'ready' | 'error'>('loading')
const canBind = computed(() => profileState.value === 'ready' && Boolean(userInfo.value?.mall_mobile))
const bindingConfigState = ref<'loading' | 'ready' | 'error'>('loading')
const bindingAmountRange = shallowRef<{ min: BigNumber; max: BigNumber }>()
const bindingConfigInvalid = computed(() => bindingConfigState.value === 'ready' && !bindingAmountRange.value)
const amountPlaceholder = computed(() => {
    const range = bindingAmountRange.value
    return range ? `${range.min.toFixed()} ~ ${range.max.toFixed()}` : '0.00'
})
const primaryLoading = computed(() => profileState.value === 'loading'
    || (canBind.value && bindingConfigState.value === 'loading'))
const primaryButtonText = computed(() => {
    if (primaryLoading.value) return t('加载中...')
    if (profileState.value === 'error' || (canBind.value && bindingConfigState.value === 'error')) return t('重新加载')
    return t(canBind.value ? '立即绑定' : '请绑定商城账户')
})
const countries = ref<Country[]>([])
const countryPickerShow = ref(false)
const countryPickerCurrent = ref(-1)
const selectedCountry = computed(() => countries.value[countryPickerCurrent.value])
const isCountryDisabled = (country: Country) => country.status !== 1
const onCountryChange = (index: number) => {
    if (countries.value[index]?.status === 1) countryPickerCurrent.value = index
}
const brokenCountryLogoIds = ref<number[]>([])
const getCountryFlag = (country?: Country) => {
    if (!country) return ''
    if (country.logo && !brokenCountryLogoIds.value.includes(country.id)) return country.logo
    return country.name === 'China' || country.name === '中国' ? chinaFlag : ''
}
const countryFlag = computed(() => getCountryFlag(selectedCountry.value))
const onCountryLogoError = (id?: number) => {
    if (id !== undefined && !brokenCountryLogoIds.value.includes(id)) brokenCountryLogoIds.value.push(id)
}
const nftPickerShow = ref(false)
const nftPickerCurrent = ref(-1)
const unboundNfts = ref<NftOrder[]>([])
const selectedNft = computed(() => unboundNfts.value[nftPickerCurrent.value])
const cardPicker = ref<InstanceType<typeof CusPicker>>()
const cardPickerShow = ref(false)
const loadingCards = ref(false)
const availableCards = ref<MallBindingCard[]>([])
const selectedCardId = ref<number>()
const selectedCardIndex = computed(() => availableCards.value.findIndex(card => card.id === selectedCardId.value))
const selectedCard = computed(() => availableCards.value[selectedCardIndex.value])
const formatCardLabel = (card: MallBindingCard) => `${card.product_name}（**${card.card_number.slice(-4)}）`
const onCardChange = (index: number) => {
    selectedCardId.value = availableCards.value[index]?.id
}
const amount = ref<number | string>('')
const payPassword = ref('')
const submitting = ref(false)
const aixPrice = ref('0')
const price = computed(() => new BigNumber(aixPrice.value || 0))
const aixRate = computed(() => price.value.isGreaterThan(0) ? new BigNumber(1).div(price.value).toNumber() : 0)
const estimatedAix = computed(() => {
    const input = new BigNumber(amount.value || 0)
    return price.value.isGreaterThan(0) && input.isFinite()
        ? input.div(price.value).toNumber()
        : 0
})
const loadCountries = async () => {
    const items: Country[] = []
    for (let page = 1; ; page += 1) {
        const res: any = await apiNftShops({ page_no: page, page_size: 20 })
        const pageItems: Country[] = res.shops ?? []
        items.push(...pageItems)
        if (pageItems.length < 20) break
    }
    countries.value = items
}
const openCountryPicker = async () => {
    if (countries.value.length === 0) {
        try {
            await loadCountries()
        } catch {
            return
        }
    }
    if (countries.value.length === 0) return message(t('暂无可选国家'))
    countryPickerShow.value = true
}
const loadNfts = async () => {
    const res: any = await apiNftOrders({ page_no: 1, page_size: 999, is_bind: 0 })
    unboundNfts.value = res.node_orders ?? []
}

const openNftPicker = async () => {
    if (unboundNfts.value.length === 0) {
        try {
            await loadNfts()
        } catch {
            return
        }
    }
    if (unboundNfts.value.length === 0) return message(t('暂无可绑 NFT'))
    nftPickerShow.value = true
}

const openCardPicker = async () => {
    if (!canBind.value || loadingCards.value || submitting.value) return
    loadingCards.value = true
    try {
        const { cards } = await apiMallBindingCards()
        availableCards.value = cards
        if (!selectedCard.value) selectedCardId.value = undefined
        if (cards.length === 0) return message(t('暂无可选虚拟卡'))
        cardPicker.value?.open(Math.max(0, selectedCardIndex.value))
    } catch {
        // 请求拦截器统一展示接口错误。
    } finally {
        loadingCards.value = false
    }
}

const inputAll = () => {
    const balance = new BigNumber(userInfo.value?.balance_aix ?? 0)
    if (!price.value.isGreaterThan(0) || !balance.isFinite()) return
    amount.value = balance.times(price.value).decimalPlaces(6, BigNumber.ROUND_DOWN).toFixed()
}

const loadBindingConfig = async () => {
    bindingConfigState.value = 'loading'
    try {
        const config = await apiNftBindingConfig()
        const min = new BigNumber(config?.mall_bind_amount_min ?? NaN)
        const max = new BigNumber(config?.mall_bind_amount_max ?? NaN)
        bindingAmountRange.value = min.isFinite() && max.isFinite() && min.gt(0) && max.gte(min) ? { min, max } : undefined
        bindingConfigState.value = 'ready'
    } catch {
        bindingConfigState.value = 'error'
    }
}

const submit = async () => {
    if (!canBind.value || loadingCards.value || submitting.value) return
    const range = bindingAmountRange.value
    if (bindingConfigState.value !== 'ready' || !range) return
    if (!selectedCountry.value) return message(t('请选择国家'))
    if (!selectedNft.value) return message(t('选择NFT'))
    if (!selectedCard.value) return message(t('选择虚拟卡'))
    if (String(amount.value).trim() === '') return message(t('请输入绑定金额'))
    const submittedAmount = new BigNumber(amount.value).decimalPlaces(6, BigNumber.ROUND_DOWN)
    if (!submittedAmount.isFinite() || submittedAmount.lt(range.min) || submittedAmount.gt(range.max)) {
        return message(t('单笔金额须在 {range} USDT 之间', { range: amountPlaceholder.value }))
    }
    if (!payPassword.value) return message(t('请输入支付密码'))

    submitting.value = true
    try {
        await apiBindCountry({
            shop_id: selectedCountry.value.id,
            node_order_id: selectedNft.value.id,
            card_id: selectedCard.value.id,
            amount: submittedAmount.toNumber(),
            pay_password: payPassword.value
        })
        message(t('绑定成功'), 'success')
        amount.value = ''
        payPassword.value = ''
        nftPickerCurrent.value = -1
        unboundNfts.value = []
        selectedCardId.value = undefined
        await Promise.allSettled([loadNfts(), userStore.loadUserInfo()])
    } catch {
        // 请求拦截器统一展示接口错误。
    } finally {
        submitting.value = false
    }
}

const loadBindingPage = async () => {
    profileState.value = 'loading'
    try {
        await userStore.loadUserInfo()
    } catch {
        profileState.value = 'error'
        return
    }

    profileState.value = 'ready'
    if (!canBind.value) return

    const [config] = await Promise.allSettled([apiConfig(), loadCountries(), loadNfts(), loadBindingConfig()])
    if (config.status === 'fulfilled') aixPrice.value = String((config.value as any)?.aix_price || 0)
}

const onPrimaryAction = () => {
    if (primaryLoading.value) return
    if (profileState.value === 'error') return loadBindingPage()
    if (!canBind.value) return routerPush('/user/bind/mall')
    if (bindingConfigState.value === 'error') return loadBindingConfig()
    return submit()
}

onMounted(loadBindingPage)
</script>

<style lang="scss" scoped>
.benefit-page {
    min-height: 100%;
    position: relative;
    isolation: isolate;
}

.benefit-content {
    position: relative;
    z-index: 1;
    padding-top: 90px;
    padding-bottom: 30px;

    button {
        font-family: inherit;

        &:disabled { cursor: default; }
    }
}

.benefit-fields {
    min-width: 0;
    border: 0;
}

.benefit-fields:disabled,
.benefit-submit:disabled,
.benefit-list:disabled {
    opacity: 0.5;
}

.benefit-intro {
    h1 {
        line-height: 1.25;
        background: linear-gradient(#fff, #ffe1ba);
        background-clip: text;
        -webkit-background-clip: text;
        color: transparent;
    }

    p {
        margin-top: 20px;
        color: #d2b496;
    }
}

.country-card {
    height: 318px;

    &__frame {
        width: 100%;
        height: 100%;
        position: absolute;
        inset: 0;
        pointer-events: none;
    }

    &__flag {
        width: 140px;
        height: 95px;
        position: absolute;
        top: 0;
        right: 20px;
        border-radius: 16px;
    }

    &__details {
        position: absolute;
        top: 22px;
        left: 30px;
    }

    &__name {
        font-size: 56px;
        line-height: 1.25;
        background: linear-gradient(90deg, #efb152, #efcd80 49.4%, #efb152);
        background-clip: text;
        -webkit-background-clip: text;
        color: transparent;
    }

    &__status {
        margin-top: 12px;
        color: #15ff00;
    }

    &__dot {
        width: 8px;
        height: 8px;
        margin-right: 10px;
        border-radius: 50%;
        background: currentColor;
    }

    &__select {
        height: 88px;
        position: absolute;
        right: 30px;
        bottom: 40px;
        left: 30px;
        font-size: 32px;
        cursor: pointer;
    }
}

.binding-select {
    width: 100%;
    height: 90px;
    padding: 0 30px;
    border: 1px solid #ffffff1a;
    border-radius: 999px;
    background: #ffffff1f;
    color: inherit;
    cursor: pointer;

    &__value {
        min-width: 0;
    }

    &__arrow {
        color: #ffffff80;
    }
}

.binding-card-option {
    padding: 0 24px;
}

.amount-card {
    min-height: 467px;
    padding: 28px 30px 30px;
    border: 2px solid #ffffff1a;
    border-radius: 32px;
    background: #ffffff1a;

    &__input {
        height: 132px;

        input {
            min-width: 0;
            color: #fff;
            font-size: 40px;
            font-weight: 600;

            &::placeholder {
                color: #ffffff80;
            }
        }
    }

    &__currency {
        height: 60px;
        padding: 0 15px;
        border: 1px solid #ffffff1a;
        border-radius: 999px;
        background: #c4c4c41a;
    }

    &__line {
        height: 1px;
        background: #ffffff1a;
    }

    &__rate {
        color: #fff;
    }

    &__limit-status {
        color: #d2b496;
        line-height: 1.4;
    }

    &__all {
        border: 0;
        background: none;
        cursor: pointer;
    }

    &__password {
        height: 90px;
        margin-top: 36px;
        padding: 0 30px;
        border-radius: 20px;
        background: #ffffff1a;

        input {
            min-width: 0;
            text-align: right;
            color: #fff;
            font-size: 28px;
        }
    }
}

.benefit-submit,
.benefit-list {
    width: 100%;
    height: 80px;
    border-radius: 999px;
    cursor: pointer;
}

.benefit-submit {
    border: 0;
}

.benefit-background {
    width: 100vw;
    height: auto;
    position: fixed;
    left: 0;
    z-index: -1;
    pointer-events: none;

    &--top {
        top: 0;
        transform-origin: right top;
    }

    &--bottom {
        bottom: 100px;
    }
}
</style>
