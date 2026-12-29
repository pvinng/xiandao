<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { Trash2 } from '@lucide/vue'
import AppHeader from '../components/AppHeader.vue'
import EmptyState from '../components/EmptyState.vue'
import PriceTag from '../components/PriceTag.vue'
import Stepper from '../components/Stepper.vue'
import ConfirmDialog from '../components/ConfirmDialog.vue'
import { useCart } from '../composables/useCart'
import { useToast } from '../composables/useToast'
import { repository } from '../data'
import { resolveImage } from '../utils/format'

const router = useRouter()
const { items, count, totalAmount, setQty, remove, clear } = useCart()
const { show } = useToast()

const loading = ref(true)
const productMap = ref({})
const closed = ref(false)
const askClear = ref(false)

async function load() {
  loading.value = true
  try {
    const [products, batch] = await Promise.all([
      repository.listProducts({ includeOffShelf: true }),
      repository.getBatch()
    ])
    productMap.value = Object.fromEntries(products.map((p) => [p.id, p]))
    closed.value = !batch || batch.status !== 'open' || Date.now() >= batch.cutoffAt
  } catch (err) {
    show(err.message || '加载失败，请刷新重试', 'error')
  } finally {
    loading.value = false
  }
}

// 购物车行 + 实时库存核对
const rows = computed(() =>
  items.map((it) => {
    const product = productMap.value[it.productId]
    const offShelf = !product || product.onSale === false
    const stock = product ? product.stock : 0
    const over = !offShelf && it.qty > stock
    return {
      ...it,
      offShelf,
      stock,
      over,
      blocked: offShelf || over,
      max: offShelf ? it.qty : Math.max(stock, 1)
    }
  })
)

const blockedCount = computed(() => rows.value.filter((r) => r.blocked).length)
const canCheckout = computed(() => rows.value.length > 0 && !closed.value && blockedCount.value === 0)

const blockedHint = computed(() => {
  if (closed.value) return '本期已截单，暂时无法结算'
  if (blockedCount.value > 0) return '请先处理上面标红的商品'
  return ''
})

function onQtyChange(row, next) {
  if (next <= 0) {
    remove(row.productId)
    return
  }
  if (!row.offShelf && next > row.stock) {
    show(`「${row.name}」库存仅剩 ${row.stock} 份`, 'error')
    return
  }
  setQty(row.productId, next)
}

function confirmClear() {
  clear()
  askClear.value = false
  show('购物车已清空', 'info', 1200)
}

function goCheckout() {
  if (!canCheckout.value) return
  router.push('/checkout')
}

onMounted(load)
</script>

<template>
  <AppHeader title="购物车" :subtitle="count ? `共 ${count} 件` : ''">
    <template #right>
      <button
        v-if="rows.length"
        type="button"
        class="shrink-0 px-1 py-1 text-[12px] text-gray-400 hover:text-gray-600"
        @click="askClear = true"
      >
        清空
      </button>
    </template>
  </AppHeader>

  <div v-if="loading" class="py-16 text-center text-[13px] text-gray-400">加载中…</div>

  <div v-else-if="!rows.length" class="px-3 pt-3 lg:px-0 lg:pt-10 lg:max-w-[560px] lg:mx-auto lg:pb-12">
    <EmptyState text="购物车是空的" hint="去首页挑点水果吧">
      <button
        type="button"
        class="px-4 py-2 rounded-[14px] bg-green-600 text-white text-[13px]"
        @click="router.push('/')"
      >
        去逛逛
      </button>
    </EmptyState>
  </div>

  <div
    v-else
    class="p-3 space-y-2.5 lg:p-0 lg:pt-4 lg:grid lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-6 lg:items-start"
  >
    <div class="space-y-2.5">
      <div
        v-if="closed"
        class="px-3 py-2.5 rounded-lg bg-amber-50 border border-amber-200 text-[12px] leading-5 text-amber-800"
      >
        本期已截单，购物车里的商品暂时无法结算，可以先留着等下一期。
      </div>

      <div
        v-for="row in rows"
        :key="row.productId"
        class="bg-white rounded-[20px] p-3 lg:p-4 flex gap-3 lg:gap-4"
      >
        <img
          :src="resolveImage(row.image)"
          :alt="row.name"
          class="w-16 h-16 lg:w-24 lg:h-24 rounded-lg lg:rounded-xl object-cover bg-gray-100 shrink-0"
        />
        <div class="flex-1 min-w-0">
          <div class="flex items-start justify-between gap-2">
            <p class="text-[14px] lg:text-[16px] font-medium text-gray-900 truncate">{{ row.name }}</p>
            <button
              type="button"
              class="p-1 -mr-1 text-gray-400 hover:text-red-500"
              :aria-label="`删除 ${row.name}`"
              @click="remove(row.productId)"
            >
              <Trash2 :size="15" />
            </button>
          </div>
          <p class="text-[12px] lg:text-[13px] text-gray-500">{{ row.unit }}</p>

          <div class="mt-2 lg:mt-3 flex items-center justify-between gap-2">
            <PriceTag :value="row.price" />
            <Stepper
              :model-value="row.qty"
              :min="0"
              :max="row.max"
              @update:model-value="(next) => onQtyChange(row, next)"
            />
          </div>

          <p v-if="row.offShelf" class="mt-1.5 text-[11px] text-red-600">该商品已下架，请删除</p>
          <p v-else-if="row.over" class="mt-1.5 text-[11px] text-red-600">
            库存仅剩 {{ row.stock }} 份，请调少数量
          </p>
        </div>
      </div>
    </div>

    <div class="bg-white rounded-[20px] p-3.5 lg:p-5 lg:sticky lg:top-36">
      <p class="hidden lg:block text-[14px] font-medium text-gray-900 lg:mb-4">结算清单</p>
      <div class="flex items-center justify-between lg:pt-1">
        <span class="text-[13px] text-gray-500">共 {{ count }} 件，合计</span>
        <PriceTag :value="totalAmount" size="lg" />
      </div>
      <button
        type="button"
        class="mt-3 w-full py-2.5 lg:py-3 rounded-[14px] bg-green-600 text-white text-[14px] font-medium disabled:bg-gray-200 disabled:text-gray-400 hover:bg-[#17744C] transition-colors"
        :disabled="!canCheckout"
        @click="goCheckout"
      >
        去结算
      </button>
      <p v-if="blockedHint" class="mt-2 text-center text-[11px] text-gray-400">{{ blockedHint }}</p>
      <p class="hidden lg:block mt-3 pt-3 border-t border-gray-100 text-[12px] leading-5 text-gray-400">
        下单后到宿舍楼下自提点取货，取货时出示订单号即可。
      </p>
    </div>
  </div>

  <ConfirmDialog
    :visible="askClear"
    title="清空购物车？"
    description="清空后需要重新挑选商品。"
    confirm-text="清空"
    danger
    @confirm="confirmClear"
    @cancel="askClear = false"
  />
</template>
