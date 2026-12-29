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
  <AppHeader title="我的订单" :subtitle="orders.length ? `共 ${orders.length} 单` : ''" />

  <div v-if="loading" class="py-16 text-center text-[13px] text-gray-400">加载中…</div>

  <div v-else-if="!orders.length" class="px-3 pt-3 lg:px-0 lg:pt-10 lg:max-w-[560px] lg:mx-auto lg:pb-12">
    <EmptyState text="还没有订单" hint="下单后可以在这里查看订单和取货信息">
      <button
        type="button"
        class="px-4 py-2 rounded-[14px] bg-green-600 text-white text-[13px]"
        @click="router.push('/')"
      >
        去逛逛
      </button>
    </EmptyState>
  </div>

  <div v-else class="p-3 space-y-2.5 lg:p-0 lg:pt-4 lg:grid lg:grid-cols-2 lg:gap-4 lg:space-y-0">
    <button
      v-for="order in orders"
      :key="order.orderNo"
      type="button"
      class="w-full text-left rounded-[20px] bg-white p-3.5 lg:p-5 hover:shadow-[0_6px_20px_rgba(23,61,43,0.08)] transition-shadow"
      @click="router.push(`/orders/${order.orderNo}`)"
    >
      <div class="flex items-center justify-between gap-2">
        <span class="text-[12px] text-gray-500 truncate">{{ order.orderNo }}</span>
        <OrderStatusTag :status="order.status" />
      </div>

      <p class="mt-2 lg:mt-3 text-[14px] lg:text-[16px] text-gray-900 truncate">{{ summarize(order) }}</p>

      <div class="mt-2 flex items-center justify-between">
        <span class="text-[12px] text-gray-400">{{ formatDateTime(order.createdAt) }}</span>
        <span class="inline-flex items-center gap-1">
          <PriceTag :value="order.totalAmount" />
          <ChevronRight :size="15" class="text-gray-300" />
        </span>
      </div>
    </button>
  </div>
</template>
