<template>
    <CusNav :title="$t('商城质押订单')" :show-bg="false" :show-glass="false" />

    <CusTab v-model="current" :list="tabs" />

    <van-pull-refresh class="page" v-bind="refreshProps">
        <main class="pl30 pr30 pb30">
            <van-list v-model:loading="loading" v-model:error="error" :finished="finished" :immediate-check="false"
                :loading-text="$t('加载中...')" :finished-text="orders.length ? $t('没有更多了') : ''"
                :error-text="$t('加载失败，点击重试')" @load="loadMore">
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
                <CusEmpty v-if="!loading && !error && orders.length === 0" />
            </van-list>
        </main>
    </van-pull-refresh>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import CusEmpty from '@/components/CusEmpty/index.vue'
import CusNav from '@/components/CusNav/index.vue'
import CusProgress from '@/components/CusProgress/index.vue'
import CusTab from '@/components/CusTab/index.vue'
import { assetAIX, assetAXE } from '@/config'
import { usePullRefresh } from '@/hooks/usePullRefresh'
import { t } from '@/locale'
import { getPercent } from '@/utils'
import { apiGet } from '@/utils/request'

interface CrossReleaseOrder {
    id: number
    total_amount: string
    today_amount: string
    release_amount: string
    today_axe: string
    release_axe: string
    release_count: number
    total_count: number
    created_at: string
}

const current = ref(0)
const tabs = computed(() => [
    { name: t('进行中'), value: 1 },
    { name: t('已结束'), value: 0 }
])
const orders = ref<CrossReleaseOrder[]>([])
const loading = ref(false)
const error = ref(false)
const finished = ref(false)
const pageSize = 10
let nextPage = 1
let generation = 0
let pending = false

const loadMore = async () => {
    if (pending || finished.value) return
    const requestGeneration = generation
    pending = true
    loading.value = true
    error.value = false

    try {
        const response = await apiGet('/api/cross_release_orders', {
            page_no: nextPage,
            page_size: pageSize,
            status: tabs.value[current.value].value
        }) as unknown as { cross_release_orders: CrossReleaseOrder[] }
        if (requestGeneration !== generation) return

        const pageOrders = response.cross_release_orders
        orders.value.push(...pageOrders)
        nextPage += 1
        finished.value = pageOrders.length < pageSize
    } catch {
        if (requestGeneration === generation) error.value = true
    } finally {
        if (requestGeneration === generation) {
            pending = false
            loading.value = false
        }
    }
}

const loadOrders = async () => {
    generation += 1
    pending = false
    nextPage = 1
    orders.value = []
    finished.value = false
    await loadMore()
}

const { props: refreshProps } = usePullRefresh(loadOrders)
watch(current, loadOrders, { immediate: true })
</script>

<style lang="scss" scoped>
.page {
    min-height: calc(100vh - 250px);
    min-height: calc(100dvh - 250px);
}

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
