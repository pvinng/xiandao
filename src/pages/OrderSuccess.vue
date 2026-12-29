<script setup>
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { CircleCheck, Clock, MapPin } from '@lucide/vue'
import AppHeader from '../components/AppHeader.vue'
import EmptyState from '../components/EmptyState.vue'
import PriceTag from '../components/PriceTag.vue'
import { repository } from '../data'
import { formatDateTime } from '../utils/format'

const route = useRoute()
const router = useRouter()

const loading = ref(true)
const order = ref(null)
const batch = ref(null)

async function load() {
  loading.value = true
  try {
    const found = await repository.getOrder(route.params.orderNo)
    order.value = found
    batch.value = found ? await repository.getBatch(found.batchId) : null
  } catch {
    order.value = null
  } finally {
    loading.value = false
  }
}

onMounted(load)
</script>

<template>
  <AppHeader title="下单成功" />

  <div v-if="loading" class="py-16 text-center text-[13px] text-gray-400">加载中…</div>

  <div v-else-if="!order" class="px-3 pt-3 lg:px-0 lg:pt-10 lg:max-w-[560px] lg:mx-auto">
    <EmptyState text="找不到这张订单" hint="订单号可能不正确">
      <button
        type="button"
        class="px-4 py-2 rounded-[14px] border border-gray-200 bg-white text-[13px] text-gray-600"
        @click="router.push('/orders')"
      >
        看我的订单
      </button>
    </EmptyState>
  </div>

  <div v-else class="p-3 space-y-2.5 lg:px-0 lg:py-6 lg:max-w-[720px] lg:mx-auto lg:space-y-4">
    <div class="rounded-[20px] bg-white p-4 text-center">
      <CircleCheck :size="40" class="mx-auto text-green-600" />
      <p class="mt-2 text-[15px] font-medium text-gray-900">下单成功</p>
      <p class="mt-1 text-[12px] text-gray-500">请截图或记住订单号，取货时出示</p>
      <p class="mt-3 text-[13px] text-gray-500">订单号</p>
      <p class="mt-0.5 text-[17px] font-semibold tracking-wide text-gray-900 break-all">
        {{ order.orderNo }}
      </p>
    </div>

    <div v-if="batch" class="rounded-[20px] bg-white p-3.5 text-[12px] text-gray-600 space-y-1.5">
      <p class="flex items-center gap-1.5">
        <Clock :size="13" class="text-gray-400 shrink-0" />
        <span>取货时间 {{ formatDateTime(batch.pickupAt) }}</span>
      </p>
      <p class="flex items-center gap-1.5">
        <MapPin :size="13" class="text-gray-400 shrink-0" />
        <span>取货地点 {{ batch.pickupPlace }}</span>
      </p>
    </div>

    <div class="rounded-[20px] bg-white p-3.5">
      <p class="text-[13px] font-medium text-gray-900">商品明细</p>
      <div class="mt-2 space-y-2">
        <div
          v-for="it in order.items"
          :key="it.productId"
          class="flex items-center justify-between gap-2 text-[13px]"
        >
          <span class="min-w-0 truncate text-gray-700">{{ it.name }} · {{ it.unit }}</span>
          <span class="shrink-0 text-gray-500">× {{ it.qty }}</span>
          <span class="shrink-0"><PriceTag :value="it.subtotal" /></span>
        </div>
      </div>
      <div class="mt-3 pt-3 border-t border-gray-100 flex items-center justify-between">
        <span class="text-[13px] text-gray-500">总金额</span>
        <PriceTag :value="order.totalAmount" size="lg" />
      </div>
    </div>

    <div class="flex gap-2.5">
      <button
        type="button"
        class="flex-1 py-2.5 rounded-[14px] bg-green-600 text-white text-[14px] font-medium"
        @click="router.push(`/orders/${order.orderNo}`)"
      >
        查看订单
      </button>
      <button
        type="button"
        class="px-4 py-2.5 rounded-[14px] border border-gray-200 bg-white text-[13px] text-gray-600"
        @click="router.push('/')"
      >
        回首页
      </button>
    </div>
  </div>
</template>
