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

    <div v-if="batch" class="mt-3 rounded-[16px] border border-white/15 bg-white/10 p-2.5">
      <div class="flex items-center justify-between gap-2">
        <div class="min-w-0">
          <p class="text-[10px] text-[#BFD9C9]">当前拼团口令</p>
          <p class="font-mono text-[20px] font-bold tracking-[0.16em] text-white">{{ batch.code }}</p>
        </div>
        <button
          type="button"
          class="shrink-0 h-8 px-3 rounded-[10px] bg-white/95 text-[#173D2B] text-[12px] font-medium inline-flex items-center gap-1"
          @click="copyText(batch.code, '拼团口令已复制')"
        >
          <Check v-if="copied" :size="13" />
          <Copy v-else :size="13" />
          <span>{{ copied ? '已复制' : '复制口令' }}</span>
        </button>
      </div>
      <div class="mt-2 grid grid-cols-2 gap-2">
        <button
          type="button"
          class="h-8 rounded-[10px] border border-white/30 text-white text-[12px] inline-flex items-center justify-center gap-1"
          @click="openJoin"
        >
          <Users :size="13" />
          <span>输入口令加入</span>
        </button>
        <button
          type="button"
          class="h-8 rounded-[10px] bg-[#E8662A] text-white text-[12px] font-medium inline-flex items-center justify-center gap-1"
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
      class="mt-3 flex items-center justify-center gap-1.5 text-[12px] text-[#BFD9C9]"
    >
      <User :size="13" />
      <span>学生登录，下单可查订单进度</span>
    </RouterLink>
    <RouterLink v-else to="/orders" class="mt-3 flex items-center justify-center gap-1.5 text-[12px] text-[#BFD9C9]">
      <User :size="13" />
      <span>{{ student.name }}，查看我的订单</span>
    </RouterLink>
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

          <div v-if="batch" class="mt-5 flex flex-wrap items-center gap-2">
            <div class="inline-flex items-center gap-2 rounded-2xl border border-[#DCE8E1] bg-white/90 py-1.5 pl-3 pr-2">
              <Users :size="16" class="text-[#1F8A5B] shrink-0" />
              <div class="leading-tight">
                <p class="text-[10px] text-[#7A837C]">当前拼团口令</p>
                <p class="font-mono text-[17px] font-bold tracking-[0.16em] text-[#173D2B]">{{ batch.code }}</p>
              </div>
              <button
                type="button"
                class="ml-1 h-8 px-2.5 rounded-[10px] bg-[#E6F0EA] text-[#1F8A5B] text-[12px] font-medium inline-flex items-center gap-1 hover:bg-[#D8E8DE] transition-colors"
                @click="copyText(batch.code, '拼团口令已复制')"
              >
                <Check v-if="copied" :size="13" />
                <Copy v-else :size="13" />
                <span>{{ copied ? '已复制' : '复制' }}</span>
              </button>
            </div>
            <button
              type="button"
              class="h-[50px] px-4 rounded-2xl border border-[#C9DCCF] bg-white text-[13px] text-[#173D2B] hover:border-[#1F8A5B] transition-colors inline-flex items-center gap-1.5"
              @click="openJoin"
            >
              <Users :size="15" class="text-[#1F8A5B]" />
              <span>口令加入</span>
            </button>
            <button
              type="button"
              class="h-[50px] px-4 rounded-2xl bg-[#E8662A] text-white text-[13px] font-medium hover:bg-[#D65B22] transition-colors inline-flex items-center gap-1.5"
              @click="openCreate"
            >
              <Plus :size="15" />
              <span>发起拼团</span>
            </button>
          </div>

          <div class="mt-6 flex items-center gap-3">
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
    v-if="groups.length > 1"
    class="mx-3 mt-2.5 lg:mx-0 lg:mt-3 flex flex-wrap items-center gap-2 text-[12px]"
  >
    <span class="text-[#7A837C]">切换拼团</span>
    <button
      v-for="group in groups"
      :key="group.id"
      type="button"
      class="h-8 px-3 rounded-full border transition-colors max-w-full truncate"
      :class="
        batch && group.id === batch.id
          ? 'bg-[#173D2B] border-[#173D2B] text-white'
          : 'bg-white border-[#E5E0D6] text-[#5B665F] hover:border-[#1F8A5B]'
      "
      @click="selectGroup(group)"
    >
      {{ group.code }} · {{ group.title }}
    </button>
  </div>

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

  <p v-if="!cloudMode" class="lg:hidden mx-3 mt-2 text-[11px] leading-4 text-gray-400">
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

  <!-- 输入口令加入拼团 -->
  <div
    v-if="showJoin"
    class="fixed inset-0 z-50 bg-black/45 flex items-center justify-center px-4"
    role="dialog"
    aria-modal="true"
    aria-label="输入口令加入拼团"
    @click.self="showJoin = false"
  >
    <div class="w-full max-w-[400px] rounded-[24px] bg-white p-5 shadow-xl">
      <div class="flex items-start justify-between gap-3">
        <div>
          <h3 class="text-[18px] font-bold text-[#173D2B]">输入口令加入拼团</h3>
          <p class="mt-1 text-[12px] leading-5 text-[#7A837C]">
            填写同学分享的拼团口令，加入后下单会归到这个团。
          </p>
        </div>
        <button
          type="button"
          class="shrink-0 p-1 text-[#9AA39C] hover:text-[#173D2B]"
          aria-label="关闭"
          @click="showJoin = false"
        >
          <X :size="18" />
        </button>
      </div>

      <form class="mt-4 space-y-3" @submit.prevent="submitJoin">
        <div>
          <label for="joinGroupCode" class="block text-[12px] text-[#7A837C]">拼团口令</label>
          <input
            id="joinGroupCode"
            v-model="joinCode"
            type="text"
            maxlength="12"
            autocomplete="off"
            placeholder="例如 XD8888"
            class="mt-1 w-full px-3 py-2.5 rounded-[12px] border text-[16px] font-mono tracking-[0.12em] uppercase outline-none focus:border-[#1F8A5B]"
            :class="joinError ? 'border-red-400' : 'border-[#E7E1D5]'"
            @input="joinCode = joinCode.toUpperCase(); joinError = ''"
          />
          <p v-if="joinError" class="mt-1.5 text-[12px] text-red-600" role="alert">{{ joinError }}</p>
        </div>
        <div class="flex gap-2 pt-1">
          <button
            type="button"
            class="flex-1 py-2.5 rounded-[14px] border border-[#E7E1D5] text-[13px] text-[#5B665F]"
            @click="showJoin = false"
          >
            取消
          </button>
          <button
            type="submit"
            class="flex-1 py-2.5 rounded-[14px] bg-[#1F8A5B] text-white text-[13px] font-medium disabled:opacity-60"
            :disabled="joinLoading"
          >
            {{ joinLoading ? '查找中…' : '加入拼团' }}
          </button>
        </div>
      </form>
    </div>
  </div>

  <!-- 发起新拼团 -->
  <div
    v-if="showCreate"
    class="fixed inset-0 z-50 bg-black/45 flex items-center justify-center px-4"
    role="dialog"
    aria-modal="true"
    aria-label="发起拼团"
    @click.self="showCreate = false"
  >
    <div class="w-full max-w-[400px] rounded-[24px] bg-white p-5 shadow-xl">
      <div class="flex items-start justify-between gap-3">
        <div>
          <h3 class="text-[18px] font-bold text-[#173D2B]">发起新拼团</h3>
          <p class="mt-1 text-[12px] leading-5 text-[#7A837C]">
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
          class="shrink-0 p-1 text-[#9AA39C] hover:text-[#173D2B]"
          aria-label="关闭"
          @click="showCreate = false"
        >
          <X :size="18" />
        </button>
      </div>

      <form class="mt-4 space-y-3" @submit.prevent="submitCreate">
        <div>
          <label for="createGroupName" class="block text-[12px] text-[#7A837C]">发起人称呼</label>
          <input
            id="createGroupName"
            v-model="createName"
            type="text"
            maxlength="16"
            placeholder="例如：3 栋小罗"
            class="mt-1 w-full px-3 py-2.5 rounded-[12px] border text-[14px] outline-none focus:border-[#1F8A5B]"
            :class="createError && !createName.trim() ? 'border-red-400' : 'border-[#E7E1D5]'"
            @input="createError = ''"
          />
        </div>
        <div>
          <label for="createGroupTitle" class="block text-[12px] text-[#7A837C]">
            拼团标题 <span class="text-[#B0B7B1]">（选填）</span>
          </label>
          <input
            id="createGroupTitle"
            v-model="createTitle"
            type="text"
            maxlength="30"
            placeholder="不填则使用「称呼的拼团 · 晚间自提」"
            class="mt-1 w-full px-3 py-2.5 rounded-[12px] border border-[#E7E1D5] text-[14px] outline-none focus:border-[#1F8A5B]"
            @input="createError = ''"
          />
        </div>
        <div v-if="createError" class="text-[12px] text-red-600" role="alert">{{ createError }}</div>
        <div class="flex gap-2 pt-1">
          <button
            type="button"
            class="flex-1 py-2.5 rounded-[14px] border border-[#E7E1D5] text-[13px] text-[#5B665F]"
            @click="showCreate = false"
          >
            取消
          </button>
          <button
            type="submit"
            class="flex-1 py-2.5 rounded-[14px] bg-[#E8662A] text-white text-[13px] font-medium disabled:opacity-60"
            :disabled="createLoading || cloudMode"
          >
            {{ cloudMode ? '云端版暂未开放' : createLoading ? '生成中…' : '生成口令并发起' }}
          </button>
        </div>
      </form>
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