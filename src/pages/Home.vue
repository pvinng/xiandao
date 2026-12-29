<script setup>
import { ref, computed, onMounted, onUnmounted, nextTick } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  Lock,
  X,
  ShieldAlert,
  Clock,
  MapPin,
  ArrowRight,
  Copy,
  Check,
  Users,
  Plus,
  User
} from '@lucide/vue'
import EmptyState from '../components/EmptyState.vue'
import ProductCard from '../components/ProductCard.vue'
import { repository } from '../data'

const cloudMode = repository.source === 'cloud'
import { useUser } from '../composables/useUser'
import { useToast } from '../composables/useToast'
import { countdown, formatDateTime, resolveImage } from '../utils/format'

const CATEGORIES = [
  { key: 'all', label: '全部' },
  { key: 'apple-pear', label: '苹果梨' },
  { key: 'tropical', label: '热带水果' },
  { key: 'citrus', label: '柑橘类' },
  { key: 'berry', label: '浆果类' },
  { key: 'melon', label: '瓜果类' }
]

const CATEGORY_OF = {
  'p-apple': 'apple-pear',
  'p-banana': 'tropical',
  'p-grape': 'berry',
  'p-mango': 'tropical',
  'p-orange': 'citrus',
  'p-strawberry': 'berry',
  'p-kiwi': 'berry',
  'p-pitaya': 'tropical',
  'p-pomelo': 'citrus',
  'p-watermelon': 'melon'
}

const route = useRoute()
const router = useRouter()
const { isLeader, isStudent, student } = useUser()
const { show } = useToast()

const loading = ref(true)
const errorMsg = ref('')
const products = ref([])
const batch = ref(null)
const groups = ref([])
const now = ref(Date.now())
const activeCategory = ref('all')
let timer = null

const copied = ref(false)
const showJoin = ref(false)
const joinCode = ref('')
const joinError = ref('')
const joinLoading = ref(false)
const showCreate = ref(false)
const createName = ref('')
const createTitle = ref('')
const createError = ref('')
const createLoading = ref(false)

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

const shareUrl = computed(() => {
  if (!batch.value?.code) return ''
  return `${window.location.origin}${window.location.pathname}${router.resolve({
    path: '/',
    query: { group: batch.value.code }
  }).href}`
})

async function load() {
  loading.value = true
  errorMsg.value = ''
  try {
    const [current, allGroups, list] = await Promise.all([
      repository.getBatch(),
      repository.listGroups(),
      repository.listProducts({})
    ])
    batch.value = current
    groups.value = allGroups
    // 商品池为全店共用：发起新拼团后也能看到全部上架水果
    products.value = list
  } catch (err) {
    errorMsg.value = err.message || '加载失败，请重试'
  } finally {
    loading.value = false
  }
}

async function copyText(text, okMessage = '已复制') {
  if (!text) return
  try {
    await navigator.clipboard.writeText(text)
  } catch {
    const input = document.createElement('textarea')
    input.value = text
    input.style.position = 'fixed'
    input.style.opacity = '0'
    document.body.appendChild(input)
    input.select()
    try {
      document.execCommand('copy')
    } finally {
      document.body.removeChild(input)
    }
  }
  copied.value = true
  show(okMessage, 'success', 1400)
  setTimeout(() => {
    copied.value = false
  }, 1600)
}

async function selectGroup(group) {
  if (!group || group.id === batch.value?.id) return
  await repository.joinGroupByCode(group.code)
  await load()
  show(`已切换到「${group.title}」`, 'success', 1400)
}

function openJoin() {
  joinCode.value = ''
  joinError.value = ''
  showJoin.value = true
}

function openCreate() {
  createError.value = ''
  if (!createName.value && student.value?.name) createName.value = student.value.name
  showCreate.value = true
}

