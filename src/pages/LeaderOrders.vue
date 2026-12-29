<script setup>
import { ref, reactive, computed, onMounted, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import { LogOut, RefreshCw, Copy, ChevronRight, Minus, Plus, ClipboardList, Package } from '@lucide/vue'
import AppHeader from '../components/AppHeader.vue'
import EmptyState from '../components/EmptyState.vue'
import PriceTag from '../components/PriceTag.vue'
import OrderStatusTag from '../components/OrderStatusTag.vue'
import ConfirmDialog from '../components/ConfirmDialog.vue'
import { repository } from '../data'
import { ACTOR, ORDER_STATUS, ORDER_STATUS_META, nextStatuses } from '../data/models'
import { useUser } from '../composables/useUser'
import { useToast } from '../composables/useToast'
import {
  summarizeByProduct,
  summarizeByBuyer,
  summarizeTotal,
  buildReconcileText
} from '../utils/summary'
import { formatDateTime, yuan, resolveImage } from '../utils/format'
import { copyToClipboard } from '../utils/clipboard'
import { STOCK_MAX, STOCK_MIN, PRICE_MAX, PRICE_MIN } from '../data/models'

const router = useRouter()
const { logoutLeader } = useUser()
const { show } = useToast()

const TABS = [
  { key: 'orders', label: '订单列表' },
  { key: 'products', label: '按商品汇总' },
  { key: 'buyers', label: '按人汇总' },
  { key: 'manage', label: '商品管理' }
]

const FILTERS = [
  { key: 'all', label: '全部' },
  { key: ORDER_STATUS.PENDING, label: ORDER_STATUS_META.pending.label },
  { key: ORDER_STATUS.CONFIRMED, label: ORDER_STATUS_META.confirmed.label },
  { key: ORDER_STATUS.READY, label: ORDER_STATUS_META.ready.label },
  { key: ORDER_STATUS.CANCELLED, label: ORDER_STATUS_META.cancelled.label }
]

const ACTION_LABEL = {
  confirmed: '确认订单',
  ready: '标记已取货',
  cancelled: '取消订单'
}

const loading = ref(true)
const refreshing = ref(false)
const orders = ref([])
const groups = ref([])
const batch = ref(null)
const tab = ref('orders')
const filter = ref('all')
const groupFilter = ref('all')
const busy = ref('')
const pendingCancel = ref(null)
const showPreview = ref(false)
const copyModal = ref(false)
const copyArea = ref(null)

// 商品管理（团长）：价格、库存草稿与操作中的商品 ID
const products = ref([])
const stockDraft = reactive({})
const priceDraft = reactive({})
const productBusy = ref('')

async function load(silent = false) {
  if (silent) refreshing.value = true
  else loading.value = true
  try {
    const [list, current, allGroups] = await Promise.all([
      repository.listOrders(),
      repository.getBatch(),
      repository.listGroups()
    ])
    orders.value = list
    batch.value = current
    groups.value = allGroups
    if (groupFilter.value !== 'all' && !allGroups.some((g) => g.id === groupFilter.value)) {
      groupFilter.value = 'all'
    }
  } catch (err) {
    show(err.message || '订单加载失败', 'error')
  } finally {
    loading.value = false
    refreshing.value = false
  }
}

// 按拼团筛选后的订单（全部汇总、对账与列表都基于这一份）
const scopedOrders = computed(() =>
  groupFilter.value === 'all'
    ? orders.value
    : orders.value.filter((o) => o.batchId === groupFilter.value)
)
const scopedBatch = computed(
  () => groups.value.find((g) => g.id === groupFilter.value) || batch.value
)

// 以下全部由订单明细实时计算，不写死任何数字
const counts = computed(() => {
  const map = { all: scopedOrders.value.length }
  for (const f of FILTERS.slice(1)) {
    map[f.key] = scopedOrders.value.filter((o) => o.status === f.key).length
  }
  return map
})

const filtered = computed(() =>
  filter.value === 'all'
    ? scopedOrders.value
    : scopedOrders.value.filter((o) => o.status === filter.value)
)

const total = computed(() => summarizeTotal(scopedOrders.value))
const byProduct = computed(() => summarizeByProduct(scopedOrders.value))
const byBuyer = computed(() => summarizeByBuyer(scopedOrders.value))
const reconcileText = computed(() =>
  buildReconcileText({ orders: scopedOrders.value, batch: scopedBatch.value })
)

function groupLabel(order) {
  const g = groups.value.find((it) => it.id === order.batchId)
  return g ? `${g.code} · ${g.title}` : ''
}

function actionsOf(order) {
  return nextStatuses(order.status, ACTOR.LEADER)
}

/** 已取消订单的明细摘要，例如「冰糖心苹果 × 2、巨峰葡萄 × 1」 */
function cancelledText(order) {
  return (order.items || []).map((it) => `${it.name} × ${it.qty}`).join('、')
}

async function applyStatus(order, next) {
  if (busy.value) return
  busy.value = order.orderNo
  try {
    await repository.updateOrderStatus(order.orderNo, next, { actor: ACTOR.LEADER })
    await load(true) // 重新读取，汇总随之重算
    show(`已更新为「${ORDER_STATUS_META[next].label}」`, 'success')
  } catch (err) {
    show(err.message || '操作失败，请重试', 'error')
  } finally {
    busy.value = ''
  }
}

function onAction(order, next) {
  if (next === ORDER_STATUS.CANCELLED) {
    pendingCancel.value = order
    return
  }
  applyStatus(order, next)
}

async function confirmCancel() {
  const order = pendingCancel.value
  pendingCancel.value = null
  if (order) await applyStatus(order, ORDER_STATUS.CANCELLED)
}

function selectAll() {
  const area = copyArea.value
  if (!area) return
  area.focus()
  area.select()
  area.setSelectionRange(0, area.value.length)
}

async function openCopyModal() {
  copyModal.value = true
  await nextTick()
  selectAll()
}

function closeCopyModal() {
  copyModal.value = false
}

/**
 * 复制对账文本：Clipboard API → execCommand 兜底 → 都失败则弹出预览并全选。
 * 无论成败都有 Toast 提示。
 */
async function copyText() {
  const ok = await copyToClipboard(reconcileText.value)
  if (ok) {
    show('对账文本已复制，可直接粘贴到微信群', 'success')
    return
  }
  show('当前环境无法自动复制，已为你全选文本', 'error')
  await openCopyModal()
}

function logout() {
  logoutLeader()
  show('已退出团长身份', 'info')
  router.replace('/')
}

/** 商品管理：读取全部商品（含已下架），并把价格、库存草稿重置为当前值 */
async function loadProducts() {
  try {
    const list = await repository.listProducts({ includeOffShelf: true })
    products.value = list
    Object.keys(stockDraft).forEach((key) => delete stockDraft[key])
    Object.keys(priceDraft).forEach((key) => delete priceDraft[key])
    list.forEach((p) => {
      stockDraft[p.id] = String(p.stock)
      priceDraft[p.id] = yuan(p.price)
    })
  } catch (err) {
    show(err.message || '商品加载失败', 'error')
  }
}

/** 把输入框里的售价（元）解析成整数分；不合法返回 null */
function parsePrice(value) {
  const text = String(value ?? '').trim()
  if (!/^\d{1,4}(\.\d{1,2})?$/.test(text)) return null
  const [whole, dec = ''] = text.split('.')
  const cents = Number(whole) * 100 + Number((dec + '00').slice(0, 2))
  if (cents < PRICE_MIN || cents > PRICE_MAX) return null
  return cents
}

/** 把输入框内容解析成合法库存；不合法返回 null */
function parseStock(value) {
  const text = String(value ?? '').trim()
  if (!/^\d+$/.test(text)) return null
  const n = Number(text)
  if (n < STOCK_MIN || n > STOCK_MAX) return null
  return n
}

/** −/+ 调整，夹在 0–9999 之间 */
function stepStock(product, delta) {
  const parsed = parseStock(stockDraft[product.id])
  const base = parsed === null ? product.stock : parsed
  const next = Math.min(STOCK_MAX, Math.max(STOCK_MIN, base + delta))
  stockDraft[product.id] = String(next)
}

async function saveProduct(product) {
  if (productBusy.value) return
  const nextStock = parseStock(stockDraft[product.id])
  if (nextStock === null) {
    show(`库存必须是 ${STOCK_MIN}–${STOCK_MAX} 之间的整数`, 'error')
    stockDraft[product.id] = String(product.stock)
    return
  }
  const nextPrice = parsePrice(priceDraft[product.id])
  if (nextPrice === null) {
    show('售价必须在 ¥0.01–¥9999.99 之间，最多两位小数', 'error')
    priceDraft[product.id] = yuan(product.price)
    return
  }
  const priceChanged = nextPrice !== product.price
  const stockChanged = nextStock !== product.stock
  if (!priceChanged && !stockChanged) {
    show('价格和库存没有变化', 'info')
    return
  }
  productBusy.value = product.id
  try {
    if (priceChanged) await repository.setProductPrice(product.id, nextPrice)
    if (stockChanged) await repository.setProductStock(product.id, nextStock)
    await loadProducts()
    const parts = []
    if (priceChanged) parts.push(`售价 ¥${yuan(nextPrice)}`)
    if (stockChanged) parts.push(`库存 ${nextStock} 份`)
    show(`「${product.name}」已更新：${parts.join('、')}`, 'success')
  } catch (err) {
    show(err.message || '商品更新失败，请重试', 'error')
    await loadProducts()
  } finally {
    productBusy.value = ''
  }
}

async function toggleOnSale(product) {
  if (productBusy.value) return
  const next = product.onSale === false
  productBusy.value = product.id
  try {
    await repository.setProductOnSale(product.id, next)
    await loadProducts()
    show(next ? `「${product.name}」已重新上架` : `「${product.name}」已下架，首页不再显示`, 'success')
  } catch (err) {
    show(err.message || '操作失败，请重试', 'error')
  } finally {
    productBusy.value = ''
  }
}

onMounted(() => {
  load()
  loadProducts()
})
</script>

<template>
  <div class="page-rise">
    <AppHeader title="团长工作台" :subtitle="batch ? `${batch.title}${batch.code ? ` · ${batch.code}` : ''}` : '订单 · 对账 · 库存'">
      <template #right>
        <button
          type="button"
          class="shrink-0 inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full border border-[#143B2A]/12 bg-[#FFFDF8] text-[11.5px] text-[#6E7B73] hover:text-[#143B2A] hover:border-[#143B2A]/25"
          @click="logout"
        >
          <LogOut :size="13" />
          <span>退出</span>
        </button>
      </template>
    </AppHeader>

    <div v-if="loading" class="py-24 flex flex-col items-center gap-3 text-[12px] text-[#8B978E]">
      <span class="w-7 h-7 rounded-full border-2 border-[#DDE7DF] border-t-[#1F8A5B] animate-spin"></span>
      加载中…
    </div>

    <div v-else class="px-3 pt-4 pb-6 space-y-3 lg:px-0 lg:pt-6 lg:pb-14 lg:space-y-5">
      <!-- 概览 -->
      <div class="grid grid-cols-3 gap-2.5 lg:gap-4">
        <div
          class="relative overflow-hidden rounded-[24px] hero-surface p-3.5 lg:p-5 text-white shadow-[0_20px_44px_-28px_rgba(20,59,42,0.7)]"
        >
          <div class="absolute inset-0 hero-grain" aria-hidden="true"></div>
          <div class="relative z-10">
            <div class="flex items-center justify-between gap-1">
              <p class="text-[10.5px] text-[#BFD8C8] lg:text-[12px]">有效订单</p>
              <ClipboardList :size="14" class="text-[#BFD8C8]/80 hidden lg:block" />
            </div>
            <p class="mt-2 font-display text-[26px] leading-none tabular-nums text-white lg:mt-3 lg:text-[38px]">
              {{ total.orderCount }}
            </p>
            <p class="mt-2 hidden text-[10.5px] text-[#AFC9B9] lg:block">不含已取消订单</p>
          </div>
        </div>

        <div class="rounded-[24px] bg-[#FFFDF8] border border-[#143B2A]/10 p-3.5 lg:p-5 shadow-[0_14px_34px_-28px_rgba(20,59,42,0.3)]">
          <div class="flex items-center justify-between gap-1">
            <p class="text-[10.5px] text-[#7B877F] lg:text-[12px]">商品总份数</p>
            <Package :size="14" class="text-[#9FB2A5] hidden lg:block" />
          </div>
          <p class="mt-2 font-display text-[26px] leading-none tabular-nums text-[#143B2A] lg:mt-3 lg:text-[38px]">
            {{ total.qty }}
          </p>
          <p class="mt-2 hidden text-[10.5px] text-[#9AA59C] lg:block">有效订单合计</p>
        </div>

        <div class="rounded-[24px] bg-[#FFFDF8] border border-[#143B2A]/10 p-3.5 lg:p-5 shadow-[0_14px_34px_-28px_rgba(20,59,42,0.3)]">
          <p class="text-[10.5px] text-[#7B877F] lg:text-[12px]">合计金额</p>
          <p class="mt-2 font-display text-[20px] leading-none tabular-nums tracking-[-0.02em] text-[#E8662A] lg:mt-3 lg:text-[34px]">
            ¥{{ yuan(total.amount) }}
          </p>
          <p class="mt-2 hidden text-[10.5px] text-[#9AA59C] lg:block">应收合计</p>
        </div>
      </div>

      <p class="px-1 text-[10.5px] text-[#8B978E]">
        以上为有效订单，不含已取消订单{{ total.cancelledCount > 0 ? `（${total.cancelledCount} 单）` : '' }}。
      </p>

      <!-- 对账工具 -->
      <div class="rounded-[24px] bg-[#FFFDF8] border border-[#143B2A]/10 p-3.5 lg:p-4 shadow-[0_14px_34px_-28px_rgba(20,59,42,0.3)]">
        <div class="flex flex-col gap-2.5 lg:flex-row lg:items-center">
          <button
            type="button"
            class="w-full lg:w-auto h-11 px-6 rounded-full bg-[#173D2B] text-white text-[13px] font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#1F8A5B] shadow-[0_14px_28px_-18px_rgba(20,59,42,0.85)]"
            @click="copyText"
          >
            <Copy :size="14" />
            <span>一键复制对账文本</span>
          </button>
          <div class="flex items-center justify-between lg:justify-end lg:gap-5 lg:ml-auto px-1">
            <button
              type="button"
              class="text-[11.5px] font-medium text-[#5C6A61] hover:text-[#143B2A]"
              @click="showPreview = !showPreview"
            >
              {{ showPreview ? '收起文本预览' : '查看文本预览' }}
            </button>
            <button
              type="button"
              class="inline-flex items-center gap-1.5 text-[11.5px] text-[#8B978E] hover:text-[#143B2A] disabled:opacity-50"
              :disabled="refreshing"
              @click="load(true)"
            >
              <RefreshCw :size="12.5" :class="{ 'animate-spin': refreshing }" />
              <span>{{ refreshing ? '刷新中…' : '刷新' }}</span>
            </button>
          </div>
        </div>
        <pre
          v-if="showPreview"
          class="mt-3 max-h-64 overflow-auto rounded-2xl bg-[#F8F5EE] border border-[#143B2A]/8 p-3.5 text-[10.5px] leading-5 whitespace-pre-wrap break-all text-[#5C6A61]"
        >{{ reconcileText }}</pre>
      </div>

      <!-- 面板切换 -->
      <div class="grid grid-cols-4 gap-1 rounded-full bg-[#FFFDF8] border border-[#143B2A]/10 p-1.5 shadow-[0_12px_30px_-26px_rgba(20,59,42,0.35)]">
        <button
          v-for="item in TABS"
          :key="item.key"
          type="button"
          class="py-2.5 rounded-full text-[12px] lg:text-[13.5px] font-medium transition-colors"
          :class="tab === item.key ? 'bg-[#173D2B] text-white shadow-[0_8px_18px_-12px_rgba(20,59,42,0.8)]' : 'text-[#6E7B73] hover:text-[#143B2A]'"
          @click="tab = item.key"
        >
          {{ item.label }}
        </button>
      </div>

      <!-- 按拼团筛选 -->
      <div
        v-if="groups.length > 1"
        class="flex items-center gap-2 overflow-x-auto no-scrollbar rounded-full bg-[#FFFDF8] border border-[#143B2A]/10 px-3 py-2"
      >
        <span class="shrink-0 text-[10.5px] tracking-[0.08em] text-[#8B978E]">按拼团</span>
        <button
          type="button"
          class="chip !h-7 !px-3 !text-[11px] shrink-0"
          :class="{ 'is-active': groupFilter === 'all' }"
          @click="groupFilter = 'all'"
        >
          全部拼团
        </button>
        <button
          v-for="g in groups"
          :key="g.id"
          type="button"
          class="chip !h-7 !px-3 !text-[11px] shrink-0"
          :class="{ 'is-active': groupFilter === g.id }"
          @click="groupFilter = g.id"
        >
          {{ g.code }} · {{ g.title }}
        </button>
      </div>

      <!-- 订单列表 -->
      <template v-if="tab === 'orders'">
        <div class="flex gap-2 overflow-x-auto no-scrollbar pb-0.5">
          <button
            v-for="f in FILTERS"
            :key="f.key"
            type="button"
            class="chip !h-8 !px-3.5 !text-[11.5px] shrink-0"
            :class="{ 'is-active': filter === f.key }"
            @click="filter = f.key"
          >
            {{ f.label }}
            <span
              class="tabular-nums"
              :class="filter === f.key ? 'text-white/70' : 'text-[#A0AAA2]'"
            >{{ counts[f.key] }}</span>
          </button>
        </div>

        <div v-if="!orders.length" class="paper-card">
          <EmptyState text="还没有订单" hint="同学下单后这里会实时出现" />
        </div>

        <div v-else-if="!filtered.length" class="paper-card">
          <EmptyState text="该状态下没有订单" hint="换个筛选条件看看" />
        </div>

        <div v-else class="space-y-3 lg:grid lg:grid-cols-2 lg:gap-4 lg:space-y-0">
          <div
            v-for="order in filtered"
            :key="order.orderNo"
            class="rounded-[24px] bg-[#FFFDF8] border border-[#143B2A]/10 p-4 lg:p-5 shadow-[0_16px_38px_-30px_rgba(20,59,42,0.32)]"
          >
            <div class="flex items-center justify-between gap-2">
              <button
                type="button"
                class="min-w-0 inline-flex items-center gap-1 font-mono text-[10.5px] tracking-[0.02em] text-[#7B877F] hover:text-[#143B2A]"
                @click="router.push(`/orders/${order.orderNo}`)"
              >
                <span class="truncate">{{ order.orderNo }}</span>
                <ChevronRight :size="12" class="shrink-0 text-[#A6B0A8]" />
              </button>
              <OrderStatusTag :status="order.status" />
            </div>

            <p class="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[10.5px] text-[#8B978E]">
              <span>{{ formatDateTime(order.createdAt) }}</span>
              <span
                v-if="groupLabel(order)"
                class="inline-flex items-center rounded-full bg-[#EAF3ED] px-2.5 py-0.5 text-[10px] font-mono text-[#1F8A5B]"
              >
                {{ groupLabel(order) }}
              </span>
            </p>

            <div class="mt-3 flex items-center gap-2.5">
              <span class="w-8 h-8 shrink-0 rounded-full bg-[#E8F0E9] text-[#1F8A5B] text-[12px] font-semibold flex items-center justify-center">
                {{ order.buyerName.slice(0, 1) }}
              </span>
              <div class="min-w-0">
                <p class="text-[13px] font-semibold text-[#143B2A] truncate">{{ order.buyerName }}</p>
                <p class="text-[11px] text-[#7B877F] truncate">{{ order.dorm }} · {{ order.buyerPhone }}</p>
              </div>
            </div>

            <div class="mt-3 rounded-2xl bg-[#F8F5EE] border border-[#143B2A]/6 p-3 space-y-2 text-[12px]">
              <div
                v-for="it in order.items"
                :key="it.productId"
                class="flex items-center justify-between gap-2"
              >
                <span class="min-w-0 truncate text-[#4F6156]">{{ it.name }} <span class="text-[#8B978E]">· {{ it.unit }}</span></span>
                <span class="shrink-0 text-[#7B877F]">× {{ it.qty }}</span>
                <span class="shrink-0 w-16 text-right tabular-nums font-medium text-[#143B2A]">¥{{ yuan(it.subtotal) }}</span>
              </div>
            </div>

            <p v-if="order.remark" class="mt-2 px-1 text-[11px] text-[#7B877F]">备注：{{ order.remark }}</p>

            <div class="mt-3 pt-3 border-t border-[#143B2A]/8 flex items-center justify-between">
              <span class="text-[11.5px] text-[#7B877F]">总金额</span>
              <PriceTag :value="order.totalAmount" />
            </div>

            <div v-if="actionsOf(order).length" class="mt-3 flex gap-2">
              <button
                v-for="next in actionsOf(order)"
                :key="next"
                type="button"
                class="flex-1 h-10 rounded-full text-[12.5px] font-medium disabled:opacity-50"
                :class="
                  next === ORDER_STATUS.CANCELLED
                    ? 'border border-[#E3B7AE] bg-[#FFF8F6] text-[#B44A3A] hover:bg-[#FDEEE9]'
                    : 'bg-[#1F8A5B] text-white hover:bg-[#17744C] shadow-[0_10px_22px_-16px_rgba(31,138,91,0.95)]'
                "
                :disabled="!!busy"
                @click="onAction(order, next)"
              >
                {{ ACTION_LABEL[next] }}
              </button>
            </div>
          </div>
        </div>
      </template>

      <!-- 按商品汇总 -->
      <template v-else-if="tab === 'products'">
        <div v-if="!byProduct.length" class="paper-card">
          <EmptyState text="暂无订单" hint="下单后这里会按商品汇总" />
        </div>
        <div v-else class="rounded-[24px] bg-[#FFFDF8] border border-[#143B2A]/10 p-4 lg:p-5 shadow-[0_16px_38px_-30px_rgba(20,59,42,0.32)]">
          <p class="eyebrow !text-[9.5px] mb-3">SUMMARY BY PRODUCT</p>
          <div
            class="grid grid-cols-[1fr_56px_56px_84px] gap-2 pb-2.5 border-b border-[#143B2A]/10 text-[10.5px] tracking-[0.04em] text-[#8B978E]"
          >
            <span>商品</span>
            <span class="text-right">有效份数</span>
            <span class="text-right">已取消</span>
            <span class="text-right">有效金额</span>
          </div>
          <div
            v-for="row in byProduct"
            :key="row.productId"
            class="grid grid-cols-[1fr_56px_56px_84px] gap-2 py-3 border-b border-[#143B2A]/6 last:border-0 text-[12.5px]"
          >
            <span class="min-w-0 truncate font-medium text-[#143B2A]">
              {{ row.name }}<span class="font-normal text-[#8B978E]"> · {{ row.unit }}</span>
            </span>
            <span class="text-right tabular-nums text-[#143B2A]">{{ row.qty }} 份</span>
            <span
              class="text-right tabular-nums"
              :class="row.cancelledQty > 0 ? 'text-[#8B978E]' : 'text-[#C4CCC6]'"
            >
              {{ row.cancelledQty }} 份
            </span>
            <span class="text-right tabular-nums font-semibold text-[#E8662A]">¥{{ yuan(row.amount) }}</span>
          </div>
          <div
            class="grid grid-cols-[1fr_56px_56px_84px] gap-2 mt-2 rounded-2xl bg-[#F8F5EE] px-2.5 py-3 text-[12.5px] font-semibold text-[#143B2A]"
          >
            <span>合计</span>
            <span class="text-right tabular-nums">{{ total.qty }} 份</span>
            <span class="text-right tabular-nums text-[#7B877F]">{{ total.cancelledQty }} 份</span>
            <span class="text-right tabular-nums text-[#E8662A]">¥{{ yuan(total.amount) }}</span>
          </div>
          <p v-if="total.cancelledQty > 0" class="mt-3 text-[11px] text-[#8B978E]">
            已取消合计 {{ total.cancelledQty }} 份，¥{{ yuan(total.cancelledAmount) }}，不计入应收。
          </p>
        </div>
      </template>

      <!-- 按人汇总 -->
      <template v-else-if="tab === 'buyers'">
        <div v-if="!byBuyer.length" class="paper-card">
          <EmptyState text="暂无订单" hint="下单后这里会按同学汇总" />
        </div>
        <div v-else class="space-y-3 lg:grid lg:grid-cols-2 lg:gap-4 lg:space-y-0">
          <div
            v-for="buyer in byBuyer"
            :key="buyer.key"
            class="rounded-[24px] bg-[#FFFDF8] border border-[#143B2A]/10 p-4 lg:p-5 shadow-[0_16px_38px_-30px_rgba(20,59,42,0.32)]"
          >
            <div class="flex items-start justify-between gap-3">
              <div class="flex items-center gap-2.5 min-w-0">
                <span class="w-9 h-9 shrink-0 rounded-full bg-[#E8F0E9] text-[#1F8A5B] text-[13px] font-semibold flex items-center justify-center">
                  {{ buyer.buyerName.slice(0, 1) }}
                </span>
                <div class="min-w-0">
                  <p class="text-[14px] font-semibold text-[#143B2A] truncate">{{ buyer.buyerName }}</p>
                  <p class="text-[11px] text-[#8B978E] truncate">{{ buyer.dorm }} · {{ buyer.buyerPhone }}</p>
                </div>
              </div>
              <div class="shrink-0 text-right">
                <p class="text-[10.5px] text-[#8B978E]">应付</p>
                <PriceTag :value="buyer.totalAmount" />
              </div>
            </div>

            <div v-if="buyer.items.length" class="mt-3 rounded-2xl bg-[#F8F5EE] border border-[#143B2A]/6 p-3 space-y-2 text-[12px]">
              <div
                v-for="it in buyer.items"
                :key="it.productId"
                class="flex items-center justify-between gap-2"
              >
                <span class="min-w-0 truncate text-[#4F6156]">{{ it.name }} <span class="text-[#8B978E]">· {{ it.unit }}</span></span>
                <span class="shrink-0 text-[#7B877F]">× {{ it.qty }}</span>
                <span class="shrink-0 w-16 text-right tabular-nums font-medium text-[#143B2A]">¥{{ yuan(it.amount) }}</span>
              </div>
            </div>

            <p v-if="buyer.remarks.length" class="mt-2 px-1 text-[11px] text-[#7B877F]">
              备注：{{ buyer.remarks.join('；') }}
            </p>
            <p v-if="buyer.orderCount" class="mt-2 text-[10.5px] text-[#8B978E] break-all">
              有效 {{ buyer.orderCount }} 单：{{ buyer.orderNos.join('、') }}
            </p>
            <p v-else class="mt-2 text-[10.5px] text-[#8B978E]">无有效订单</p>

            <div v-if="buyer.cancelledOrders.length" class="mt-3 pt-3 border-t border-[#143B2A]/8">
              <p class="text-[11.5px] text-[#5C6A61]">
                已取消 {{ buyer.cancelledOrders.length }} 单 / {{ buyer.cancelledQty }} 份，¥{{ yuan(buyer.cancelledAmount) }}
              </p>
              <p class="text-[10.5px] text-[#8B978E]">已取消，不计入应收</p>
              <ul class="mt-1.5 space-y-1">
                <li
                  v-for="c in buyer.cancelledOrders"
                  :key="c.orderNo"
                  class="text-[10.5px] text-[#8B978E] break-all"
                >
                  {{ c.orderNo }} · {{ cancelledText(c) }}
                </li>
              </ul>
            </div>
          </div>
        </div>
      </template>

      <!-- 商品管理 -->
      <template v-else>
        <div v-if="!products.length" class="paper-card">
          <EmptyState text="还没有商品" hint="商品由后台初始化后显示在这里" />
        </div>

        <div v-else class="space-y-3">
          <div class="space-y-3 lg:grid lg:grid-cols-3 lg:gap-4 lg:space-y-0">
            <div
              v-for="p in products"
              :key="p.id"
              class="rounded-[24px] bg-[#FFFDF8] border border-[#143B2A]/10 p-4 lg:p-5 shadow-[0_16px_38px_-30px_rgba(20,59,42,0.32)]"
            >
              <div class="flex gap-3">
                <img
                  :src="resolveImage(p.image)"
                  :alt="p.name"
                  class="w-16 h-16 rounded-[16px] object-cover bg-[#F3F0E8] shrink-0"
                />
                <div class="flex-1 min-w-0">
                  <div class="flex items-start justify-between gap-2">
                    <p class="font-display text-[17px] leading-snug text-[#143B2A] truncate">{{ p.name }}</p>
                    <span
                      class="shrink-0 px-2.5 py-1 rounded-full text-[10px] font-medium"
                      :class="p.onSale ? 'bg-[#EAF3ED] text-[#1A7A50]' : 'bg-[#F1EEE7] text-[#8B978E]'"
                    >
                      {{ p.onSale ? '在售' : '已下架' }}
                    </span>
                  </div>
                  <p class="mt-0.5 text-[11px] text-[#8B978E] truncate">{{ p.origin }} · {{ p.unit }}</p>
                  <p class="mt-1 text-[11px] text-[#8B978E]">当前售价 <span class="font-semibold text-[#E8662A]">¥{{ yuan(p.price) }}</span></p>
                </div>
              </div>

              <div class="mt-4 pt-3 border-t border-[#143B2A]/8 space-y-3">
                <div class="flex items-center justify-between gap-3">
                  <label class="text-[11.5px] text-[#7B877F]" :for="`price-${p.id}`">售价</label>
                  <div class="flex items-center gap-1.5">
                    <span class="text-[13px] font-semibold text-[#E8662A]">¥</span>
                    <input
                      :id="`price-${p.id}`"
                      v-model="priceDraft[p.id]"
                      type="text"
                      inputmode="decimal"
                      maxlength="7"
                      class="w-[86px] h-8 px-2.5 rounded-full border border-[#143B2A]/14 bg-white text-right text-[13px] font-semibold tabular-nums text-[#143B2A] outline-none focus:border-[#1F8A5B] disabled:opacity-50"
                      :disabled="productBusy === p.id"
                      :aria-label="`${p.name} 售价（元）`"
                    />
                    <span class="text-[10.5px] text-[#8B978E]">元</span>
                  </div>
                </div>

                <div class="flex flex-wrap items-center justify-between gap-2.5">
                  <div class="flex items-center gap-1.5">
                    <span class="text-[11.5px] text-[#7B877F] mr-0.5">库存</span>
                    <button
                      type="button"
                      class="w-8 h-8 rounded-full bg-white border border-[#143B2A]/12 flex items-center justify-center text-[#143B2A] disabled:opacity-40"
                      :aria-label="`减少 ${p.name} 库存`"
                      :disabled="productBusy === p.id"
                      @click="stepStock(p, -1)"
                    >
                      <Minus :size="13" />
                    </button>
                    <input
                      v-model="stockDraft[p.id]"
                      type="text"
                      inputmode="numeric"
                      maxlength="4"
                      class="w-14 h-8 px-1.5 rounded-full border border-[#143B2A]/14 bg-white text-center text-[13px] font-semibold tabular-nums text-[#143B2A] outline-none focus:border-[#1F8A5B]"
                      :aria-label="`${p.name} 库存`"
                    />
                    <button
                      type="button"
                      class="w-8 h-8 rounded-full bg-white border border-[#143B2A]/12 flex items-center justify-center text-[#143B2A] disabled:opacity-40"
                      :aria-label="`增加 ${p.name} 库存`"
                      :disabled="productBusy === p.id"
                      @click="stepStock(p, 1)"
                    >
                      <Plus :size="13" />
                    </button>
                  </div>

                  <div class="flex items-center gap-2">
                    <button
                      type="button"
                      class="h-9 px-4 rounded-full bg-[#1F8A5B] text-white text-[12px] font-medium hover:bg-[#17744C] disabled:opacity-50"
                      :disabled="productBusy === p.id"
                      @click="saveProduct(p)"
                    >
                      保存修改
                    </button>
                    <button
                      type="button"
                      class="h-9 px-4 rounded-full border text-[12px] font-medium disabled:opacity-50"
                      :class="p.onSale ? 'border-[#E3B7AE] bg-[#FFF8F6] text-[#B44A3A]' : 'border-[#1F8A5B]/40 bg-[#F1F7F3] text-[#1F8A5B]'"
                      :disabled="productBusy === p.id"
                      @click="toggleOnSale(p)"
                    >
                      {{ p.onSale ? '下架' : '上架' }}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <p class="px-1 text-[10.5px] leading-5 text-[#8B978E]">
            售价支持 ¥0.01–¥9999.99（最多两位小数），库存必须是 0–9999 的整数。修改后立即生效；历史订单里的商品名称与价格是下单时的快照，不受影响。下架后首页不再显示该商品。
          </p>
        </div>
      </template>
    </div>

    <!-- 复制兜底 -->
    <div
      v-if="copyModal"
      class="modal-backdrop"
      role="dialog"
      aria-modal="true"
      @click.self="closeCopyModal"
    >
      <div class="modal-panel">
        <p class="eyebrow !text-[9.5px]">RECONCILE TEXT</p>
        <h3 class="mt-2 font-display text-[20px] text-[#143B2A]">手动复制对账文本</h3>
        <p class="mt-2 rounded-2xl bg-[#FBF4EB] border border-[#F1DFCF] px-3 py-2.5 text-[11.5px] leading-5 text-[#76513A]">
          已全选，请按 Ctrl+C 或长按复制
        </p>
        <textarea
          ref="copyArea"
          :value="reconcileText"
          readonly
          rows="10"
          class="field-input mt-3 !text-[11px] !leading-5 font-mono resize-none"
          @focus="selectAll"
        ></textarea>
        <div class="mt-4 flex gap-2.5">
          <button type="button" class="btn-outline flex-1" @click="selectAll">重新全选</button>
          <button type="button" class="btn-primary flex-1" @click="closeCopyModal">关闭</button>
        </div>
      </div>
    </div>

    <ConfirmDialog
      :visible="!!pendingCancel"
      title="取消这张订单？"
      :description="
        pendingCancel ? `${pendingCancel.buyerName} 的订单，取消后库存会退回且无法恢复。` : ''
      "
      confirm-text="确认取消"
      danger
      @confirm="confirmCancel"
      @cancel="pendingCancel = null"
    />
  </div>
</template>
