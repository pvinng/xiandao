<script setup>
import { ref, reactive, computed, onMounted, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import { LogOut, RefreshCw, Copy, ChevronRight, Minus, Plus } from '@lucide/vue'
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
import { STOCK_MAX, STOCK_MIN } from '../data/models'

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

// 商品管理（团长）：库存草稿与操作中的商品 ID
const products = ref([])
const stockDraft = reactive({})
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

/** 商品管理：读取全部商品（含已下架），并把库存草稿重置为当前值 */
async function loadProducts() {
  try {
    const list = await repository.listProducts({ includeOffShelf: true })
    products.value = list
    Object.keys(stockDraft).forEach((key) => delete stockDraft[key])
    list.forEach((p) => {
      stockDraft[p.id] = String(p.stock)
    })
  } catch (err) {
    show(err.message || '商品加载失败', 'error')
  }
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

async function saveStock(product) {
  if (productBusy.value) return
  const value = parseStock(stockDraft[product.id])
  if (value === null) {
    show(`库存必须是 ${STOCK_MIN}–${STOCK_MAX} 之间的整数`, 'error')
    stockDraft[product.id] = String(product.stock)
    return
  }
  if (value === product.stock) {
    show('库存没有变化', 'info')
    return
  }
  productBusy.value = product.id
  try {
    await repository.setProductStock(product.id, value)
    await loadProducts()
    show(`「${product.name}」库存已改为 ${value}`, 'success')
  } catch (err) {
    show(err.message || '库存更新失败', 'error')
    stockDraft[product.id] = String(product.stock)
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
  <AppHeader title="团长订单" :subtitle="batch ? batch.title : ''">
    <template #right>
      <button
        type="button"
        class="shrink-0 inline-flex items-center gap-1 px-1 py-1 text-[12px] text-gray-400 hover:text-gray-600"
        @click="logout"
      >
        <LogOut :size="13" />
        <span>退出</span>
      </button>
    </template>
  </AppHeader>

  <div v-if="loading" class="py-16 text-center text-[13px] text-gray-400">加载中…</div>

  <div v-else class="p-3 space-y-2.5 lg:p-0 lg:pt-4 lg:space-y-4">
    <!-- 概览 -->
    <div class="grid grid-cols-3 gap-2 lg:gap-4">
      <div class="rounded-[20px] bg-white p-2.5 lg:p-4 lg:text-left text-center">
        <p class="text-[11px] lg:text-[12px] text-gray-400">有效订单</p>
        <p class="mt-0.5 lg:mt-1 text-[16px] lg:text-[26px] font-semibold tabular-nums text-gray-900">
          {{ total.orderCount }}
        </p>
      </div>
      <div class="rounded-[20px] bg-white p-2.5 lg:p-4 lg:text-left text-center">
        <p class="text-[11px] lg:text-[12px] text-gray-400">商品总份数</p>
        <p class="mt-0.5 lg:mt-1 text-[16px] lg:text-[26px] font-semibold tabular-nums text-gray-900">{{ total.qty }}</p>
      </div>
      <div class="rounded-[20px] bg-white p-2.5 lg:p-4 lg:text-left text-center">
        <p class="text-[11px] lg:text-[12px] text-gray-400">合计金额</p>
        <p class="mt-0.5 lg:mt-1 text-[16px] lg:text-[26px] font-semibold tabular-nums text-[#E8662A]">
          ¥{{ yuan(total.amount) }}
        </p>
      </div>
    </div>

    <p class="px-1 text-[11px] text-gray-400">
      以上为有效订单，不含已取消订单{{ total.cancelledCount > 0 ? `（${total.cancelledCount} 单）` : '' }}。
    </p>

    <!-- 一键复制对账文本 -->
    <div class="rounded-[20px] bg-white p-3 lg:p-4">
      <button
        type="button"
        class="w-full py-2.5 rounded-[14px] bg-green-600 text-white text-[14px] font-medium inline-flex items-center justify-center gap-1.5"
        @click="copyText"
      >
        <Copy :size="15" />
        <span>一键复制对账文本</span>
      </button>
      <div class="mt-2 flex items-center justify-between">
        <button
          type="button"
          class="text-[12px] text-gray-500 hover:text-gray-700"
          @click="showPreview = !showPreview"
        >
          {{ showPreview ? '收起文本预览' : '查看文本预览' }}
        </button>
        <button
          type="button"
          class="inline-flex items-center gap-1 text-[12px] text-gray-400 hover:text-gray-600"
          :disabled="refreshing"
          @click="load(true)"
        >
          <RefreshCw :size="13" />
          <span>{{ refreshing ? '刷新中…' : '刷新' }}</span>
        </button>
      </div>
      <pre
        v-if="showPreview"
        class="mt-2 max-h-64 overflow-auto rounded-lg bg-gray-50 p-2.5 text-[11px] leading-5 whitespace-pre-wrap break-all text-gray-600"
      >{{ reconcileText }}</pre>
    </div>

    <!-- 面板切换 -->
    <div class="grid grid-cols-4 gap-1 rounded-[20px] bg-white p-1 lg:p-1.5">
      <button
        v-for="item in TABS"
        :key="item.key"
        type="button"
        class="py-2 lg:py-2.5 rounded-[14px] text-[13px] lg:text-[14px] transition-colors"
        :class="tab === item.key ? 'bg-green-600 text-white' : 'text-gray-600'"
        @click="tab = item.key"
      >
        {{ item.label }}
      </button>
    </div>

    <!-- 按拼团筛选 -->
    <div
      v-if="groups.length > 1"
      class="flex items-center gap-1.5 overflow-x-auto rounded-[16px] bg-white px-2.5 py-2"
    >
      <span class="shrink-0 text-[11px] text-gray-400">按拼团</span>
      <button
        type="button"
        class="shrink-0 h-7 px-2.5 rounded-full text-[11px] border transition-colors"
        :class="
          groupFilter === 'all'
            ? 'bg-[#173D2B] border-[#173D2B] text-white'
            : 'bg-white border-gray-200 text-gray-500'
        "
        @click="groupFilter = 'all'"
      >
        全部拼团
      </button>
      <button
        v-for="g in groups"
        :key="g.id"
        type="button"
        class="shrink-0 h-7 px-2.5 rounded-full text-[11px] border transition-colors"
        :class="
          groupFilter === g.id
            ? 'bg-[#173D2B] border-[#173D2B] text-white'
            : 'bg-white border-gray-200 text-gray-500'
        "
        @click="groupFilter = g.id"
      >
        {{ g.code }} · {{ g.title }}
      </button>
    </div>

    <!-- 订单列表 -->
    <template v-if="tab === 'orders'">
      <div class="flex gap-1.5 overflow-x-auto pb-0.5">
        <button
          v-for="f in FILTERS"
          :key="f.key"
          type="button"
          class="shrink-0 px-3 py-1.5 rounded-full text-[12px] border"
          :class="
            filter === f.key
              ? 'bg-green-600 border-green-600 text-white'
              : 'bg-white border-gray-200 text-gray-600'
          "
          @click="filter = f.key"
        >
          {{ f.label }} {{ counts[f.key] }}
        </button>
      </div>

      <div v-if="!orders.length" class="rounded-[20px] bg-white">
        <EmptyState text="还没有订单" hint="同学下单后这里会实时出现" />
      </div>

      <div v-else-if="!filtered.length" class="rounded-[20px] bg-white">
        <EmptyState text="该状态下没有订单" hint="换个筛选条件看看" />
      </div>

      <div v-else class="space-y-2.5 lg:grid lg:grid-cols-2 lg:gap-4 lg:space-y-0">
        <div v-for="order in filtered" :key="order.orderNo" class="rounded-[20px] bg-white p-3.5 lg:p-4">
          <div class="flex items-center justify-between gap-2">
            <button
              type="button"
              class="min-w-0 inline-flex items-center gap-1 text-[12px] text-gray-500 hover:text-gray-700"
              @click="router.push(`/orders/${order.orderNo}`)"
            >
              <span class="truncate">{{ order.orderNo }}</span>
              <ChevronRight :size="13" class="shrink-0 text-gray-300" />
            </button>
            <OrderStatusTag :status="order.status" />
          </div>

          <p class="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-gray-400">
            <span>{{ formatDateTime(order.createdAt) }}</span>
            <span
              v-if="groupLabel(order)"
              class="inline-flex items-center rounded-full bg-[#E6F0EA] px-2 py-0.5 text-[11px] font-mono text-[#1F8A5B]"
            >
              {{ groupLabel(order) }}
            </span>
          </p>
          <p class="mt-2 text-[13px] text-gray-900">
            {{ order.buyerName }}｜{{ order.dorm }}｜{{ order.buyerPhone }}
          </p>

          <div class="mt-2 space-y-1 text-[12px] text-gray-600">
            <div
              v-for="it in order.items"
              :key="it.productId"
              class="flex items-center justify-between gap-2"
            >
              <span class="min-w-0 truncate">{{ it.name }} · {{ it.unit }}</span>
              <span class="shrink-0">× {{ it.qty }}</span>
              <span class="shrink-0 w-16 text-right tabular-nums text-[#E8662A]">¥{{ yuan(it.subtotal) }}</span>
            </div>
          </div>

          <p v-if="order.remark" class="mt-1.5 text-[12px] text-gray-500">备注：{{ order.remark }}</p>

          <div class="mt-2.5 pt-2.5 border-t border-gray-100 flex items-center justify-between">
            <span class="text-[12px] text-gray-500">总金额</span>
            <PriceTag :value="order.totalAmount" />
          </div>

          <div v-if="actionsOf(order).length" class="mt-2.5 flex gap-2">
            <button
              v-for="next in actionsOf(order)"
              :key="next"
              type="button"
              class="flex-1 py-2 rounded-[14px] text-[13px] disabled:opacity-50"
              :class="
                next === ORDER_STATUS.CANCELLED
                  ? 'border border-red-200 bg-white text-red-600'
                  : 'bg-green-600 text-white'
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
      <div v-if="!byProduct.length" class="rounded-[20px] bg-white">
        <EmptyState text="暂无订单" hint="下单后这里会按商品汇总" />
      </div>
      <div v-else class="rounded-[20px] bg-white p-3.5">
        <div
          class="grid grid-cols-[1fr_56px_56px_84px] gap-2 pb-2 border-b border-gray-100 text-[12px] text-gray-400"
        >
          <span>商品</span>
          <span class="text-right">有效份数</span>
          <span class="text-right">已取消</span>
          <span class="text-right">有效金额</span>
        </div>
        <div
          v-for="row in byProduct"
          :key="row.productId"
          class="grid grid-cols-[1fr_56px_56px_84px] gap-2 py-2.5 border-b border-gray-50 last:border-0 text-[13px]"
        >
          <span class="min-w-0 truncate text-gray-800">
            {{ row.name }}<span class="text-gray-400"> · {{ row.unit }}</span>
          </span>
          <span class="text-right tabular-nums text-gray-600">{{ row.qty }} 份</span>
          <span
            class="text-right tabular-nums"
            :class="row.cancelledQty > 0 ? 'text-gray-500' : 'text-gray-300'"
          >
            {{ row.cancelledQty }} 份
          </span>
          <span class="text-right tabular-nums text-[#E8662A]">¥{{ yuan(row.amount) }}</span>
        </div>
        <div
          class="grid grid-cols-[1fr_56px_56px_84px] gap-2 pt-2.5 text-[13px] font-medium text-gray-900"
        >
          <span>合计</span>
          <span class="text-right tabular-nums">{{ total.qty }} 份</span>
          <span class="text-right tabular-nums text-gray-500">{{ total.cancelledQty }} 份</span>
          <span class="text-right tabular-nums text-[#E8662A]">¥{{ yuan(total.amount) }}</span>
        </div>
        <p v-if="total.cancelledQty > 0" class="mt-2 pt-2 border-t border-gray-100 text-[12px] text-gray-500">
          已取消合计 {{ total.cancelledQty }} 份，¥{{ yuan(total.cancelledAmount) }}，不计入应收。
        </p>
      </div>
    </template>

    <!-- 按人汇总 -->
    <template v-else-if="tab === 'buyers'">
      <div v-if="!byBuyer.length" class="rounded-[20px] bg-white">
        <EmptyState text="暂无订单" hint="下单后这里会按同学汇总" />
      </div>
      <div v-else class="space-y-2.5 lg:grid lg:grid-cols-2 lg:gap-4 lg:space-y-0">
        <div v-for="buyer in byBuyer" :key="buyer.key" class="rounded-[20px] bg-white p-3.5 lg:p-4">
          <div class="flex items-start justify-between gap-2">
            <div class="min-w-0">
              <p class="text-[14px] font-medium text-gray-900 truncate">{{ buyer.buyerName }}</p>
              <p class="text-[12px] text-gray-500 truncate">{{ buyer.dorm }}｜{{ buyer.buyerPhone }}</p>
            </div>
            <div class="shrink-0 text-right">
              <p class="text-[11px] text-gray-400">应付</p>
              <PriceTag :value="buyer.totalAmount" />
            </div>
          </div>

          <div v-if="buyer.items.length" class="mt-2 space-y-1 text-[12px] text-gray-600">
            <div
              v-for="it in buyer.items"
              :key="it.productId"
              class="flex items-center justify-between gap-2"
            >
              <span class="min-w-0 truncate">{{ it.name }} · {{ it.unit }}</span>
              <span class="shrink-0">× {{ it.qty }}</span>
              <span class="shrink-0 w-16 text-right tabular-nums text-[#E8662A]">¥{{ yuan(it.amount) }}</span>
            </div>
          </div>

          <p v-if="buyer.remarks.length" class="mt-1.5 text-[12px] text-gray-500">
            备注：{{ buyer.remarks.join('；') }}
          </p>
          <p v-if="buyer.orderCount" class="mt-2 text-[11px] text-gray-400 break-all">
            有效 {{ buyer.orderCount }} 单：{{ buyer.orderNos.join('、') }}
          </p>
          <p v-else class="mt-2 text-[11px] text-gray-400">无有效订单</p>

          <div
            v-if="buyer.cancelledOrders.length"
            class="mt-2 pt-2 border-t border-gray-100"
          >
            <p class="text-[12px] text-gray-600">
              已取消 {{ buyer.cancelledOrders.length }} 单 / {{ buyer.cancelledQty }} 份，¥{{
                yuan(buyer.cancelledAmount)
              }}
            </p>
            <p class="text-[11px] text-gray-400">已取消，不计入应收</p>
            <ul class="mt-1 space-y-1">
              <li
                v-for="c in buyer.cancelledOrders"
                :key="c.orderNo"
                class="text-[11px] text-gray-400 break-all"
              >
                {{ c.orderNo }}｜{{ cancelledText(c) }}
              </li>
            </ul>
          </div>
        </div>
      </div>
    </template>

    <!-- 商品管理 -->
    <template v-else>
      <div v-if="!products.length" class="rounded-[20px] bg-white">
        <EmptyState text="还没有商品" hint="商品由后台初始化后显示在这里" />
      </div>

      <div v-else class="space-y-2.5">
        <div class="space-y-2.5 lg:grid lg:grid-cols-3 lg:gap-4 lg:space-y-0">
        <div v-for="p in products" :key="p.id" class="rounded-[20px] bg-white p-3.5 lg:p-4">
          <div class="flex gap-3">
            <img
              :src="resolveImage(p.image)"
              :alt="p.name"
              class="w-14 h-14 rounded-lg object-cover bg-gray-100 shrink-0"
            />
            <div class="flex-1 min-w-0">
              <div class="flex items-start justify-between gap-2">
                <p class="text-[15px] font-bold text-gray-900 truncate">{{ p.name }}</p>
                <span
                  class="shrink-0 px-2 py-0.5 rounded text-[11px]"
                  :class="p.onSale ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-500'"
                >
                  {{ p.onSale ? '在售' : '已下架' }}
                </span>
              </div>
              <p class="mt-0.5 text-[12px] text-[#7A837C] truncate">{{ p.origin }} · {{ p.unit }}</p>
              <div class="mt-1">
                <PriceTag :value="p.price" />
              </div>
            </div>
          </div>

          <div class="mt-3 pt-3 border-t border-gray-100 flex flex-wrap items-center justify-between gap-2">
            <div class="flex items-center gap-1.5">
              <span class="text-[12px] text-gray-500">库存</span>
              <button
                type="button"
                class="w-8 h-8 rounded-[14px] border border-gray-200 flex items-center justify-center text-gray-600 disabled:opacity-50"
                aria-label="减少库存"
                :disabled="productBusy === p.id"
                @click="stepStock(p, -1)"
              >
                <Minus :size="14" />
              </button>
              <input
                v-model="stockDraft[p.id]"
                type="text"
                inputmode="numeric"
                maxlength="4"
                class="w-16 h-8 px-2 rounded-[12px] border border-gray-200 text-center text-[14px] tabular-nums outline-none focus:border-green-500"
                :aria-label="`${p.name} 库存`"
              />
              <button
                type="button"
                class="w-8 h-8 rounded-[14px] border border-gray-200 flex items-center justify-center text-gray-600 disabled:opacity-50"
                aria-label="增加库存"
                :disabled="productBusy === p.id"
                @click="stepStock(p, 1)"
              >
                <Plus :size="14" />
              </button>
            </div>

            <div class="flex items-center gap-2">
              <button
                type="button"
                class="px-3 py-2 rounded-[14px] bg-green-600 text-white text-[13px] disabled:opacity-50"
                :disabled="productBusy === p.id"
                @click="saveStock(p)"
              >
                保存库存
              </button>
              <button
                type="button"
                class="px-3 py-2 rounded-[14px] border text-[13px] disabled:opacity-50"
                :class="p.onSale ? 'border-red-200 text-red-600' : 'border-green-600 text-green-600'"
                :disabled="productBusy === p.id"
                @click="toggleOnSale(p)"
              >
                {{ p.onSale ? '下架' : '上架' }}
              </button>
            </div>
          </div>
        </div>
        </div>

        <p class="px-1 text-[11px] leading-4 text-gray-400">
          库存必须是 0–9999 的整数。下架后首页不再显示该商品；历史订单里的商品名称与价格是下单时的快照，不受影响。
        </p>
      </div>
    </template>
  </div>

  <!-- 复制兜底：自动复制失败时弹出，文本已全选 -->
  <div
    v-if="copyModal"
    class="fixed inset-0 z-50 bg-black/40 flex items-center justify-center px-4"
    role="dialog"
    aria-modal="true"
    @click.self="closeCopyModal"
  >
    <div class="w-full max-w-[420px] rounded-[20px] bg-white p-4">
      <h3 class="text-[15px] font-medium text-gray-900">手动复制对账文本</h3>
      <p class="mt-2 rounded-lg bg-amber-50 border border-amber-200 px-2.5 py-2 text-[12px] leading-5 text-amber-800">
        已全选，请按 Ctrl+C 或长按复制
      </p>
      <textarea
        ref="copyArea"
        :value="reconcileText"
        readonly
        rows="10"
        class="mt-2 w-full rounded-lg border border-gray-200 p-2.5 text-[11px] leading-5 text-gray-700 outline-none"
        @focus="selectAll"
      ></textarea>
      <div class="mt-3 flex gap-2">
        <button
          type="button"
          class="flex-1 py-2 rounded-[14px] border border-gray-200 text-[13px] text-gray-600"
          @click="selectAll"
        >
          重新全选
        </button>
        <button
          type="button"
          class="flex-1 py-2 rounded-[14px] bg-green-600 text-white text-[13px]"
          @click="closeCopyModal"
        >
          关闭
        </button>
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
</template>
