<script setup>
import { ref, computed, onMounted, onUnmounted, nextTick } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Lock, X, ShieldAlert, Clock, MapPin, ArrowRight } from '@lucide/vue'
import EmptyState from '../components/EmptyState.vue'
import ProductCard from '../components/ProductCard.vue'
import { repository } from '../data'
import { useUser } from '../composables/useUser'
import { countdown, formatDateTime, resolveImage } from '../utils/format'

const route = useRoute()
const router = useRouter()
const { isLeader } = useUser()

const loading = ref(true)
const errorMsg = ref('')
const products = ref([])
const batch = ref(null)
const now = ref(Date.now())
let timer = null

// 被守卫拦回首页时，路由带上 needLeader=1，这里给出明确提示
const blocked = computed(() => route.query.needLeader === '1')

const searchQuery = computed(() =>
  typeof route.query.q === 'string' ? route.query.q.trim() : ''
)

const filteredProducts = computed(() => {
  const keyword = searchQuery.value.toLowerCase()
  if (!keyword) return products.value
  return products.value.filter((p) =>
    [p.name, p.origin, p.unit, p.intro].filter(Boolean).join(' ').toLowerCase().includes(keyword)
  )
})

const remain = computed(() => (batch.value ? countdown(batch.value.cutoffAt, now.value) : null))

const subtitle = computed(() => {
  if (!batch.value) return ''
  if (!remain.value || remain.value.expired) return '本期已截单'
  return `距截单 ${remain.value.text}`
})

async function load() {
  loading.value = true
  errorMsg.value = ''
  try {
    const current = await repository.getBatch()
    batch.value = current
    products.value = await repository.listProducts(current ? { batchId: current.id } : {})
  } catch (err) {
    errorMsg.value = err.message || '加载失败，请重试'
  } finally {
    loading.value = false
  }
}

function dismiss() {
  router.replace({ path: '/', query: {} })
}

function clearSearch() {
  router.replace({ path: '/', query: {} })
}

