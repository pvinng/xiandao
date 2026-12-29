<script setup>
import { useRoute } from 'vue-router'
import BottomNav from './components/BottomNav.vue'
import DesktopHeader from './components/DesktopHeader.vue'
import ToastHost from './components/ToastHost.vue'
import { dataStatus } from './data'

const route = useRoute()
</script>

<template>
  <div class="min-h-screen pb-16 lg:pb-0">
    <DesktopHeader class="hidden lg:block" />

    <div class="max-w-[480px] lg:max-w-[1120px] mx-auto bg-[#F6F3EC] min-h-screen lg:min-h-0">
      <div
        v-if="dataStatus.degraded"
        class="px-3 lg:px-0 lg:mt-3 py-2 bg-amber-50 border-b lg:border lg:rounded-xl border-amber-200 text-[12px] leading-5 text-amber-800"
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