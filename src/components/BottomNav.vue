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
  <nav
    class="fixed bottom-0 inset-x-0 z-30 bg-[#FFFDF8]/92 backdrop-blur-xl border-t border-[#143B2A]/10 shadow-[0_-12px_30px_-24px_rgba(20,59,42,0.5)] safe-bottom"
  >
    <div class="max-w-[480px] mx-auto grid grid-cols-3 px-3 pt-1.5 pb-1.5">
      <button
        v-for="tab in tabs"
        :key="tab.name"
        type="button"
        class="group py-1.5 min-w-0 flex flex-col items-center justify-center gap-0.5 text-[10.5px] tracking-[0.02em]"
        :class="isActive(tab) ? 'text-[#143B2A] font-semibold' : 'text-[#8B978E] font-medium'"
        @click="router.push(tab.path)"
      >
        <span
          class="h-7 px-4 rounded-full flex items-center justify-center transition-colors"
          :class="isActive(tab) ? 'bg-[#E5EFE7] text-[#1F8A5B]' : 'text-current'"
        >
          <Home v-if="tab.name === 'home'" :size="19" />
          <CartBadge v-else-if="tab.name === 'cart'" />
          <ClipboardList v-else :size="19" />
        </span>
        <span class="truncate max-w-full">{{ tab.label }}</span>
      </button>
    </div>
  </nav>
</template>