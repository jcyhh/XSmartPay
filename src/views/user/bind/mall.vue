<template>
    <CusNav :title="$t('商城账户')" />

    <main class="pl30 pr30 pt30 rel">
        <van-loading v-if="loading" class="tc" color="#FFE5A5">{{ $t('加载中...') }}</van-loading>

        <button v-else-if="loadFailed" type="button" class="mainBtn bold5" @click="loadProfile">
            {{ $t('重新加载') }}
        </button>

        <template v-else-if="userInfo?.mall_mobile">
            <div class="cell flex jb ac size28">
                <span class="opc6">{{ $t('已绑定') }}</span>
                <span>{{ userInfo.mall_mobile }}</span>
            </div>
            <p class="size24 opc6 mt20">{{ $t('绑定后不可更换') }}</p>
        </template>

        <template v-else-if="!userInfo?.address">
            <p class="size28">{{ $t('请先绑定钱包地址') }}</p>
            <button type="button" class="mainBtn mt60 bold5" @click="routerPush('/bindAddress')">
                {{ $t('绑定钱包') }}
            </button>
        </template>

        <form v-else @submit.prevent="submit">
            <div class="cell flex ac">
                <input v-model.trim="mobile" type="tel" inputmode="numeric" autocomplete="tel-national"
                    maxlength="11" class="flex1 size28" :placeholder="$t('请输入手机号')"
                    :aria-label="$t('请输入手机号')" :disabled="submitting">
            </div>
            <p class="size24 opc6 mt20">{{ $t('绑定后不可更换') }}</p>
            <button type="submit" class="mainBtn mt60 bold5" :disabled="submitting">
                {{ submitting ? $t('处理中...') : $t('确认') }}
            </button>
        </form>
    </main>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { storeToRefs } from 'pinia'
import CusNav from '@/components/CusNav/index.vue'
import { apiBindMall } from '@/api/user'
import { t } from '@/locale'
import { router, routerGo, routerPush } from '@/router'
import { useUserStore } from '@/store'
import { message } from '@/utils/message'

const userStore = useUserStore()
const { userInfo } = storeToRefs(userStore)
const mobile = ref('')
const loading = ref(true)
const loadFailed = ref(false)
const submitting = ref(false)

const loadProfile = async () => {
    loading.value = true
    loadFailed.value = false
    try {
        await userStore.loadUserInfo()
    } catch {
        loadFailed.value = true
    } finally {
        loading.value = false
    }
}

const submit = async () => {
    if (submitting.value || !userInfo.value?.address || userInfo.value?.mall_mobile) return
    if (!/^1[0-9]{10}$/.test(mobile.value)) return message(t('请输入以 1 开头的 11 位手机号'))

    submitting.value = true
    const route = router.currentRoute.value
    try {
        await apiBindMall({ mobile: mobile.value })
    } catch {
        submitting.value = false
        return
    }

    if (router.currentRoute.value !== route) return
    message(t('绑定成功'), 'success')
    routerGo(-1, '/setting')
}

onMounted(loadProfile)
</script>

<style lang="scss" scoped>
.cell {
    min-height: 88px;
    padding: 0 30px;
    border: 1px solid #FFFFFF1A;
    border-radius: 14px;
    background: #FFE5A51F;
}

.mainBtn {
    width: 100%;
    border: 0;

    &:disabled { opacity: 0.6; }
}
</style>
