<script setup>
import { useRoute } from 'vue-router'
import BottomNav from './components/BottomNav.vue'
import ToastHost from './components/ToastHost.vue'

const route = useRoute()
</script>

<template>
  <div class="min-h-screen pb-16">
    <div class="max-w-[480px] mx-auto bg-[#f5f6f8] min-h-screen">
      <RouterView :key="route.fullPath" />
    </div>
    <ToastHost />
    <BottomNav />
  </div>
</template>
