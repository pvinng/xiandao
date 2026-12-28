<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Lock, X, ShieldAlert, Clock, MapPin } from '@lucide/vue'
import EmptyState from '../components/EmptyState.vue'
import ProductCard from '../components/ProductCard.vue'
import { repository } from '../data'
import { useUser } from '../composables/useUser'
import { countdown, formatDateTime } from '../utils/format'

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

// 已登录直接进团长订单；未登录进团长口令页
function goLeader() {
  router.push(isLeader.value ? '/leader/orders' : '/leader/login')
}

onMounted(() => {
  load()
  timer = setInterval(() => {
    now.value = Date.now()
  }, 1000)
})

onUnmounted(() => {
  if (timer) clearInterval(timer)
})
</script>

<template>
  <!-- 开团头部：深绿大圆角卡片（标题 + 倒计时胶囊 + 截单/自提信息 + 团长入口） -->
  <section class="mx-3 mt-3 rounded-[24px] bg-[#173D2B] p-[18px]">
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

  <div
    v-if="blocked"
    class="mx-3 mt-3 px-3 py-2.5 rounded-lg bg-amber-50 border border-amber-200 flex items-start gap-2"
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

  <p class="mx-3 mt-2 text-[11px] leading-4 text-gray-400">
    演示数据：商品与价格均为示例，下单时请勿填写真实姓名和手机号。
  </p>

  <div v-if="loading" class="py-16 text-center text-[13px] text-gray-400">加载中…</div>

  <div v-else-if="errorMsg" class="px-3 pt-3">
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

  <EmptyState v-else-if="!products.length" text="本期暂无商品" hint="团长上架后这里会出现" />

  <div v-else class="p-3 space-y-2.5">
    <ProductCard v-for="product in products" :key="product.id" :product="product" />
  </div>
</template>
