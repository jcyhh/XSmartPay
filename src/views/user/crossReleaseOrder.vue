<template>
    <CusNav :title="$t('商城质押订单')" :show-bg="false" :show-glass="false" />

    <CusTab v-model="current" :list="tabs" />

    <main class="pl30 pr30 pb30">
        <article v-for="item in orders" :key="item.id" class="cell card mb20">
            <header class="order-summary">
                <div>
                    <div class="size24 muted">{{ $t('总额度') }}({{ assetAIX }})</div>
                    <div class="size40 bold6 main mt20" v-init="item.total_amount"></div>
                </div>
                <div class="order-progress">
                    <div class="progress-track">
                        <CusProgress :progress="getPercent(item.release_count, item.total_count)"
                            role="progressbar" :aria-label="$t('释放次数')" :aria-valuemin="0"
                            :aria-valuenow="item.release_count" :aria-valuemax="item.total_count" />
                    </div>
                    <div class="progress-caption size24 mt10">
                        <span class="muted">{{ $t('释放次数') }}</span>
                        <span class="progress-count main">{{ item.release_count }} / {{ item.total_count }}</span>
                    </div>
                </div>
            </header>

            <dl class="order-metrics mt30 size20">
                <div>
                    <dt>{{ $t('今日释放') }}({{ assetAIX }})</dt>
                    <dd v-init="item.today_amount"></dd>
                </div>
                <div>
                    <dt>{{ $t('总释放') }}({{ assetAIX }})</dt>
                    <dd v-init="item.release_amount"></dd>
                </div>
                <div>
                    <dt>{{ $t('今日释放') }}({{ assetAXE }})</dt>
                    <dd v-init="item.today_axe"></dd>
                </div>
                <div>
                    <dt>{{ $t('总释放') }}({{ assetAXE }})</dt>
                    <dd v-init="item.release_axe"></dd>
                </div>
            </dl>

            <footer class="order-footer mt30 pt20 size24 muted">
                <time :datetime="item.created_at.replace(' ', 'T')">{{ item.created_at }}</time>
            </footer>
        </article>
        <CusEmpty v-if="orders.length === 0" />
        <p v-else class="tc size24 opc5 pt20">{{ $t('没有更多了') }}</p>
    </main>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import CusEmpty from '@/components/CusEmpty/index.vue'
import CusNav from '@/components/CusNav/index.vue'
import CusProgress from '@/components/CusProgress/index.vue'
import CusTab from '@/components/CusTab/index.vue'
import { assetAIX, assetAXE } from '@/config'
import { t } from '@/locale'
import { getPercent } from '@/utils'

const mockOrders = [
    {
        id: 1083,
        total_amount: '500.000000',
        today_amount: '0.000000',
        release_amount: '0.000000',
        today_axe: '0.000000',
        release_axe: '0.000000',
        release_count: 0,
        total_count: 100,
        status: 1,
        created_at: '2026-12-01 10:25:01'
    },
    {
        id: 1082,
        total_amount: '2000.000000',
        today_amount: '20.000000',
        release_amount: '460.000000',
        today_axe: '16.800000',
        release_axe: '428.516372',
        release_count: 23,
        total_count: 100,
        status: 1,
        created_at: '2026-11-08 14:16:52'
    },
    {
        id: 1046,
        total_amount: '1000.000000',
        today_amount: '10.000000',
        release_amount: '1000.000000',
        today_axe: '9.200000',
        release_axe: '943.672841',
        release_count: 100,
        total_count: 100,
        status: 0,
        created_at: '2026-08-20 09:32:18'
    }
]

const current = ref(0)
const tabs = computed(() => [
    { name: t('进行中'), value: 1 },
    { name: t('已结束'), value: 0 }
])
const orders = computed(() => mockOrders.filter(order => order.status === tabs.value[current.value].value))
</script>

<style lang="scss" scoped>
.card {
    padding: 30px;
    border-radius: 20px;
    font-variant-numeric: tabular-nums;

    &::before { border-radius: 20px; }
}

.muted,
.order-metrics dt {
    color: #FFFFFFA6;
}

.order-summary,
.order-metrics {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
}

.order-summary {
    gap: 20px;
    overflow-wrap: anywhere;
}

.progress-track {
    width: 200px;
    max-width: 100%;
    height: 12px;
    margin-left: auto;
    border-radius: 6px;
}

.progress-caption {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: 4px 10px;
    text-align: right;
}

.progress-count {
    white-space: nowrap;
}

.order-metrics {
    gap: 30px 28px;
    line-height: 1.35;

    > div {
        display: flex;
        flex-direction: column-reverse;
        justify-content: flex-end;
        gap: 12px;
        overflow-wrap: anywhere;
    }

    dd {
        font-size: 28px;
        font-weight: 600;
    }
}

.order-footer {
    border-top: 1px solid #FFFFFF1F;
}
</style>
