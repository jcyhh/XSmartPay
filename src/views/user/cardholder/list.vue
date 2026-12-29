<template>
    <CusNav :title="$t('持卡人管理')"></CusNav>
    <div class="pl30 pr30 pt30 rel">
        <div v-if="failed" class="main size28 mb20" @click="refresh">{{ $t('加载失败，点击重试') }}</div>
        <div v-else-if="!list" class="gray size28 tc mt30">{{ $t('加载中...') }}</div>
        <CusEmpty v-else-if="list.length === 0" />
        <div v-for="item in list" :key="item.cardholder_id" class="cell card mb20"
            @click="routerPush(`/cardholder/${item.id}`)">
            <div class="flex ac">
                <img src="@/assets/user/1.png" class="img100 avatar">
                <div class="flex1" style="min-width:0;overflow-wrap:anywhere">
                    <div class="size28 bold6 main">{{ item.first_name }} {{ item.last_name }}</div>
                    <div class="size24 opc5 mt20">{{ item.nationality || item.country_code }} {{ item.identity_number }}</div>
                    <div v-if="item.kyc_reason?.trim() && ['INCOMPLETE', 'FAILED'].includes(item.status)" class="size24 mt10">{{ item.kyc_reason }}</div>
                </div>
                <div class="actions flex col">
                    <span class="size24" :class="statusView(item).color">{{ $t(statusView(item).label) }}</span>
                    <button type="button" class="detail-link flex ac gray mt20">
                        <span>{{ $t(requiresEnrollment(item) ? '补充证件' : '查看详情') }}</span>
                        <van-icon name="arrow" aria-hidden="true" />
                    </button>
                </div>
            </div>
        </div>
    </div>

    <div class="safeArea"></div>
    <div class="gap130"></div>
    <div class="bottom">
        <div class="mainBtn size28 bold6 flex jc ac" @click="routerPush('/cardholder/add')">{{ $t('添加持卡人') }}</div>
        <div class="safeArea"></div>
    </div>
</template>

<script setup lang="ts">
import CusNav from '@/components/CusNav/index.vue'
import CusEmpty from '@/components/CusEmpty/index.vue'
import { ref } from 'vue'
import { routerPush } from '@/router'
import { apiCardholder } from '@/api/user'
import { needsRefresh, statusView, requiresEnrollment, type Cardholder } from '@/utils/cardholder'
import { useKycRefresh } from '@/hooks/useKycRefresh'

const list = ref<Cardholder[]>()
const { failed, refresh } = useKycRefresh(async () => {
    list.value = await apiCardholder()
    return list.value.some(needsRefresh)
})
</script>

<style lang="scss" scoped>
.card{
    padding: 24px 24px 20px 24px;
    border-radius: 20px;
    &::before{
        border-radius: 20px;
    }
    .avatar{
        border-radius: 16px;
        margin-right: 20px;
    }
    .actions{
        max-width: 42%;
        margin-left: 12px;
        align-items: flex-end;
        text-align: right;
        overflow-wrap: anywhere;
    }
    .detail-link{
        max-width: 100%;
        gap: 6px;
        padding: 0;
        border: 0;
        background: transparent;
        text-align: right;
        font-size: 22px;
        cursor: pointer;
    }
}
.bottom{
    width: 100vw;
    padding: 20px 30px 30px 30px;
    background-color: #040404;
    position: fixed;
    bottom: 0;
    left: 0;
    z-index: 10;
}
</style>
