<script setup>
import { ref, computed, onMounted, onUnmounted, nextTick } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Lock, X, ShieldAlert, Clock, MapPin, ArrowRight } from '@lucide/vue'
import EmptyState from '../components/EmptyState.vue'
import ProductCard from '../components/ProductCard.vue'
import { repository } from '../data'
import { useUser } from '../composables/useUser'
import { countdown, formatDateTime, resolveImage } from '../utils/format'

const CATEGORIES = [
  { key: 'all', label: '全部' },
  { key: 'apple-pear', label: '苹果梨' },
  { key: 'tropical', label: '热带水果' },
  { key: 'citrus', label: '柑橘类' },
  { key: 'berry', label: '浆果类' }
]

const CATEGORY_OF = {
  'p-apple': 'apple-pear',
  'p-banana': 'tropical',
  'p-grape': 'berry',
  'p-mango': 'tropical',
  'p-orange': 'citrus',
  'p-strawberry': 'berry'
}

const route = useRoute()
const router = useRouter()
const { isLeader } = useUser()

const loading = ref(true)
const errorMsg = ref('')
const products = ref([])
const batch = ref(null)
const now = ref(Date.now())
const activeCategory = ref('all')
let timer = null

// 被守卫拦回首页时，路由带上 needLeader=1，这里给出明确提示
const blocked = computed(() => route.query.needLeader === '1')

const searchQuery = computed(() =>
  typeof route.query.q === 'string' ? route.query.q.trim() : ''
)

const searchFiltered = computed(() => {
  const keyword = searchQuery.value.toLowerCase()
  if (!keyword) return products.value
  return products.value.filter((p) =>
    [p.name, p.origin, p.unit, p.intro].filter(Boolean).join(' ').toLowerCase().includes(keyword)
  )
})

const filteredProducts = computed(() => {
  if (activeCategory.value === 'all') return searchFiltered.value
  return searchFiltered.value.filter((p) => CATEGORY_OF[p.id] === activeCategory.value)
})

const currentCategoryLabel = computed(
  () => CATEGORIES.find((c) => c.key === activeCategory.value)?.label || '全部'
)

const sectionTitle = computed(() => {
  if (searchQuery.value) return `搜索「${searchQuery.value}」`
  if (activeCategory.value !== 'all') return currentCategoryLabel.value
  return '今日鲜果'
})

const sectionSubtitle = computed(() => {
  if (searchQuery.value || activeCategory.value !== 'all') {
    return `共找到 ${filteredProducts.value.length} 种相关水果`
  }
  return '每种水果均使用实拍图，规格、价格与库存以本期开团为准，校内自提'
})

const remain = computed(() => (batch.value ? countdown(batch.value.cutoffAt, now.value) : null))

const subtitle = computed(() => {
  if (!batch.value) return ''
  if (!remain.value || remain.value.expired) return '本期已截单'
  return `距截单 ${remain.value.text}`
})

const heroStatus = computed(() => {
  if (!batch.value) return { title: '本期开团准备中', sub: '稍等片刻' }
  if (!remain.value || remain.value.expired) {
    return {
      title: '本轮团购已截单',
      sub: `${formatDateTime(batch.value.cutoffAt)} 截单 · 校内自提`
    }
  }
  return {
    title: `本轮团购进行中 · ${subtitle.value}`,
    sub: `${formatDateTime(batch.value.cutoffAt)} 截单 · 校内自提`
  }
})

