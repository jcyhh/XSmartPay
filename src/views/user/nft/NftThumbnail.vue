<template>
    <div class="thumbnail flex0 flex ac jc" aria-hidden="true">
        <img v-if="src && src !== failedSrc" :src="src" alt="" class="netimg" @error="failedSrc = src">
        <span v-else class="main size24 bold6">NFT</span>
    </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'

defineProps<{ src?: string }>()
const failedSrc = ref<string>()
</script>

<style scoped>
.thumbnail {
    overflow: hidden;
    border-radius: 16px;
    background: linear-gradient(135deg, #FFE5A529, #FFE5A508);
}
.thumbnail img {
    width: 100%;
    height: 100%;
}
</style>
