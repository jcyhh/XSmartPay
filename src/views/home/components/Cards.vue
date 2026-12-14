<template>
    <div class="card-catalog">
        <div class="card-glow left-glow" aria-hidden="true"></div>
        <div class="card-glow right-glow" aria-hidden="true"></div>
        <div class="card-decoration top-decoration" aria-hidden="true"></div>
        <div class="card-decoration left-decoration" aria-hidden="true"></div>
        <div class="card-decoration bottom-decoration" aria-hidden="true"></div>

        <div
            ref="productList"
            class="product-list"
            role="group"
            :aria-label="$t('开卡')"
            @touchstart.passive="startSwipe"
            @touchend="selectBySwipe"
        >
            <button
                v-for="(item, index) in cardList"
                :key="item.id"
                class="product-row"
                type="button"
                :aria-pressed="currentIndex === index"
                @click="currentIndex = index"
            >
                <span class="product-art">
                    <img :src="item.cardIcon" alt="">
                </span>
                <span class="product-info">
                    <span class="product-name">{{ item.name }}</span>
                    <span class="product-price">
                        <span v-init="item.price"></span> {{ assetUSDT }}
                    </span>
                </span>
            </button>
            <div
                v-if="selection"
                class="product-selection"
                :style="{ transform: `translateY(${selection.top}px)`, height: `${selection.height}px` }"
                aria-hidden="true"
            ></div>
        </div>

        <div class="card-actions">
            <button
                class="card-action upgrade"
                :class="{ 'upgrade-hidden': !canUpgrade }"
                type="button"
                :disabled="!canUpgrade"
                @click="openUpgrade"
            >
                {{ $t('升级') }}
            </button>
            <button class="mainBtn card-action" type="button" :disabled="!currentCard" @click="openCard">
                {{ $t('立即开卡') }}
            </button>
        </div>
    </div>

    <OpenCard @success="loadData()" ref="openCardRef"></OpenCard>

    <OpenUpgrade @success="loadData()" ref="openUpgradeRef"></OpenUpgrade>
</template>

<script setup lang="ts">
import { computedSub } from '@/utils';
import { assetUSDT } from '@/config';
import OpenCard from './OpenCard.vue';
import OpenUpgrade from './OpenUpgrade.vue';
import { computed, onMounted, ref, watch } from 'vue';
import { apiProduct } from '@/api/home';
import { useCardIcon } from '@/hooks/useCardIcon';
import { useUserStore } from '@/store';
import { storeToRefs } from 'pinia';
import silverCard from '@/assets/home/redesign/card-silver.webp';
import diamondCard from '@/assets/home/redesign/card-diamond.webp';
import blackCard from '@/assets/home/redesign/card-black.webp';
import eliteCard from '@/assets/home/redesign/card-elite.webp';

const userStore = useUserStore()
const { userInfo } = storeToRefs(userStore)

const { getCardIcon } = useCardIcon()
const cardArtwork: Record<number, string> = {
    2: silverCard,
    5: diamondCard,
    6: blackCard,
    7: eliteCard
}

const openCardRef = ref()
const openUpgradeRef = ref()
const productList = ref<HTMLElement>()

const cardList = ref<any[]>([])
const currentIndex = ref(0)
const currentCard = computed(() => cardList.value[currentIndex.value] || null)
const selection = ref<{ top: number; height: number } | null>(null)

const syncSelection = () => {
    const list = productList.value
    const row = list?.querySelector<HTMLElement>('.product-row[aria-pressed="true"]')
    if (!list || !row) {
        selection.value = null
        return
    }

    const bounds = row.getBoundingClientRect()
    selection.value = {
        top: bounds.top - list.getBoundingClientRect().top + list.scrollTop,
        height: bounds.height
    }
}

watch(currentIndex, syncSelection, { flush: 'post' })
watch([productList, cardList], ([list], _, onCleanup) => {
    syncSelection()
    if (!list || typeof ResizeObserver === 'undefined') return

    const observer = new ResizeObserver(syncSelection)
    observer.observe(list)
    list.querySelectorAll('.product-row').forEach(row => observer.observe(row))
    onCleanup(() => observer.disconnect())
}, { flush: 'post' })

let swipeStart: Touch | undefined
const startSwipe = (event: TouchEvent) => {
    swipeStart = event.touches.length === 1 ? event.touches[0] : undefined
}
const selectBySwipe = (event: TouchEvent) => {
    const start = swipeStart
    const end = event.changedTouches[0]
    swipeStart = undefined
    if (!start || !end || start.identifier !== end.identifier) return

    const distance = end.clientX - start.clientX
    if (Math.abs(distance) < 30 || Math.abs(distance) <= Math.abs(end.clientY - start.clientY)) return
    event.preventDefault()

    const index = currentIndex.value + (distance < 0 ? 1 : -1)
    if (index < 0 || index >= cardList.value.length) return
    currentIndex.value = index

    const list = productList.value
    const row = list?.children[index]
    if (list && row instanceof HTMLElement) {
        const lastVisibleTop = row.offsetTop + row.offsetHeight - list.clientHeight
        list.scrollTop = Math.max(lastVisibleTop, Math.min(list.scrollTop, row.offsetTop))
    }
}

