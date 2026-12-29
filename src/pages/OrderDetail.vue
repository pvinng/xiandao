<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ChevronLeft, Clock, MapPin, User, Phone } from '@lucide/vue'
import AppHeader from '../components/AppHeader.vue'
import EmptyState from '../components/EmptyState.vue'
import PriceTag from '../components/PriceTag.vue'
import OrderStatusTag from '../components/OrderStatusTag.vue'
import ConfirmDialog from '../components/ConfirmDialog.vue'
import { repository } from '../data'
import { ACTOR, ORDER_STATUS, canTransition } from '../data/models'
import { useUser } from '../composables/useUser'
import { useToast } from '../composables/useToast'
import { formatDateTime } from '../utils/format'

const route = useRoute()
const router = useRouter()
const { isLeader } = useUser()
const { show } = useToast()

const loading = ref(true)
const order = ref(null)
const batch = ref(null)
const askCancel = ref(false)
const cancelling = ref(false)

// 团长可取消待确认与已确认；买家只能取消待确认
const actor = computed(() => (isLeader.value ? ACTOR.LEADER : ACTOR.BUYER))
const canCancel = computed(
  () => !!order.value && canTransition(order.value.status, ORDER_STATUS.CANCELLED, actor.value)
)

async function load() {
  loading.value = true
  try {
    const found = await repository.getOrder(route.params.orderNo)
    order.value = found
    batch.value = found ? await repository.getBatch(found.batchId) : null
  } catch (err) {
    show(err.message || '订单加载失败', 'error')
    order.value = null
  } finally {
    loading.value = false
  }
}

async function confirmCancel() {
  if (!order.value || cancelling.value) return
  cancelling.value = true
  try {
    order.value = await repository.updateOrderStatus(order.value.orderNo, ORDER_STATUS.CANCELLED, {
      actor: actor.value
    })
    askCancel.value = false
    show('订单已取消，库存已退回', 'success')
  } catch (err) {
    show(err.message || '取消失败，请重试', 'error')
  } finally {
    cancelling.value = false
  }
}

onMounted(load)
watch(() => route.params.orderNo, load)
</script>

<template>
  <AppHeader title="订单详情" :subtitle="order ? order.orderNo : ''">
    <template #right>
      <button type="button" class="p-1 text-gray-500" aria-label="返回" @click="router.back()">
        <ChevronLeft :size="20" />
      </button>
    </template>
  </AppHeader>

  <div v-if="loading" class="py-16 text-center text-[13px] text-gray-400">加载中…</div>

  <div v-else-if="!order" class="px-3 pt-3 lg:px-0 lg:pt-10 lg:max-w-[560px] lg:mx-auto">
    <EmptyState text="订单不存在" hint="可能已被清空或订单号有误">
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
    <div class="rounded-[20px] bg-white p-3.5">
      <div class="flex items-center justify-between gap-2">
        <span class="text-[12px] text-gray-500">订单号</span>
        <OrderStatusTag :status="order.status" />
      </div>
      <p class="mt-1 text-[14px] font-medium text-gray-900 break-all">{{ order.orderNo }}</p>
      <p class="mt-1 text-[12px] text-gray-400">下单时间 {{ formatDateTime(order.createdAt) }}</p>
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

    <div class="rounded-[20px] bg-white p-3.5 text-[13px] text-gray-700 space-y-1.5">
      <p class="flex items-center gap-1.5">
        <User :size="13" class="text-gray-400 shrink-0" />
        <span>{{ order.buyerName }}</span>
      </p>
      <p class="flex items-center gap-1.5">
        <Phone :size="13" class="text-gray-400 shrink-0" />
        <span>{{ order.buyerPhone }}</span>
      </p>
      <p class="flex items-center gap-1.5">
        <MapPin :size="13" class="text-gray-400 shrink-0" />
        <span>{{ order.dorm }}</span>
      </p>
      <p v-if="order.remark" class="pt-1.5 border-t border-gray-100 text-[12px] text-gray-500">
        备注：{{ order.remark }}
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

    <button
      v-if="canCancel"
      type="button"
      class="w-full py-2.5 rounded-[14px] border border-red-200 bg-white text-[14px] text-red-600 disabled:text-gray-300"
      :disabled="cancelling"
      @click="askCancel = true"
    >
      {{ cancelling ? '取消中…' : '取消订单' }}
    </button>
    <p v-else-if="order.status === ORDER_STATUS.CANCELLED" class="text-center text-[12px] text-gray-400">
      订单已取消
    </p>
  </div>

  <ConfirmDialog
    :visible="askCancel"
    title="取消这张订单？"
    description="取消后库存会退回，且无法恢复。"
    confirm-text="确认取消"
    danger
    @confirm="confirmCancel"
    @cancel="askCancel = false"
  />
</template>
