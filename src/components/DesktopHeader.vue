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
    <div class="bg-[#123423] text-[#D5E5DA]/80 text-[11.5px]">
      <div class="max-w-[1120px] mx-auto h-8 px-6 flex items-center justify-between gap-4 tracking-[0.04em]">
        <span class="truncate inline-flex items-center gap-2">
          <span class="w-1.5 h-1.5 rounded-full bg-[#E8662A]"></span>
          桂林理工大学 · 桂工校园鲜果团 · 今日鲜果送到宿舍
        </span>
        <span class="shrink-0 text-[#D5E5DA]/60">当季鲜果 · 楼下自提</span>
      </div>
    </div>

    <header class="sticky top-0 z-30 bg-[#F7F3EB]/88 backdrop-blur-xl border-b border-[#143B2A]/10">
      <div class="max-w-[1120px] mx-auto h-[72px] px-6 flex items-center gap-7">
        <RouterLink to="/" class="flex items-center gap-3 shrink-0" aria-label="鲜到首页">
          <span
            class="w-10 h-10 rounded-[14px] flex items-center justify-center shrink-0 shadow-[0_8px_18px_-10px_rgba(20,59,42,0.7)]"
            style="background: linear-gradient(145deg, #249666 0%, #17744C 100%)"
          >
            <svg viewBox="0 0 24 24" class="w-[22px] h-[22px]" fill="none" aria-hidden="true">
              <path
                d="M12 3.8c4.6 2.3 7.2 6 7.2 10.5 0 4.1-2.9 7.2-7.2 8.5-4.3-1.3-7.2-4.4-7.2-8.5 0-4.5 2.6-8.2 7.2-10.5Z"
                fill="#F7F3EB"
              />
              <path d="M12 5.4v14.8" stroke="#1F8A5B" stroke-width="1.7" stroke-linecap="round" />
            </svg>
          </span>
          <span class="flex flex-col leading-none">
            <span class="font-display text-[23px] leading-none text-[#143B2A]">鲜到</span>
            <span class="mt-1.5 text-[9.5px] font-medium tracking-[0.24em] text-[#7B877F]">校园水果团购</span>
          </span>
        </RouterLink>

        <nav class="flex items-center gap-6 text-[14px] shrink-0 ml-1">
          <RouterLink to="/" class="nav-link" :class="{ 'is-active': isActive('home') }">首页</RouterLink>
          <RouterLink :to="{ path: '/', hash: '#products' }" class="nav-link">今日团购</RouterLink>
          <RouterLink to="/orders" class="nav-link" :class="{ 'is-active': isActive('orders') }">我的订单</RouterLink>
          <RouterLink to="/leader/login" class="nav-link" :class="{ 'is-active': isActive('leader') }">团长</RouterLink>
        </nav>

        <form class="flex-1 max-w-[400px] ml-auto" role="search" @submit.prevent="applySearch">
          <div
            class="flex items-center gap-2 h-[42px] pl-4 pr-1.5 rounded-full bg-white/75 border border-[#143B2A]/12 shadow-[inset_0_1px_2px_rgba(20,59,42,0.04)] focus-within:bg-white focus-within:border-[#1F8A5B]/55 focus-within:shadow-[0_0_0_4px_rgba(31,138,91,0.08)]"
          >
            <Search :size="15" class="text-[#8B978E] shrink-0" />
            <input
              v-model="keyword"
              type="search"
              placeholder="搜水果、产地，比如「草莓」"
              class="flex-1 min-w-0 bg-transparent text-[13px] text-[#143B2A] placeholder:text-[#9AA59C] outline-none"
              aria-label="搜索水果"
              @input="applySearch"
            />
            <button
              type="submit"
              class="shrink-0 h-7 px-3.5 rounded-full bg-[#173D2B] text-white text-[11.5px] font-medium hover:bg-[#1F8A5B]"
            >
              搜索
            </button>
          </div>
        </form>

        <RouterLink
          to="/login"
          class="shrink-0 inline-flex items-center gap-2 h-10 px-1 text-[13px] text-[#143B2A] hover:text-[#1F8A5B]"
          :aria-label="isStudent ? `已登录：${student.name}` : '登录'"
        >
          <span
            v-if="isStudent"
            class="w-8 h-8 rounded-full bg-[#E5F0E8] text-[#1F8A5B] text-[12px] font-semibold flex items-center justify-center border border-[#CFE2D5]"
          >
            {{ student.name.slice(0, 1) }}
          </span>
          <User v-else :size="17" class="text-[#5B665F]" />
          <span class="max-w-[68px] truncate">{{ isStudent ? student.name : '登录' }}</span>
        </RouterLink>

        <RouterLink
          to="/cart"
          class="shrink-0 inline-flex items-center gap-1.5 px-4 h-10 rounded-full bg-[#173D2B] text-white text-[13px] font-medium hover:bg-[#1F8A5B] shadow-[0_10px_22px_-14px_rgba(20,59,42,0.9)]"
        >
          <ShoppingCart :size="15" />
          <span>购物车</span>
          <span
            v-if="cartCount > 0"
            class="min-w-[20px] h-5 px-1.5 rounded-full bg-[#E8662A] text-white text-[11px] leading-5 text-center font-semibold tabular-nums"
          >
            {{ cartCount > 99 ? '99+' : cartCount }}
          </span>
        </RouterLink>
      </div>
    </header>
  </div>
</template>