const openUpgrade = () => {
    openUpgradeRef.value?.open(currentCard.value)
}
const openCard = () => {
    openCardRef.value?.open(currentCard.value)
}
const loadData = async () => {
    const res:any = await apiProduct()
    cardList.value = res.products.map((item: any) => ({
        ...item,
        cardIcon: cardArtwork[Number(item.id)] || getCardIcon(item.id)
    }))
    currentIndex.value = 0
    productList.value?.scrollTo({ top: 0 })
}

const canUpgrade = computed(() => {
    if (userInfo.value?.card_amount == 0) return false
    return computedSub(currentCard.value?.price, userInfo.value?.card_amount) > 0
})

onMounted(()=>{
    userStore.loadCardConfig()
    loadData()
})

defineExpose({
    currentCard
})
</script>

<style lang="scss" scoped>
.card-catalog {
    position: relative;
}

.card-glow,
.card-decoration {
    position: absolute;
    pointer-events: none;
    background-repeat: no-repeat;
}

.left-glow {
    top: -498px;
    left: -684px;
    width: 1324px;
    height: 1324px;
    background-image: url('@/assets/home/redesign/cards-glow-left.svg');
    background-size: contain;
}

.right-glow {
    top: 222px;
    left: 283px;
    width: 885px;
    height: 885px;
    background-image: url('@/assets/home/redesign/cards-glow-right.svg');
    background-size: contain;
}

.card-decoration {
    width: 138px;
    height: 200px;
    background-image: url('@/assets/home/redesign/card-decoration.webp');
    background-position: center;
    background-size: 200px;
    opacity: 0.2;
}

.top-decoration,
.bottom-decoration {
    right: -9px;
    transform: rotate(14.07deg);
}

.top-decoration {
    top: -92px;
}

.left-decoration {
    top: 696px;
    left: 1px;
    transform: rotate(-15.76deg);
}

.bottom-decoration {
    bottom: -103px;
}

.product-list {
    position: relative;
    display: grid;
    gap: 10px;
    max-height: 750px;
    overflow-y: auto;
    touch-action: pan-y;
}

.product-selection {
    --selection-edge: linear-gradient(90deg, #f4b42a00, #f4b42a, #f4b42a00);
    position: absolute;
    inset: 0 0 auto;
    background:
        var(--selection-edge) top / 100% 1px no-repeat,
        var(--selection-edge) bottom / 100% 1px no-repeat,
        #f4b42a33;
    pointer-events: none;
    transition: transform 280ms cubic-bezier(0.22, 0.61, 0.36, 1), height 280ms cubic-bezier(0.22, 0.61, 0.36, 1);
}

@media (prefers-reduced-motion: reduce) {
    .product-selection {
        transition: none;
    }
}

.product-row {
    position: relative;
    z-index: 1;
    display: grid;
    grid-template-columns: 200px minmax(0, 265px);
    align-items: center;
    justify-content: center;
    gap: 30px;
    width: 100%;
    min-height: 180px;
    padding: 30px;
    border: 0;
    background: transparent;
    color: #fff;
    font-family: inherit;
    text-align: left;
    cursor: pointer;

    &[aria-pressed='true'] {
        .product-name {
            color: #fff;
        }

        .product-price {
            color: #f4b42a;
        }
    }

    &:focus-visible {
        outline: 2px solid $main-color;
        outline-offset: -2px;
    }
}

.product-art {
    position: relative;
    isolation: isolate;
    width: 200px;
    height: 120px;
    border-radius: 10px;

    &::before {
        content: '';
        position: absolute;
        inset: 0;
        z-index: -1;
        border-radius: inherit;
        background-color: #ffffff33;
        transform: translate(-4px, 4px);
    }

    img {
        width: 100%;
        height: 100%;
        border-radius: inherit;
        object-fit: cover;
    }
}

.product-info {
    display: grid;
    gap: 10px;
    overflow-wrap: anywhere;
}

.product-name {
    color: #ffffff80;
    font-size: 32px;
    line-height: 1.3;
}

.product-price {
    font-size: 40px;
    font-weight: 600;
    line-height: 1.25;
    font-variant-numeric: tabular-nums;
}

.card-actions {
    position: relative;
    display: grid;
    gap: 40px;
    margin: 20px 90px 0;
}

.card-action {
    width: 100%;
    min-height: 80px;
    height: auto;
    padding: 10px 30px;
    border: 0;
    border-radius: 999px;
    color: #000;
    box-shadow: 0 0 0 10px #efb15238;
    font-family: inherit;
    font-size: 32px;
    font-weight: 600;
    cursor: pointer;

    &:disabled {
        opacity: 0.5;
        cursor: default;
    }
}

.upgrade {
    background: linear-gradient(#fff, #b0b1b1);
    box-shadow: 0 0 0 10px #b0b1b140;
}

.upgrade-hidden {
    visibility: hidden;
}
</style>
