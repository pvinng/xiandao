<script setup>
import { ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Search, ShoppingCart } from '@lucide/vue'
import { useCart } from '../composables/useCart'

const route = useRoute()
const router = useRouter()

const keyword = ref(typeof route.query.q === 'string' ? route.query.q : '')
const { count: cartCount } = useCart()

function isActive(key) {
  if (key === 'home') return route.path === '/' || route.path.startsWith('/product/')
  if (key === 'orders') return route.path === '/orders' || route.path.startsWith('/orders/')
  if (key === 'leader') return route.path.startsWith('/leader')
  return false
}

function applySearch() {
  const q = keyword.value.trim()
  const query = q ? { q } : {}
  if (route.path !== '/') {
    router.push({ path: '/', query })
  } else {
    router.replace({ path: '/', query })
  }
}

watch(
  () => route.query.q,
  (value) => {
    const next = typeof value === 'string' ? value : ''
    if (next !== keyword.value) keyword.value = next
  }
)
</script>

<template>
  <header class="sticky top-0 z-30 bg-[#FBF9F4]/95 backdrop-blur border-b border-[#EDE7DB]">
    <div class="max-w-[1120px] mx-auto h-16 px-6 flex items-center gap-6">
      <RouterLink to="/" class="flex items-center gap-2 shrink-0" aria-label="鲜到首页">
        <span class="text-[24px] font-semibold tracking-tight text-[#173D2B]">鲜到</span>
        <span class="w-1.5 h-1.5 rounded-full bg-[#E8662A] mt-2"></span>
        <span class="text-[11px] leading-4 text-[#7A837C] pt-1">校园水果团购</span>
      </RouterLink>

      <nav class="flex items-center gap-6 text-[14px] shrink-0">
        <RouterLink
          to="/"
          class="py-1 transition-colors"
          :class="isActive('home') ? 'text-[#1F8A5B] font-medium' : 'text-gray-600 hover:text-[#173D2B]'"
        >
          首页
        </RouterLink>
        <RouterLink
          :to="{ path: '/', hash: '#products' }"
          class="py-1 text-gray-600 hover:text-[#173D2B] transition-colors"
        >
          今日团购
        </RouterLink>
        <RouterLink
          to="/orders"
          class="py-1 transition-colors"
          :class="isActive('orders') ? 'text-[#1F8A5B] font-medium' : 'text-gray-600 hover:text-[#173D2B]'"
        >
          我的订单
        </RouterLink>
        <RouterLink
          to="/leader/login"
          class="py-1 transition-colors"
          :class="isActive('leader') ? 'text-[#1F8A5B] font-medium' : 'text-gray-600 hover:text-[#173D2B]'"
        >
          团长
        </RouterLink>
      </nav>

      <form class="flex-1 max-w-[420px] ml-auto" role="search" @submit.prevent="applySearch">
        <label class="flex items-center gap-2 h-10 px-4 rounded-full bg-white border border-[#E7E1D5] focus-within:border-[#1F8A5B] transition-colors">
          <Search :size="16" class="text-gray-400 shrink-0" />
          <input
            v-model="keyword"
            type="search"
            placeholder="搜水果、产地，比如「香蕉」"
            class="w-full bg-transparent text-[13px] text-gray-800 placeholder:text-gray-400 outline-none"
            aria-label="搜索水果"
            @input="applySearch"
          />
        </label>
      </form>

      <RouterLink
        to="/cart"
        class="shrink-0 inline-flex items-center gap-1.5 px-4 h-10 rounded-full bg-[#173D2B] text-white text-[13px] hover:bg-[#1F8A5B] transition-colors"
      >
        <ShoppingCart :size="16" />
        <span>购物车</span>
        <span
          v-if="cartCount > 0"
          class="min-w-[20px] h-5 px-1.5 rounded-full bg-[#E8662A] text-white text-[11px] leading-5 text-center tabular-nums"
        >
          {{ cartCount > 99 ? '99+' : cartCount }}
        </span>
      </RouterLink>
    </div>
  </header>
</template>