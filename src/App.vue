<script setup>
import { useRoute } from 'vue-router'
import BottomNav from './components/BottomNav.vue'
import DesktopHeader from './components/DesktopHeader.vue'
import ToastHost from './components/ToastHost.vue'
import { dataStatus } from './data'

const route = useRoute()
</script>

<template>
  <div class="min-h-screen pb-[68px] lg:pb-0">
    <DesktopHeader class="hidden lg:block" />

    <div class="max-w-[480px] lg:max-w-[1120px] mx-auto min-h-screen lg:min-h-0">
      <div
        v-if="dataStatus.degraded"
        class="mx-3 lg:mx-0 mt-3 px-4 py-2.5 bg-[#FBF4EB] border border-[#F1DFCF] lg:rounded-2xl text-[12px] leading-5 text-[#76513A]"
        role="alert"
      >
        {{ dataStatus.message }}
      </div>
      <RouterView :key="route.fullPath" />
    </div>

    <ToastHost />
    <BottomNav class="lg:hidden" />
  </div>
</template>