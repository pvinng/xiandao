<script setup>
import { useRoute, useRouter } from 'vue-router'
import { Home, ClipboardList } from '@lucide/vue'
import CartBadge from './CartBadge.vue'

const route = useRoute()
const router = useRouter()

// 底部导航固定三个 tab，均分宽度；团长入口只在首页顶部栏
const tabs = [
  { name: 'home', path: '/', label: '首页' },
  { name: 'cart', path: '/cart', label: '购物车' },
  { name: 'orders', path: '/orders', label: '我的订单' }
]

function isActive(tab) {
  if (tab.name === 'home') return route.path === '/' || route.path.startsWith('/product/')
  if (tab.name === 'orders') return route.path === '/orders' || route.path.startsWith('/orders/')
  return route.path === tab.path
}
</script>

<template>
  <nav class="fixed bottom-0 inset-x-0 z-20 bg-white border-t border-gray-200 safe-bottom">
    <div class="max-w-[480px] mx-auto grid grid-cols-3">
      <button
        v-for="tab in tabs"
        :key="tab.name"
        type="button"
        class="py-2 min-w-0 flex flex-col items-center justify-center gap-0.5 text-[11px] transition-colors"
        :class="isActive(tab) ? 'text-green-600 font-medium' : 'text-gray-500'"
        @click="router.push(tab.path)"
      >
        <Home v-if="tab.name === 'home'" :size="22" />
        <CartBadge v-else-if="tab.name === 'cart'" />
        <ClipboardList v-else :size="22" />
        <span class="truncate max-w-full">{{ tab.label }}</span>
      </button>
    </div>
  </nav>
</template>
