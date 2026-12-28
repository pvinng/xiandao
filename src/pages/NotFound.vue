<script setup>
import { useRouter } from 'vue-router'
import AppHeader from '../components/AppHeader.vue'
import EmptyState from '../components/EmptyState.vue'

const router = useRouter()
</script>

<template>
  <AppHeader title="页面不存在" />
  <EmptyState text="没有这个页面" hint="可能链接输错了">
    <button
      type="button"
      class="px-4 py-2 rounded-[14px] bg-green-600 text-white text-[13px]"
      @click="router.push('/')"
    >
      回首页
    </button>
  </EmptyState>
</template>