async function submitJoin() {
  joinError.value = ''
  const code = joinCode.value.trim()
  if (!code) {
    joinError.value = '请输入拼团口令'
    return
  }
  joinLoading.value = true
  try {
    const found = await repository.joinGroupByCode(code)
    if (!found) {
      joinError.value = '没有找到这个口令对应的拼团，请核对后重试'
      return
    }
    showJoin.value = false
    joinCode.value = ''
    await load()
    show(`已加入「${found.title}」`, 'success', 1800)
  } catch (err) {
    joinError.value = err.message || '加入失败，请重试'
  } finally {
    joinLoading.value = false
  }
}

async function submitCreate() {
  createError.value = ''
  if (cloudMode) {
    createError.value = '当前已连接云端，统一使用团长开的团；发起新拼团暂未开放。'
    return
  }
  if (!createName.value.trim()) {
    createError.value = '请填写发起人称呼'
    return
  }
  createLoading.value = true
  try {
    const group = await repository.createGroup({
      ownerName: createName.value,
      title: createTitle.value
    })
    showCreate.value = false
    createTitle.value = ''
    await load()
    show(`新拼团已发起，口令 ${group.code}`, 'success', 2200)
  } catch (err) {
    createError.value = err.message || '发起失败，请重试'
  } finally {
    createLoading.value = false
  }
}

