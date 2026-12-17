<template>
    <VanPopup v-model:show="show" position="bottom" style="background: transparent;" overlay-class="cusMask"
        teleport="#app" :close-on-click-overlay="!submitting" @closed="reset">
        <div class="popup">
            <div class="content">
                <div class="flex jb ac">
                    <div class="size28 main bold6">{{ $t('NFT 转赠') }}</div>
                    <van-icon v-if="!submitting" size="20" name="cross" color="#8D9094" @click="show = false" />
                </div>

                <div v-if="order" class="flex ac mt40 size28 bold6">
                    <NftThumbnail :src="order.image" class="img80 mr20" />
                    <div class="flex1 br">{{ order.name }}</div>
                </div>

                <form @submit.prevent="submit">
                    <div class="size28 bold5 mt30"><label for="nft-recipient">{{ $t('接收账号') }}</label></div>
                    <div class="inp flex ac mt20 size28">
                        <input id="nft-recipient" v-model="recipient" class="flex1" :disabled="submitting"
                            :placeholder="$t('请输入邮箱或钱包地址')" autocapitalize="none" autocomplete="off" spellcheck="false">
                    </div>
                    <div class="size28 bold5 mt30"><label for="nft-password">{{ $t('支付密码') }}</label></div>
                    <div class="inp flex ac mt20 size28">
                        <input id="nft-password" v-model="password" type="password" class="flex1" :disabled="submitting"
                            :placeholder="$t('请输入支付密码')" autocomplete="off">
                    </div>
                    <button type="submit" class="mainBtn mt50 flex jc ac bold6" :disabled="submitting || coolingDown">
                        {{ submitting ? $t('加载中...') : $t('确认转赠') }}
                        <van-count-down v-if="coolingDown" :time="5000" class="ml10" @finish="coolingDown = false">
                            <template #default="{ total }"><span class="black">{{ Math.ceil(total / 1000) }}s</span></template>
                        </van-count-down>
                    </button>
                </form>
                <div class="safeArea"></div>
            </div>
        </div>
    </VanPopup>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { apiTransferNft } from '@/api/nft'
import { t } from '@/locale'
import { message } from '@/utils/message'
import NftThumbnail from './NftThumbnail.vue'

interface NftOrder {
    id: number
    name: string
    image: string
}

const emit = defineEmits(['success'])
const show = ref(false)
const order = ref<NftOrder>()
const recipient = ref('')
const password = ref('')
const submitting = ref(false)
const coolingDown = ref(false)

const reset = () => {
    order.value = undefined
    recipient.value = ''
    password.value = ''
}

const open = (item: NftOrder) => {
    order.value = item
    show.value = true
}
defineExpose({ open })

const submit = async () => {
    if (!order.value || submitting.value || coolingDown.value) return
    const email = recipient.value.trim()
    if (!email) return message(t('请输入邮箱或钱包地址'))
    if (!password.value) return message(t('请输入支付密码'))
    if (password.value.length < 6) return message(t('支付密码至少为 6 位'))

    submitting.value = true
    coolingDown.value = true
    try {
        await apiTransferNft({ node_order_id: order.value.id, email, pay_password: password.value })
        show.value = false
        message(t('转赠成功'), 'success')
        emit('success')
    } catch (error) {
        // 有业务提示时请求拦截器已展示，未收到结果时提醒用户核对订单。
        if (error instanceof Error && error.message === 'Error') {
            message(t('转赠结果未知，请刷新列表核对。'))
        }
        password.value = ''
    } finally {
        submitting.value = false
    }
}
</script>

<style scoped>
button {
    width: 100%;
    border: none;
}
button:disabled {
    opacity: .6;
}
</style>
