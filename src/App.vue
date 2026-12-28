<script setup>
import { useRoute } from 'vue-router'
import BottomNav from './components/BottomNav.vue'
import ToastHost from './components/ToastHost.vue'
import { dataStatus } from './data'

const route = useRoute()
</script>

<template>
  <div class="min-h-screen pb-16">
    <div class="max-w-[480px] mx-auto bg-[#f5f6f8] min-h-screen">
      <div
        v-if="dataStatus.degraded"
        class="px-3 py-2 bg-amber-50 border-b border-amber-200 text-[12px] leading-5 text-amber-800"
        role="alert"
      >
        {{ dataStatus.message }}
      </div>
      <RouterView :key="route.fullPath" />
    </div>
    <ToastHost />
    <BottomNav />
  </div>
</template>