async function init() {
  const groupCode = typeof route.query.group === 'string' ? route.query.group.trim() : ''
  if (groupCode) {
    const joined = await repository.joinGroupByCode(groupCode)
    if (joined) show(`已通过口令加入「${joined.title}」`, 'success', 2200)
    else show('拼团口令无效，已展示当前拼团', 'error', 2000)
    const query = { ...route.query }
    delete query.group
    router.replace({ path: '/', query })
  }
  await load()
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
  init()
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
  <div class="page-rise">
    <!-- 手机端开团头部 -->
    <section class="lg:hidden relative overflow-hidden mx-3 mt-3 rounded-[28px] hero-surface p-5 text-white shadow-[0_24px_50px_-28px_rgba(20,59,42,0.75)]">
      <div class="absolute inset-0 hero-grain" aria-hidden="true"></div>
      <div class="relative z-10">
        <div class="flex items-start justify-between gap-3">
          <div class="min-w-0">
            <div class="flex items-center gap-2">
              <span class="w-6 h-6 rounded-[8px] bg-[#F7F3EA] flex items-center justify-center shrink-0">
                <svg viewBox="0 0 24 24" class="w-3.5 h-3.5" fill="none" aria-hidden="true">
                  <path d="M12 3.8c4.6 2.3 7.2 6 7.2 10.5 0 4.1-2.9 7.2-7.2 8.5-4.3-1.3-7.2-4.4-7.2-8.5 0-4.5 2.6-8.2 7.2-10.5Z" fill="#1F8A5B" />
                  <path d="M12 5.4v14.8" stroke="#F7F3EA" stroke-width="1.7" stroke-linecap="round" />
                </svg>
              </span>
              <span class="font-display text-[16px] leading-none text-white">鲜到</span>
              <span class="text-[8.5px] font-medium tracking-[0.18em] text-[#AFC9B9]">XIANGDAO</span>
              <span class="w-1 h-1 rounded-full bg-[#E8662A]"></span>
              <span class="text-[9.5px] tracking-[0.1em] text-[#BFD8C8]">今日开团</span>
            </div>
            <h1 class="mt-2.5 font-display text-[24px] leading-[1.35] text-white">
              {{ batch ? batch.title : '今日开团' }}
            </h1>
          </div>
          <button
            type="button"
            class="shrink-0 inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/[0.07] backdrop-blur px-3 h-8 text-[11.5px] text-white/90"
            aria-label="团长入口"
            @click="goLeader"
          >
            <Lock :size="12" />
            <span>团长</span>
          </button>
        </div>

        <div class="mt-3">
          <span
            class="inline-flex items-center gap-1.5 rounded-full border border-[#E8662A]/45 bg-[#E8662A]/18 px-3 py-1.5 text-[11.5px] font-medium tabular-nums text-[#FFC7A0]"
          >
            <Clock :size="12" class="shrink-0" />
            <span>{{ subtitle || '加载中…' }}</span>
          </span>
        </div>

        <div v-if="batch" class="mt-3.5 space-y-1.5 text-[11.5px] leading-5 text-[#C9DDD0]">
          <p class="flex items-center gap-1.5">
            <Clock :size="12.5" class="shrink-0 text-[#9FBDAA]" />
            <span>截单 {{ formatDateTime(batch.cutoffAt) }}</span>
          </p>
          <p class="flex items-center gap-1.5">
            <MapPin :size="12.5" class="shrink-0 text-[#9FBDAA]" />
            <span>{{ formatDateTime(batch.pickupAt) }} 自提 · {{ batch.pickupPlace }}</span>
          </p>
        </div>

        <div v-if="batch" class="mt-4 rounded-[20px] border border-white/12 bg-white/[0.07] p-3.5 backdrop-blur-sm">
          <div class="flex items-center justify-between gap-2">
            <div class="min-w-0">
              <p class="text-[10px] tracking-[0.08em] text-[#AFC9B9]">当前拼团口令</p>
              <p class="mt-0.5 font-mono text-[23px] font-bold leading-none tracking-[0.16em] text-white">{{ batch.code }}</p>
            </div>
            <button
              type="button"
              class="shrink-0 h-9 px-3.5 rounded-full bg-[#F7F3EA] text-[#143B2A] text-[11.5px] font-semibold inline-flex items-center gap-1.5 shadow-[0_8px_18px_-12px_rgba(0,0,0,0.5)]"
              @click="copyText(batch.code, '拼团口令已复制')"
            >
              <Check v-if="copied" :size="12.5" />
              <Copy v-else :size="12.5" />
              <span>{{ copied ? '已复制' : '复制口令' }}</span>
            </button>
          </div>
          <div class="mt-3 grid grid-cols-2 gap-2">
            <button
              type="button"
              class="h-10 rounded-full border border-white/22 bg-white/[0.04] text-white/92 text-[12px] font-medium inline-flex items-center justify-center gap-1.5"
              @click="openJoin"
            >
              <Users :size="13" />
              <span>输入口令加入</span>
            </button>
            <button
              type="button"
              class="h-10 rounded-full bg-[#E8662A] text-white text-[12px] font-semibold inline-flex items-center justify-center gap-1.5 shadow-[0_12px_24px_-14px_rgba(232,102,42,0.9)]"
              @click="openCreate"
            >
              <Plus :size="13" />
              <span>发起拼团</span>
            </button>
          </div>
        </div>

        <RouterLink
          v-if="!isStudent"
          to="/login"
          class="mt-4 flex items-center justify-center gap-1.5 text-[11.5px] text-[#BFD8C8]"
        >
          <User :size="12.5" />
          <span>学生登录，下单可查订单进度</span>
        </RouterLink>
        <RouterLink v-else to="/orders" class="mt-4 flex items-center justify-center gap-1.5 text-[11.5px] text-[#BFD8C8]">
          <User :size="12.5" />
          <span>{{ student.name }}，查看我的订单</span>
        </RouterLink>
      </div>
    </section>

    <!-- 电脑端首页 -->
    <section class="hidden lg:block pt-6 pb-10">
      <div
        class="flex items-center gap-3 rounded-2xl border border-[#F1DFCF] bg-[#FBF4EB]/90 px-4 py-3"
      >
        <span class="shrink-0 rounded-full bg-[#E8662A] px-3 py-1 text-[11px] font-semibold tracking-[0.06em] text-white">
          团购公告
        </span>
        <p class="text-[12.5px] leading-5 text-[#76513A]">{{ noticeText }}</p>
      </div>

      <div
        class="relative mt-5 overflow-hidden rounded-[34px] hero-surface shadow-[0_30px_70px_-38px_rgba(20,59,42,0.75)]"
      >
        <div class="absolute inset-0 hero-grain" aria-hidden="true"></div>
        <div class="relative z-10 grid grid-cols-[1.04fr_0.96fr] gap-4 p-3">
          <div class="py-10 pl-10 pr-4 flex flex-col justify-center">
            <p class="eyebrow eyebrow-light">桂林理工大学 · 校园水果团购</p>
            <h1 class="mt-5 font-display text-[53px] leading-[1.16] tracking-[-0.02em] text-white">
              今天吃水果，<br /><span class="text-[#F3C6A5]">送到你宿舍</span>
            </h1>
            <p class="mt-5 max-w-[430px] text-[14px] leading-7 text-[#C9DDD0]">
              真实水果、清楚价格、自主下单。不用翻群接龙，规格和价格写清楚，下单后到楼下自提点取货。
            </p>

            <div v-if="batch" class="mt-7 flex flex-wrap items-center gap-2.5">
              <div
                class="inline-flex items-center gap-2.5 h-12 rounded-full border border-white/14 bg-white/[0.08] backdrop-blur pl-4 pr-1.5"
              >
                <Users :size="15" class="text-[#BFD8C8] shrink-0" />
                <span class="text-[10.5px] text-[#AFC9B9]">口令</span>
                <span class="font-mono text-[18px] font-bold leading-none tracking-[0.14em] text-white">{{ batch.code }}</span>
                <button
                  type="button"
                  class="ml-1 h-9 px-3.5 rounded-full bg-[#F7F3EA] text-[#143B2A] text-[11.5px] font-semibold inline-flex items-center gap-1.5 hover:bg-white"
                  @click="copyText(batch.code, '拼团口令已复制')"
                >
                  <Check v-if="copied" :size="12.5" />
                  <Copy v-else :size="12.5" />
                  <span>{{ copied ? '已复制' : '复制' }}</span>
                </button>
              </div>
              <button
                type="button"
                class="h-12 px-5 rounded-full border border-white/22 bg-white/[0.06] text-white/92 text-[13px] font-medium hover:bg-white/10 inline-flex items-center gap-1.5"
                @click="openJoin"
              >
                <Users :size="14" class="text-[#BFD8C8]" />
                <span>口令加入</span>
              </button>
              <button
                type="button"
                class="h-12 px-5 rounded-full bg-[#E8662A] text-white text-[13px] font-semibold hover:bg-[#D65B22] inline-flex items-center gap-1.5 shadow-[0_14px_28px_-16px_rgba(232,102,42,0.95)]"
                @click="openCreate"
              >
                <Plus :size="14" />
                <span>发起拼团</span>
              </button>
            </div>

            <div class="mt-7 flex items-center gap-3">
              <button
                type="button"
                class="inline-flex items-center gap-2 h-12 px-7 rounded-full bg-[#F7F3EA] text-[#143B2A] text-[14px] font-semibold hover:bg-white shadow-[0_16px_30px_-20px_rgba(0,0,0,0.55)]"
                @click="scrollToProducts"
              >
                <span>立即选购</span>
                <ArrowRight :size="15" />
              </button>
              <RouterLink
                to="/orders"
                class="inline-flex items-center h-12 px-6 rounded-full border border-white/25 text-white/90 text-[13.5px] font-medium hover:bg-white/10"
              >
                查询我的订单
              </RouterLink>
            </div>
            <div v-if="batch" class="mt-7 flex flex-wrap gap-x-5 gap-y-1.5 text-[11.5px] text-[#AFC9B9]">
              <span class="inline-flex items-center gap-1.5">
                <Clock :size="12.5" class="shrink-0" />
                截单 {{ formatDateTime(batch.cutoffAt) }}
              </span>
              <span class="inline-flex items-center gap-1.5">
                <MapPin :size="12.5" class="shrink-0" />
                {{ batch.pickupPlace }}
              </span>
            </div>
          </div>

          <div class="relative p-3 pl-1">
            <div class="relative h-full min-h-[440px] overflow-hidden rounded-[26px] bg-[#0E2C1E]">
              <img
                :src="resolveImage('images/fruits/hero.jpg')"
                alt="鲜到当季红颜草莓"
                class="absolute inset-0 w-full h-full object-cover"
              />
              <div class="absolute inset-0 bg-gradient-to-t from-[#0A2518]/45 via-transparent to-black/10"></div>
              <span
                class="absolute left-4 top-4 rounded-full border border-white/25 bg-black/20 backdrop-blur-md px-3 py-1.5 text-[10.5px] font-medium tracking-[0.08em] text-white"
              >
                当季实拍 · 丹东草莓
              </span>
              <div class="absolute right-4 bottom-4 left-4 flex items-end justify-between gap-3">
                <div class="glass-card rounded-[19px] px-4 py-3">
                  <p class="flex items-center gap-2 text-[13px] font-semibold text-[#143B2A]">
                    <span class="w-1.5 h-1.5 rounded-full bg-[#1F8A5B]"></span>
                    {{ heroStatus.title }}
                  </p>
                  <p class="mt-1.5 text-[11px] text-[#6F7D74]">{{ heroStatus.sub }}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <div
      v-if="groups.length > 1"
      class="mx-3 mt-4 lg:mx-0 lg:mt-0 lg:mb-6 flex flex-wrap items-center gap-2 text-[12px]"
    >
      <span class="text-[#7B877F]">切换拼团</span>
      <button
        v-for="group in groups"
        :key="group.id"
        type="button"
        class="h-8 px-3.5 rounded-full border transition-colors max-w-full truncate text-[12px]"
        :class="
          batch && group.id === batch.id
            ? 'bg-[#173D2B] border-[#173D2B] text-white'
            : 'bg-[#FFFDF8] border-[#143B2A]/12 text-[#5C6A61] hover:border-[#1F8A5B]/55'
        "
        @click="selectGroup(group)"
      >
        {{ group.code }} · {{ group.title }}
      </button>
    </div>

    <div
      v-if="blocked"
      class="mx-3 mt-3 lg:mx-0 lg:mt-0 lg:mb-6 px-4 py-3 rounded-2xl bg-[#FBF4EB] border border-[#F1DFCF] flex items-start gap-2.5"
      role="alert"
    >
      <ShieldAlert :size="16" class="text-[#C86630] shrink-0 mt-0.5" />
      <p class="flex-1 text-[12px] leading-5 text-[#76513A]">
        团长数据需要先验证身份，已返回首页。请点右上角「团长」输入口令后进入。
      </p>
      <button
        type="button"
        class="shrink-0 p-0.5 text-[#A47A5F] hover:text-[#5F3D29]"
        aria-label="关闭提示"
        @click="dismiss"
      >
        <X :size="14" />
      </button>
    </div>

    <p v-if="!cloudMode" class="lg:hidden mx-4 mt-3 text-[10.5px] leading-4 text-[#99A39C]">
      演示数据：商品与价格均为示例，下单时请勿填写真实姓名和手机号。
    </p>

    <div id="products" class="scroll-mt-24">
      <!-- 手机端分区标题 -->
      <div class="lg:hidden px-4 pt-7 pb-3">
        <p class="eyebrow !text-[9.5px]">FRESH TODAY</p>
        <h2 class="mt-2 font-display text-[26px] leading-tight text-[#143B2A]">{{ sectionTitle }}</h2>
        <p class="mt-1.5 text-[11.5px] leading-5 text-[#7B877F]">{{ sectionSubtitle }}</p>
      </div>

      <!-- 电脑端分区标题 -->
      <div class="hidden lg:flex lg:items-end lg:justify-between lg:pb-5">
        <div>
          <p class="eyebrow">FRESH TODAY · 当季精选</p>
          <h2 class="mt-3 font-display text-[38px] leading-tight text-[#143B2A]">{{ sectionTitle }}</h2>
          <p class="mt-2 text-[13px] text-[#7B877F]">{{ sectionSubtitle }}</p>
        </div>
        <span
          v-if="!searchQuery"
          class="inline-flex items-center gap-2 h-9 px-4 rounded-full border border-[#143B2A]/10 bg-[#FFFDF8]/65 text-[12px] text-[#5C6A61]"
        >
          <span class="w-1.5 h-1.5 rounded-full bg-[#1F8A5B]"></span>
          {{ products.length }} 种水果可选购
        </span>
      </div>

      <!-- 手机端分类 -->
      <div class="lg:hidden flex items-center gap-2 overflow-x-auto no-scrollbar px-4 pb-4">
        <button
          v-for="cat in CATEGORIES"
          :key="cat.key"
          type="button"
          class="chip shrink-0"
          :class="{ 'is-active': activeCategory === cat.key }"
          @click="activeCategory = cat.key"
        >
          {{ cat.label }}
        </button>
        <button
          v-if="searchQuery || activeCategory !== 'all'"
          type="button"
          class="shrink-0 text-[12px] font-medium text-[#1F8A5B] px-2"
          @click="clearFilters"
        >
          清除筛选
        </button>
      </div>

      <!-- 电脑端分类 -->
      <div class="hidden lg:flex items-center flex-wrap gap-2 pb-6">
        <button
          v-for="cat in CATEGORIES"
          :key="cat.key"
          type="button"
          class="chip"
          :class="{ 'is-active': activeCategory === cat.key }"
          @click="activeCategory = cat.key"
        >
          {{ cat.label }}
        </button>
        <button
          v-if="searchQuery || activeCategory !== 'all'"
          type="button"
          class="h-9 px-3 text-[12px] font-medium text-[#1F8A5B] hover:underline"
          @click="clearFilters"
        >
          清除筛选
        </button>
      </div>

      <div v-if="loading" class="py-20 flex flex-col items-center gap-3 text-[12px] text-[#8B978E]">
        <span class="w-7 h-7 rounded-full border-2 border-[#DDE7DF] border-t-[#1F8A5B] animate-spin"></span>
        加载中…
      </div>

      <div v-else-if="errorMsg" class="px-3 lg:px-0 pt-3">
        <EmptyState class="lg:bg-[#FFFDF8] lg:border lg:border-[#143B2A]/10 lg:rounded-[28px]" text="商品加载失败" :hint="errorMsg">
          <button type="button" class="btn-outline h-10 !min-h-[40px] !px-5 text-[13px]" @click="load">
            重试
          </button>
        </EmptyState>
      </div>

      <EmptyState
        v-else-if="!products.length"
        class="lg:bg-[#FFFDF8] lg:border lg:border-[#143B2A]/10 lg:rounded-[28px] lg:py-20"
        text="本期暂无商品"
        hint="团长上架后这里会出现"
      />

      <EmptyState
        v-else-if="!filteredProducts.length"
        class="lg:bg-[#FFFDF8] lg:border lg:border-[#143B2A]/10 lg:rounded-[28px] lg:py-20"
        :text="searchQuery ? `没有找到「${searchQuery}」相关水果` : '这个分类暂时没有水果'"
        hint="换个关键词或分类试试，比如苹果、香蕉、草莓"
      >
        <button type="button" class="btn-primary h-10 !min-h-[40px] !px-6 text-[13px]" @click="clearFilters">
          查看全部水果
        </button>
      </EmptyState>

      <div v-else class="px-3 pb-4 space-y-3 lg:p-0 lg:pb-0 lg:grid lg:grid-cols-3 lg:gap-6 lg:space-y-0">
        <ProductCard v-for="product in filteredProducts" :key="product.id" :product="product" />
      </div>
    </div>

    <!-- 输入口令加入拼团 -->
    <div
      v-if="showJoin"
      class="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="输入口令加入拼团"
      @click.self="showJoin = false"
    >
      <div class="modal-panel">
        <div class="flex items-start justify-between gap-3">
          <div>
            <p class="eyebrow !text-[9.5px]">JOIN A GROUP</p>
            <h3 class="mt-2 font-display text-[22px] text-[#143B2A]">输入口令加入拼团</h3>
            <p class="mt-2 text-[12px] leading-5 text-[#7B877F]">
              填写同学分享的拼团口令，加入后下单会归到这个团。
            </p>
          </div>
          <button
            type="button"
            class="shrink-0 w-8 h-8 rounded-full bg-[#F4F0E7] flex items-center justify-center text-[#7B877F] hover:text-[#143B2A]"
            aria-label="关闭"
            @click="showJoin = false"
          >
            <X :size="16" />
          </button>
        </div>

        <form class="mt-5" @submit.prevent="submitJoin">
          <label for="joinGroupCode" class="field-label">拼团口令</label>
          <input
            id="joinGroupCode"
            v-model="joinCode"
            type="text"
            maxlength="12"
            autocomplete="off"
            placeholder="例如 XD8888"
            class="field-input !text-[16px] font-mono tracking-[0.12em] uppercase"
            :class="{ 'is-error': joinError }"
            @input="joinCode = joinCode.toUpperCase(); joinError = ''"
          />
          <p v-if="joinError" class="mt-2 text-[12px] text-[#C4503F]" role="alert">{{ joinError }}</p>
          <div class="mt-5 flex gap-2.5">
            <button type="button" class="btn-outline flex-1" @click="showJoin = false">取消</button>
            <button type="submit" class="btn-primary flex-1" :disabled="joinLoading">
              {{ joinLoading ? '查找中…' : '加入拼团' }}
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- 发起新拼团 -->
    <div
      v-if="showCreate"
      class="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="发起拼团"
      @click.self="showCreate = false"
    >
      <div class="modal-panel">
        <div class="flex items-start justify-between gap-3">
          <div>
            <p class="eyebrow !text-[9.5px]">START A GROUP</p>
            <h3 class="mt-2 font-display text-[22px] text-[#143B2A]">发起新拼团</h3>
            <p class="mt-2 text-[12px] leading-5 text-[#7B877F]">
              <template v-if="cloudMode">
                当前已连接云端，统一使用团长开的团；可先用首页口令加入现有拼团，发起新团暂未开放。
              </template>
              <template v-else>
                发起后会生成一个新口令，把口令发给同学，他们加入后订单会归到这个团。
              </template>
            </p>
          </div>
          <button
            type="button"
            class="shrink-0 w-8 h-8 rounded-full bg-[#F4F0E7] flex items-center justify-center text-[#7B877F] hover:text-[#143B2A]"
            aria-label="关闭"
            @click="showCreate = false"
          >
            <X :size="16" />
          </button>
        </div>

        <form class="mt-5 space-y-4" @submit.prevent="submitCreate">
          <div>
            <label for="createGroupName" class="field-label">发起人称呼</label>
            <input
              id="createGroupName"
              v-model="createName"
              type="text"
              maxlength="16"
              placeholder="例如：3 栋小罗"
              class="field-input"
              :class="{ 'is-error': createError && !createName.trim() }"
              @input="createError = ''"
            />
          </div>
          <div>
            <label for="createGroupTitle" class="field-label">
              拼团标题 <span class="font-normal text-[#A6B0A8]">（选填）</span>
            </label>
            <input
              id="createGroupTitle"
              v-model="createTitle"
              type="text"
              maxlength="30"
              placeholder="不填则使用「称呼的拼团 · 晚间自提」"
              class="field-input"
              @input="createError = ''"
            />
          </div>
          <div v-if="createError" class="text-[12px] text-[#C4503F]" role="alert">{{ createError }}</div>
          <div class="flex gap-2.5 pt-1">
            <button type="button" class="btn-outline flex-1" @click="showCreate = false">取消</button>
            <button
              type="submit"
              class="btn-accent flex-1"
              :disabled="createLoading || cloudMode"
            >
              {{ cloudMode ? '云端版暂未开放' : createLoading ? '生成中…' : '生成口令并发起' }}
            </button>
          </div>
        </form>
      </div>
    </div>

    <footer class="hidden lg:block mt-16 border-t border-[#143B2A]/10 pt-9 pb-6 text-center">
      <p class="font-display text-[17px] text-[#143B2A]">鲜到 · 校园水果团购</p>
      <p class="mt-2.5 text-[11.5px] leading-5 text-[#8B978E]">
        仅面向校内师生，下单后到自提点取货；具体截单与自提时间以本期开团信息为准。
      </p>
    </footer>
  </div>
</template>
