<template>
    <div class="binding-list-page">
        <CusNav :title="$t('绑定列表')" :show-bg="false" />

        <van-pull-refresh v-bind="refreshProps">
            <van-list v-bind="listProps">
                <main class="binding-list">
                    <article v-for="item in bindings" :key="item.id" class="binding-card">
                        <img :src="cardFrame" alt="" class="binding-card__frame">
                        <img v-if="item.logo || item.name === 'China'" :src="item.logo || chinaFlag" :alt="item.name" class="binding-card__flag">
                        <div class="binding-card__country bold6">{{ item.name }}</div>

                        <div class="binding-card__label size24">{{ $t('绑定金额') }}</div>
                        <div class="binding-card__amount flex ac bold6">
                            <img :src="usdtIcon" alt="" class="binding-card__usdt">
                            <span class="binding-card__amount-number" v-init="item.amount"></span>
                            <span class="binding-card__amount-unit">USDT</span>
                        </div>
                        <div class="binding-card__exchange size24">≈ <span v-init="item.aix_amount"></span> AIX</div>

                        <div class="binding-card__details size24">
                            <div class="binding-card__detail-row">
                                <span>{{ $t('绑定NFT') }}：{{ item.nft_name }}</span>
                                <span class="binding-card__date">{{ formatDate(item.created_at) }}</span>
                            </div>
                            <div v-if="item.card && (item.card.product_name || item.card.card_number)" class="binding-card__detail-row">
                                <span>
                                    {{ $t('虚拟卡') }}<template v-if="item.card.product_name">：{{ item.card.product_name }}</template>
                                </span>
                                <bdi v-if="item.card.card_number" dir="ltr" class="binding-card__number">{{ item.card.card_number }}</bdi>
                            </div>
                        </div>
                        <div class="binding-card__divider"></div>

                        <table class="binding-card__earnings size24">
                            <thead>
                                <tr>
                                    <td></td>
                                    <th scope="col">{{ $t('释放额度') }}</th>
                                    <th scope="col">{{ $t('实际到账') }}</th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr>
                                    <th scope="row">{{ $t('总收益') }}</th>
                                    <td>{{ formatIncome(item.total_income, assetUSDT) }}</td>
                                    <td class="binding-card__total">{{ formatIncome(item.release_axe, assetAXE) }}</td>
                                </tr>
                                <tr>
                                    <th scope="row">{{ $t('今日收益') }}</th>
                                    <td>{{ formatIncome(item.today_income, assetUSDT) }}</td>
                                    <td>{{ formatIncome(item.today_axe, assetAXE) }}</td>
                                </tr>
                            </tbody>
                        </table>
                    </article>
                    <CusEmpty v-if="listData && !loading && bindings.length === 0" />
                </main>
            </van-list>
        </van-pull-refresh>
    </div>
</template>

<script setup lang="ts">
import CusNav from '@/components/CusNav/index.vue'
import CusEmpty from '@/components/CusEmpty/index.vue'
import cardFrame from '@/assets/benefit/benefit-card-frame-large.webp'
import chinaFlag from '@/assets/benefit/china-flag.png'
import usdtIcon from '@/assets/common/usdt.png'
import type { MallBindingCard } from '@/api/nft'
import { assetAXE, assetUSDT } from '@/config'
import { useLoadList } from '@/hooks/useLoadList'
import { usePullRefresh } from '@/hooks/usePullRefresh'
import BigNumber from 'bignumber.js'
import { computed, onMounted } from 'vue'

interface BindingRecord {
    id: number
    shop_id: number
    name: string
    logo: string
    amount: number | string
    aix_amount: number | string
    nft_name: string
    card?: MallBindingCard | null
    created_at: string
    total_income: number | string
    today_income: number | string
    release_axe?: number | string | null
    today_axe?: number | string | null
}

const { list, listData, loading, props: listProps, loadList } = useLoadList('/api/shop/bindings', 'bindings', null, 20)
const { props: refreshProps } = usePullRefresh(loadList)
const bindings = computed<BindingRecord[]>(() => (list.value ?? []) as BindingRecord[])
const formatDate = (value: string) => value.replace(/-/g, '.')
const formatIncome = (amount: number | string | null | undefined, asset: string) => {
    const value = new BigNumber(amount ?? NaN)
    return value.isFinite() ? `${value.isZero() ? '0.00' : value.toFormat()} ${asset}` : '—'
}

onMounted(loadList)
</script>

<style lang="scss" scoped>
.binding-list-page {
    min-height: 100%;
    background: #040404;
}

.binding-list {
    display: flex;
    flex-direction: column;
    gap: 20px;
    padding: 58px 30px 40px;
}

.binding-card {
    position: relative;
    flex: none;
    min-height: 429px;
    padding: 211px 30px 26px;
    color: #fff;

    &__frame {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        pointer-events: none;
    }

    &__flag {
        position: absolute;
        top: 0;
        right: 20px;
        width: 140px;
        height: 95px;
        border-radius: 16px;
        object-fit: cover;
    }

    &__country {
        position: absolute;
        top: 115px;
        right: 20px;
        width: 140px;
        text-align: center;
        font-size: 28px;
        line-height: 1.4;
        color: transparent;
        background: linear-gradient(90deg, #efb152, #efcd80 49.4%, #efb152);
        background-clip: text;
        -webkit-background-clip: text;
    }

    &__label {
        position: absolute;
        top: 35px;
        left: 30px;
        color: rgba(255, 255, 255, .5);
    }

    &__amount {
        position: absolute;
        top: 79px;
        left: 30px;
        gap: 10px;
        line-height: 1.25;
    }

    &__usdt {
        width: 44px;
        height: 44px;
    }

    &__amount-number {
        font-size: 48px;
    }

    &__amount-unit {
        font-size: 32px;
    }

    &__exchange {
        position: absolute;
        top: 155px;
        left: 30px;
        color: #ff2e26;
    }

    &__details {
        position: relative;
        display: grid;
        gap: 8px;
        line-height: 1.4;
    }

    &__detail-row {
        display: flex;
        justify-content: space-between;
        align-items: baseline;
        gap: 16px;
        overflow-wrap: anywhere;
    }

    &__date,
    &__number {
        flex-shrink: 0;
        white-space: nowrap;
    }

    &__date {
        color: rgba(255, 255, 255, .5);
    }

    &__divider {
        position: relative;
        height: 1px;
        margin: 31px 0 21px;
        background: rgba(255, 255, 255, .2);
    }

    &__earnings {
        position: relative;
        width: 100%;
        border-collapse: collapse;
        table-layout: fixed;
        text-align: right;
        line-height: 1.35;
        font-variant-numeric: tabular-nums;

        th {
            color: rgba(255, 255, 255, .62);
            font-weight: 400;
        }

        th, td {
            padding-block: 4px;
            overflow-wrap: anywhere;
        }

        tbody th {
            text-align: left;
        }
    }

    &__total {
        color: #e6c333;
    }
}
</style>