function scrollToProducts() {
  document.querySelector('#products')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

// 已登录直接进团长订单；未登录进团长口令页
function goLeader() {
  router.push(isLeader.value ? '/leader/orders' : '/leader/login')
}

onMounted(async () => {
  load()
  timer = setInterval(() => {
    now.value = Date.now()
  }, 1000)

  if (route.hash === '#products') {
    await nextTick()
    setTimeout(scrollToProducts, 80)
  }
})

onUnmounted(() => {
  if (timer) clearInterval(timer)
})
</script>

<template>
  <!-- 手机端开团头部：深绿大圆角卡片 -->
  <section class="lg:hidden mx-3 mt-3 rounded-[24px] bg-[#173D2B] p-[18px]">
    <div class="flex items-start justify-between gap-3">
      <h1 class="min-w-0 text-[22px] font-bold leading-7 text-white">
        {{ batch ? batch.title : '今日开团' }}
      </h1>
      <button
        type="button"
        class="shrink-0 inline-flex items-center gap-1 rounded-full border border-white/30 px-2.5 py-1 text-[12px] text-white"
        aria-label="团长入口"
        @click="goLeader"
      >
        <Lock :size="13" />
        <span>团长</span>
      </button>
    </div>

    <div class="mt-2.5">
      <span
        class="inline-flex items-center gap-1.5 rounded-full border border-[#E8662A] px-2.5 py-1 text-[12px] font-medium tabular-nums text-[#FFB488]"
        style="background-color: rgba(232, 102, 42, 0.2)"
      >
        <Clock :size="12" class="shrink-0" />
        <span>{{ subtitle || '加载中…' }}</span>
      </span>
    </div>

    <div v-if="batch" class="mt-3 space-y-1 text-[12px] text-[#BFD9C9]">
      <p class="flex items-center gap-1.5">
        <Clock :size="13" class="shrink-0" />
        <span>截单 {{ formatDateTime(batch.cutoffAt) }}</span>
      </p>
      <p class="flex items-center gap-1.5">
        <MapPin :size="13" class="shrink-0" />
        <span>{{ formatDateTime(batch.pickupAt) }} 自提 · {{ batch.pickupPlace }}</span>
      </p>
    </div>
  </section>

  <!-- 电脑端首页：左文右图 hero -->
  <section class="hidden lg:block pt-10 pb-8">
    <div class="grid grid-cols-2 gap-12 items-center">
      <div>
        <span class="inline-flex items-center gap-1.5 rounded-full bg-[#E6F0EA] px-3 py-1 text-[12px] font-medium text-[#1F8A5B]">
          <span class="w-1.5 h-1.5 rounded-full bg-[#1F8A5B]"></span>
          校园团购 · 楼下自提
        </span>
        <h1 class="mt-4 text-[44px] leading-[1.18] font-bold tracking-tight text-[#173D2B]">
          今天吃水果，<br />送到你宿舍
        </h1>
        <p class="mt-4 max-w-[430px] text-[15px] leading-7 text-[#5B665F]">
          当季鲜果整箱直采，校内拼团更划算。当天截单，次日楼下自提，不用出校门。
        </p>
        <div class="mt-7 flex items-center gap-4">
          <button
            type="button"
            class="inline-flex items-center gap-2 h-12 px-7 rounded-full bg-[#173D2B] text-white text-[15px] font-medium hover:bg-[#1F8A5B] transition-colors"
            @click="scrollToProducts"
          >
            <span>立即选购</span>
            <ArrowRight :size="17" />
          </button>
          <span
            v-if="batch"
            class="inline-flex items-center gap-1.5 text-[13px] tabular-nums text-[#1F8A5B]"
          >
            <Clock :size="14" />
            <span>{{ subtitle }}</span>
          </span>
        </div>
        <div v-if="batch" class="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-[12px] text-[#7A837C]">
          <span class="inline-flex items-center gap-1.5">
            <Clock :size="13" class="shrink-0" />
            截单 {{ formatDateTime(batch.cutoffAt) }}
          </span>
          <span class="inline-flex items-center gap-1.5">
            <MapPin :size="13" class="shrink-0" />
            {{ formatDateTime(batch.pickupAt) }} 自提 · {{ batch.pickupPlace }}
          </span>
        </div>
      </div>

      <div class="relative">
        <img
          :src="resolveImage('images/fruits/hero.jpg')"
          alt="鲜到当季红颜草莓"
          class="w-full aspect-[3/2] object-cover rounded-[28px] shadow-[0_16px_44px_rgba(23,61,43,0.14)]"
        />
        <span class="absolute left-5 bottom-5 rounded-full bg-white/90 backdrop-blur px-3 py-1.5 text-[12px] text-[#173D2B] shadow-sm">
          当季鲜果 · 每日新鲜到校
        </span>
      </div>
    </div>
  </section>

  <div
    v-if="blocked"
    class="mx-3 mt-3 lg:mx-0 lg:mt-0 lg:mb-4 px-3 py-2.5 rounded-lg bg-amber-50 border border-amber-200 flex items-start gap-2"
    role="alert"
  >
    <ShieldAlert :size="16" class="text-amber-600 shrink-0 mt-0.5" />
    <p class="flex-1 text-[12px] leading-5 text-amber-800">
      团长数据需要先验证身份，已返回首页。请点右上角「团长」输入口令后进入。
    </p>
    <button
      type="button"
      class="shrink-0 p-0.5 text-amber-600 hover:text-amber-800"
      aria-label="关闭提示"
      @click="dismiss"
    >
      <X :size="14" />
    </button>
  </div>

  <p class="lg:hidden mx-3 mt-2 text-[11px] leading-4 text-gray-400">
    演示数据：商品与价格均为示例，下单时请勿填写真实姓名和手机号。
  </p>

  <div id="products" class="scroll-mt-24">
    <div class="hidden lg:flex lg:items-end lg:justify-between lg:pb-5">
      <div>
        <h2 class="text-[26px] font-bold text-[#173D2B]">
          {{ searchQuery ? `搜索「${searchQuery}」` : '今日鲜果' }}
        </h2>
        <p class="mt-1 text-[13px] text-[#7A837C]">
          {{
            searchQuery
              ? `找到 ${filteredProducts.length} 种相关水果`
              : `本期 ${products.length} 种新鲜水果，整箱更划算`
          }}
        </p>
      </div>
      <button
        v-if="searchQuery"
        type="button"
        class="text-[13px] text-[#1F8A5B] hover:underline"
        @click="clearSearch"
      >
        清除搜索
      </button>
    </div>

    <div v-if="loading" class="py-16 text-center text-[13px] text-gray-400">加载中…</div>

    <div v-else-if="errorMsg" class="px-3 lg:px-0 pt-3">
      <EmptyState text="商品加载失败" :hint="errorMsg">
        <button
          type="button"
          class="px-4 py-2 rounded-[14px] border border-gray-200 bg-white text-[13px] text-gray-600"
          @click="load"
        >
          重试
        </button>
      </EmptyState>
    </div>

    <EmptyState
      v-else-if="!products.length"
      class="lg:bg-white lg:rounded-[22px] lg:py-16"
      text="本期暂无商品"
      hint="团长上架后这里会出现"
    />

    <EmptyState
      v-else-if="!filteredProducts.length"
      class="lg:bg-white lg:rounded-[22px] lg:py-16"
      :text="`没有找到「${searchQuery}」相关水果`"
      hint="换个关键词试试，比如苹果、香蕉、草莓"
    >
      <button
        type="button"
        class="px-4 py-2 rounded-[14px] bg-green-600 text-white text-[13px]"
        @click="clearSearch"
      >
        查看全部水果
      </button>
    </EmptyState>

    <div v-else class="p-3 space-y-2.5 lg:p-0 lg:grid lg:grid-cols-3 lg:gap-5 lg:space-y-0">
      <ProductCard v-for="product in filteredProducts" :key="product.id" :product="product" />
    </div>
  </div>
</template>