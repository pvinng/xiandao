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
const { items, count, totalAmount, setQty, remove, clear, syncFromProducts } = useCart()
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
    const map = Object.fromEntries(products.map((p) => [p.id, p]))
    productMap.value = map
    syncFromProducts(map)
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
  <div class="page-rise">
    <AppHeader title="购物车" :subtitle="count ? `共 ${count} 件 · 待结算` : '挑点当季鲜果'">
      <template #right>
        <button
          v-if="rows.length"
          type="button"
          class="shrink-0 h-8 px-3 rounded-full border border-[#143B2A]/10 bg-[#FFFDF8] text-[11.5px] text-[#8B978E] hover:text-[#B44A3A] hover:border-[#E3B7AE]"
          @click="askClear = true"
        >
          清空
        </button>
      </template>
    </AppHeader>

    <div v-if="loading" class="py-24 flex flex-col items-center gap-3 text-[12px] text-[#8B978E]">
      <span class="w-7 h-7 rounded-full border-2 border-[#DDE7DF] border-t-[#1F8A5B] animate-spin"></span>
      加载中…
    </div>

    <div v-else-if="!rows.length" class="px-3 pt-4 lg:px-0 lg:pt-10 lg:max-w-[620px] lg:mx-auto lg:pb-12">
      <div class="paper-card">
        <EmptyState text="购物车是空的" hint="去首页挑点水果吧">
          <button type="button" class="btn-primary h-10 !min-h-[40px] !px-6 text-[13px]" @click="router.push('/')">去逛逛</button>
        </EmptyState>
      </div>
    </div>

    <div
      v-else
      class="px-3 pt-4 pb-4 space-y-3 lg:px-0 lg:pt-6 lg:pb-12 lg:grid lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-6 lg:items-start lg:space-y-0"
    >
      <div class="space-y-3">
        <div
          v-if="closed"
          class="px-4 py-3 rounded-2xl bg-[#FBF4EB] border border-[#F1DFCF] text-[12px] leading-5 text-[#76513A]"
        >
          本期已截单，购物车里的商品暂时无法结算，可以先留着等下一期。
        </div>

        <div
          v-for="row in rows"
          :key="row.productId"
          class="rounded-[24px] bg-[#FFFDF8] border border-[#143B2A]/10 p-3.5 lg:p-4 flex gap-3.5 lg:gap-4 shadow-[0_14px_34px_-28px_rgba(20,59,42,0.3)]"
        >
          <img
            :src="resolveImage(row.image)"
            :alt="row.name"
            class="w-[78px] h-[78px] lg:w-24 lg:h-24 rounded-[18px] object-cover bg-[#F3F0E8] shrink-0"
          />
          <div class="flex-1 min-w-0">
            <div class="flex items-start justify-between gap-2">
              <div class="min-w-0">
                <p class="font-display text-[17px] leading-snug lg:text-[18px] text-[#143B2A] truncate">{{ row.name }}</p>
                <p class="mt-0.5 text-[11.5px] text-[#8B978E]">{{ row.unit }}</p>
              </div>
              <button
                type="button"
                class="shrink-0 w-7 h-7 rounded-full bg-[#F6F2E9] flex items-center justify-center text-[#8B978E] hover:text-[#B44A3A] hover:bg-[#FBEEE9]"
                :aria-label="`删除 ${row.name}`"
                @click="remove(row.productId)"
              >
                <Trash2 :size="13.5" />
              </button>
            </div>

            <div class="mt-3 flex items-center justify-between gap-2">
              <PriceTag :value="row.price" />
              <Stepper
                :model-value="row.qty"
                :min="0"
                :max="row.max"
                @update:model-value="(next) => onQtyChange(row, next)"
              />
            </div>

            <p v-if="row.offShelf" class="mt-2 text-[11px] text-[#B44A3A]">该商品已下架，请删除</p>
            <p v-else-if="row.over" class="mt-2 text-[11px] text-[#B44A3A]">
              库存仅剩 {{ row.stock }} 份，请调少数量
            </p>
          </div>
        </div>
      </div>

      <div class="rounded-[26px] bg-[#FFFDF8] border border-[#143B2A]/10 p-5 lg:p-6 shadow-[0_18px_46px_-30px_rgba(20,59,42,0.36)] lg:sticky lg:top-[190px]">
        <p class="eyebrow !text-[9.5px]">ORDER SUMMARY</p>
        <p class="mt-2 font-display text-[20px] text-[#143B2A]">结算清单</p>

        <div class="mt-4 space-y-2.5 text-[12.5px] text-[#5C6A61]">
          <div class="flex items-center justify-between">
            <span>商品件数</span>
            <span class="tabular-nums text-[#143B2A]">{{ count }} 件</span>
          </div>
          <div class="flex items-center justify-between">
            <span>取货方式</span>
            <span class="text-[#143B2A]">楼下自提点自提</span>
          </div>
        </div>

        <div class="receipt-rule my-4"></div>

        <div class="flex items-center justify-between">
          <span class="text-[12px] text-[#7B877F]">合计</span>
          <PriceTag :value="totalAmount" size="lg" />
        </div>

        <button
          type="button"
          class="mt-4 w-full h-12 rounded-full bg-[#173D2B] text-white text-[14px] font-semibold hover:bg-[#1F8A5B] disabled:bg-[#E3E7E2] disabled:text-[#98A39B] shadow-[0_16px_30px_-18px_rgba(20,59,42,0.8)] disabled:shadow-none"
          :disabled="!canCheckout"
          @click="goCheckout"
        >
          去结算
        </button>
        <p v-if="blockedHint" class="mt-2.5 text-center text-[11px] text-[#B44A3A]">{{ blockedHint }}</p>
        <p class="mt-3.5 pt-3.5 border-t border-[#143B2A]/8 text-[11px] leading-5 text-[#8B978E]">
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
  </div>
</template>
