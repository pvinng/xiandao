<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ChevronRight } from '@lucide/vue'
import AppHeader from '../components/AppHeader.vue'
import EmptyState from '../components/EmptyState.vue'
import PriceTag from '../components/PriceTag.vue'
import OrderStatusTag from '../components/OrderStatusTag.vue'
import { repository } from '../data'
import { useUser } from '../composables/useUser'
import { useToast } from '../composables/useToast'
import { formatDateTime } from '../utils/format'

const router = useRouter()
const { buyer } = useUser()
const { show } = useToast()

const loading = ref(true)
const orders = ref([])

async function load() {
  loading.value = true
  try {
    // 没有手机号说明还没下过单
    orders.value = buyer.value.phone
      ? await repository.listOrders({ buyerPhone: buyer.value.phone })
      : []
  } catch (err) {
    show(err.message || '订单加载失败', 'error')
    orders.value = []
  } finally {
    loading.value = false
  }
}

function summarize(order) {
  const first = order.items[0]
  if (!first) return ''
  const rest = order.items.length - 1
  return rest > 0 ? `${first.name} 等 ${order.items.length} 种` : `${first.name} × ${first.qty}`
}

onMounted(load)
</script>

<template>
  <div class="page-rise">
    <AppHeader title="我的订单" :subtitle="orders.length ? `共 ${orders.length} 单 · 按时间倒序` : ''" />

    <div v-if="loading" class="py-24 flex flex-col items-center gap-3 text-[12px] text-[#8B978E]">
      <span class="w-7 h-7 rounded-full border-2 border-[#DDE7DF] border-t-[#1F8A5B] animate-spin"></span>
      加载中…
    </div>

    <div v-else-if="!orders.length" class="px-3 pt-4 lg:px-0 lg:pt-10 lg:max-w-[620px] lg:mx-auto lg:pb-12">
      <div class="paper-card">
        <EmptyState text="还没有订单" hint="下单后可以在这里查看订单和取货信息">
          <button type="button" class="btn-primary h-10 !min-h-[40px] !px-6 text-[13px]" @click="router.push('/')">去逛逛</button>
        </EmptyState>
      </div>
    </div>

    <div
      v-else
      class="px-3 pt-4 pb-4 space-y-3 lg:px-0 lg:pt-6 lg:pb-12 lg:grid lg:grid-cols-2 lg:gap-4 lg:space-y-0"
    >
      <button
        v-for="order in orders"
        :key="order.orderNo"
        type="button"
        class="group w-full text-left rounded-[24px] bg-[#FFFDF8] border border-[#143B2A]/10 p-4 lg:p-5 shadow-[0_14px_34px_-26px_rgba(20,59,42,0.3)] hover:-translate-y-0.5 hover:shadow-[0_22px_44px_-26px_rgba(20,59,42,0.38)] hover:border-[#1F8A5B]/25"
        @click="router.push(`/orders/${order.orderNo}`)"
      >
        <div class="flex items-center justify-between gap-2">
          <span class="font-mono text-[10.5px] tracking-[0.03em] text-[#8B978E] truncate">{{ order.orderNo }}</span>
          <OrderStatusTag :status="order.status" />
        </div>

        <p class="mt-3 font-display text-[18px] leading-snug text-[#143B2A] truncate lg:text-[20px]">
          {{ summarize(order) }}
        </p>

        <div class="mt-3 pt-3 border-t border-[#143B2A]/8 flex items-center justify-between gap-2">
          <span class="text-[11.5px] text-[#8B978E]">{{ formatDateTime(order.createdAt) }}</span>
          <span class="inline-flex items-center gap-1.5">
            <PriceTag :value="order.totalAmount" />
            <span class="w-6 h-6 rounded-full bg-[#F4F0E7] flex items-center justify-center text-[#7B877F] group-hover:bg-[#E8F0E9] group-hover:text-[#1F8A5B]">
              <ChevronRight :size="14" />
            </span>
          </span>
        </div>
      </button>
    </div>
  </div>
</template>
