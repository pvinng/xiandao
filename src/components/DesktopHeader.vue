<script setup>
import { ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Search, ShoppingCart, User } from '@lucide/vue'
import { useCart } from '../composables/useCart'
import { useUser } from '../composables/useUser'

const route = useRoute()
const router = useRouter()

const keyword = ref(typeof route.query.q === 'string' ? route.query.q : '')
const { count: cartCount } = useCart()
const { isStudent, student } = useUser()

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
  <div>
    <div class="bg-[#173D2B] text-white/85 text-[12px]">
      <div class="max-w-[1120px] mx-auto h-8 px-6 flex items-center justify-between gap-4">
        <span class="truncate">桂林理工大学 · 桂工校园鲜果团 · 今日鲜果送到宿舍</span>
        <span class="shrink-0 text-[#BFD9C9]">当季鲜果 · 楼下自提</span>
      </div>
    </div>

    <header class="sticky top-0 z-30 bg-[#FBF9F4]/95 backdrop-blur border-b border-[#EDE7DB]">
      <div class="max-w-[1120px] mx-auto h-[68px] px-6 flex items-center gap-6">
        <RouterLink to="/" class="flex items-center gap-2.5 shrink-0" aria-label="鲜到首页">
          <span class="w-9 h-9 rounded-[12px] bg-[#1F8A5B] flex items-center justify-center shrink-0">
            <svg viewBox="0 0 24 24" class="w-5 h-5" fill="none" aria-hidden="true">
              <path
                d="M12 4c4.5 2.2 7 5.8 7 10.2 0 4-2.8 7-7 8.3-4.2-1.3-7-4.3-7-8.3C5 9.8 7.5 6.2 12 4Z"
                fill="#F6F3EC"
              />
              <path d="M12 5v15" stroke="#1F8A5B" stroke-width="1.8" stroke-linecap="round" />
            </svg>
          </span>
          <span class="flex flex-col leading-none">
            <span class="text-[21px] font-bold tracking-tight text-[#173D2B]">鲜到</span>
            <span class="mt-1 text-[10px] tracking-[0.16em] text-[#7A837C]">校园水果团购</span>
          </span>
        </RouterLink>

        <nav class="flex items-center gap-6 text-[14px] shrink-0 ml-1">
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

        <form class="flex-1 max-w-[440px] ml-auto" role="search" @submit.prevent="applySearch">
          <div
            class="flex items-center gap-2 h-10 pl-4 pr-1.5 rounded-full bg-white border border-[#E7E1D5] focus-within:border-[#1F8A5B] transition-colors"
          >
            <Search :size="15" class="text-gray-400 shrink-0" />
            <input
              v-model="keyword"
              type="search"
              placeholder="搜水果、产地，比如「草莓」"
              class="flex-1 min-w-0 bg-transparent text-[13px] text-gray-800 placeholder:text-gray-400 outline-none"
              aria-label="搜索水果"
              @input="applySearch"
            />
            <button
              type="submit"
              class="shrink-0 h-7 px-3 rounded-full bg-[#173D2B] text-white text-[12px] hover:bg-[#1F8A5B] transition-colors"
            >
              搜索
            </button>
          </div>
        </form>

        <RouterLink
          to="/login"
          class="shrink-0 inline-flex items-center gap-1.5 h-10 px-1 text-[13px] text-[#173D2B] hover:text-[#1F8A5B] transition-colors"
          :aria-label="isStudent ? `已登录：${student.name}` : '登录'"
        >
          <span
            v-if="isStudent"
            class="w-8 h-8 rounded-full bg-[#E6F0EA] text-[#1F8A5B] text-[13px] font-semibold flex items-center justify-center"
          >
            {{ student.name.slice(0, 1) }}
          </span>
          <User v-else :size="17" class="text-[#5B665F]" />
          <span class="max-w-[72px] truncate">{{ isStudent ? student.name : '登录' }}</span>
        </RouterLink>

        <RouterLink
          to="/cart"
          class="shrink-0 inline-flex items-center gap-1.5 px-4 h-10 rounded-full border border-[#DCE5DF] bg-white text-[#173D2B] text-[13px] hover:border-[#1F8A5B] transition-colors"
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
  </div>
</template>