const noticeText = computed(() => {
  if (!batch.value) return '本期开团信息准备中，稍后刷新查看。'
  return `新团已开：${batch.value.title}。截单后不再接单；${formatDateTime(batch.value.pickupAt)} 在 ${
    batch.value.pickupPlace
  } 自提，请按订单号核对取货。`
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

function clearFilters() {
  activeCategory.value = 'all'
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

  <!-- 电脑端首页：公告条 + 浅绿 hero 卡 -->
  <section class="hidden lg:block pt-5 pb-8">
    <div class="flex items-center gap-3 rounded-2xl border border-[#F3D9C4] bg-[#FDF2E7] px-4 py-3">
      <span class="shrink-0 rounded-lg bg-[#E8662A] px-2.5 py-1 text-[12px] font-medium text-white">
        团购公告
      </span>
      <p class="text-[13px] leading-5 text-[#6B4A30]">{{ noticeText }}</p>
    </div>

    <div class="mt-4 overflow-hidden rounded-[28px] border border-[#DCE8E1] bg-[#E9F2EC]">
      <div class="grid grid-cols-[1.06fr_1fr] gap-8 p-9 items-stretch">
        <div class="py-2 pl-2 flex flex-col justify-center">
          <p class="text-[12px] font-medium tracking-wide text-[#1F8A5B]">
            —— 桂林理工大学校内水果团购
          </p>
          <h1 class="mt-3 text-[46px] leading-[1.16] font-bold tracking-tight text-[#173D2B]">
            今天吃水果，<br /><span class="text-[#1F8A5B]">送到你宿舍</span>
          </h1>
          <p class="mt-4 max-w-[430px] text-[14px] leading-7 text-[#53635A]">
            真实水果、清楚价格、自主下单。不用翻群接龙，规格和价格写清楚，下单后到楼下自提点取货。
          </p>
          <div class="mt-7 flex items-center gap-3">
            <button
              type="button"
              class="inline-flex items-center gap-2 h-11 px-6 rounded-[14px] bg-[#173D2B] text-white text-[14px] font-medium hover:bg-[#1F8A5B] transition-colors"
              @click="scrollToProducts"
            >
              <span>立即选购</span>
              <ArrowRight :size="16" />
            </button>
            <RouterLink
              to="/orders"
              class="inline-flex items-center h-11 px-6 rounded-[14px] border border-white/80 bg-white text-[#173D2B] text-[14px] font-medium hover:border-[#1F8A5B] transition-colors"
            >
              查询我的订单
            </RouterLink>
          </div>
          <div v-if="batch" class="mt-6 flex flex-wrap gap-x-5 gap-y-1.5 text-[12px] text-[#6B7C72]">
            <span class="inline-flex items-center gap-1.5">
              <Clock :size="13" class="shrink-0" />
              截单 {{ formatDateTime(batch.cutoffAt) }}
            </span>
            <span class="inline-flex items-center gap-1.5">
              <MapPin :size="13" class="shrink-0" />
              {{ batch.pickupPlace }}
            </span>
          </div>
        </div>

        <div class="relative min-h-[350px]">
          <img
            :src="resolveImage('images/fruits/hero.jpg')"
            alt="鲜到当季红颜草莓"
            class="absolute inset-0 w-full h-full object-cover rounded-[22px]"
          />
          <div
            class="absolute right-4 bottom-4 rounded-2xl bg-white/95 backdrop-blur px-4 py-3 shadow-[0_6px_20px_rgba(23,61,43,0.14)]"
          >
            <p class="text-[14px] font-semibold text-[#173D2B]">{{ heroStatus.title }}</p>
            <p class="mt-1 text-[11px] text-[#7A837C]">{{ heroStatus.sub }}</p>
          </div>
        </div>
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
    <div class="hidden lg:flex lg:items-end lg:justify-between lg:pb-4">
      <div>
        <h2 class="text-[28px] font-bold text-[#173D2B]">{{ sectionTitle }}</h2>
        <p class="mt-1 text-[13px] text-[#7A837C]">{{ sectionSubtitle }}</p>
      </div>
      <span v-if="!searchQuery" class="text-[13px] text-[#7A837C]">
        {{ products.length }} 种水果可选购
      </span>
    </div>

    <div class="hidden lg:flex items-center flex-wrap gap-2 pb-5">
      <button
        v-for="cat in CATEGORIES"
        :key="cat.key"
        type="button"
        class="h-9 px-4 rounded-full border text-[13px] transition-colors"
        :class="
          activeCategory === cat.key
            ? 'bg-[#1F8A5B] border-[#1F8A5B] text-white font-medium'
            : 'bg-white border-[#E5E0D6] text-[#5B665F] hover:border-[#1F8A5B] hover:text-[#173D2B]'
        "
        @click="activeCategory = cat.key"
      >
        {{ cat.label }}
      </button>
      <button
        v-if="searchQuery || activeCategory !== 'all'"
        type="button"
        class="h-9 px-3 text-[12px] text-[#1F8A5B] hover:underline"
        @click="clearFilters"
      >
        清除筛选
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
      :text="searchQuery ? `没有找到「${searchQuery}」相关水果` : '这个分类暂时没有水果'"
      hint="换个关键词或分类试试，比如苹果、香蕉、草莓"
    >
      <button
        type="button"
        class="px-4 py-2 rounded-[14px] bg-green-600 text-white text-[13px]"
        @click="clearFilters"
      >
        查看全部水果
      </button>
    </EmptyState>

    <div v-else class="p-3 space-y-2.5 lg:p-0 lg:grid lg:grid-cols-3 lg:gap-5 lg:space-y-0">
      <ProductCard v-for="product in filteredProducts" :key="product.id" :product="product" />
    </div>
  </div>

  <footer class="hidden lg:block mt-16 border-t border-[#E7E1D5] pt-8 pb-4 text-center">
    <p class="text-[14px] font-semibold text-[#173D2B]">鲜到 · 校园水果团购</p>
    <p class="mt-2 text-[12px] leading-5 text-[#7A837C]">
      仅面向校内师生，下单后到自提点取货；具体截单与自提时间以本期开团信息为准。
    </p>
    <p v-if="batch" class="mt-1 text-[12px] leading-5 text-[#9AA39C]">
      本期截单 {{ formatDateTime(batch.cutoffAt) }} · 自提点 {{ batch.pickupPlace }}
    </p>
  </footer>
</template>