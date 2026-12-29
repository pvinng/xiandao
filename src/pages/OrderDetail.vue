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
  <div class="page-rise">
    <AppHeader title="订单详情" :subtitle="order ? `订单号 ${order.orderNo}` : ''">
      <template #left>
        <button
          type="button"
          class="shrink-0 w-9 h-9 rounded-full border border-[#143B2A]/12 bg-[#FFFDF8] flex items-center justify-center text-[#143B2A] hover:border-[#1F8A5B]/55"
          aria-label="返回"
          @click="router.back()"
        >
          <ChevronLeft :size="18" />
        </button>
      </template>
    </AppHeader>

    <div v-if="loading" class="py-24 flex flex-col items-center gap-3 text-[12px] text-[#8B978E]">
      <span class="w-7 h-7 rounded-full border-2 border-[#DDE7DF] border-t-[#1F8A5B] animate-spin"></span>
      加载中…
    </div>

    <div v-else-if="!order" class="px-3 pt-4 lg:px-0 lg:pt-10 lg:max-w-[560px] lg:mx-auto">
      <div class="paper-card">
        <EmptyState text="订单不存在" hint="可能已被清空或订单号有误">
          <button type="button" class="btn-outline h-10 !min-h-[40px] !px-5 text-[13px]" @click="router.push('/orders')">看我的订单</button>
        </EmptyState>
      </div>
    </div>

    <div
      v-else
      class="px-3 pt-4 pb-7 space-y-3 lg:px-0 lg:pt-6 lg:pb-14 lg:max-w-[760px] lg:mx-auto lg:space-y-4"
    >
      <!-- 状态卡 -->
      <div class="relative overflow-hidden rounded-[26px] hero-surface p-5 lg:p-6 text-white shadow-[0_22px_50px_-30px_rgba(20,59,42,0.7)]">
        <div class="absolute inset-0 hero-grain" aria-hidden="true"></div>
        <div class="relative z-10">
          <div class="flex items-center justify-between gap-2">
            <span class="text-[10.5px] font-medium tracking-[0.18em] text-[#BFD8C8]">ORDER STATUS · 订单状态</span>
            <OrderStatusTag :status="order.status" />
          </div>
          <p class="mt-3 font-mono text-[17px] lg:text-[19px] font-semibold tracking-[0.04em] text-white break-all">
            {{ order.orderNo }}
          </p>
          <p class="mt-2 text-[11.5px] text-[#AFC9B9]">下单时间 {{ formatDateTime(order.createdAt) }}</p>
        </div>
      </div>

      <div class="lg:grid lg:grid-cols-2 lg:gap-4 lg:space-y-0 space-y-3">
        <!-- 取货信息 -->
        <div v-if="batch" class="rounded-[24px] bg-[#FFFDF8] border border-[#143B2A]/10 p-4 lg:p-5 shadow-[0_14px_34px_-28px_rgba(20,59,42,0.3)]">
          <p class="eyebrow !text-[9.5px]">PICK UP · 取货信息</p>
          <div class="mt-3.5 space-y-2.5 text-[12.5px] leading-5 text-[#4F6156]">
            <p class="flex items-start gap-2.5">
              <Clock :size="14" class="text-[#1F8A5B] shrink-0 mt-0.5" />
              <span>取货时间 {{ formatDateTime(batch.pickupAt) }}</span>
            </p>
            <p class="flex items-start gap-2.5">
              <MapPin :size="14" class="text-[#1F8A5B] shrink-0 mt-0.5" />
              <span>取货地点 {{ batch.pickupPlace }}</span>
            </p>
          </div>
        </div>

        <!-- 下单人 -->
        <div class="rounded-[24px] bg-[#FFFDF8] border border-[#143B2A]/10 p-4 lg:p-5 shadow-[0_14px_34px_-28px_rgba(20,59,42,0.3)]">
          <p class="eyebrow !text-[9.5px]">CONTACT · 取货人</p>
          <div class="mt-3.5 space-y-2.5 text-[12.5px] leading-5 text-[#4F6156]">
            <p class="flex items-center gap-2.5">
              <User :size="14" class="text-[#1F8A5B] shrink-0" />
              <span>{{ order.buyerName }}</span>
            </p>
            <p class="flex items-center gap-2.5">
              <Phone :size="14" class="text-[#1F8A5B] shrink-0" />
              <span>{{ order.buyerPhone }}</span>
            </p>
            <p class="flex items-center gap-2.5">
              <MapPin :size="14" class="text-[#1F8A5B] shrink-0" />
              <span>{{ order.dorm }}</span>
            </p>
            <p v-if="order.remark" class="pt-2.5 border-t border-[#143B2A]/8 text-[11.5px] text-[#7B877F]">
              备注：{{ order.remark }}
            </p>
          </div>
        </div>
      </div>

      <!-- 商品明细 -->
      <div class="rounded-[24px] bg-[#FFFDF8] border border-[#143B2A]/10 p-4 lg:p-5 shadow-[0_14px_34px_-28px_rgba(20,59,42,0.3)]">
        <p class="eyebrow !text-[9.5px]">ITEMS · 商品明细</p>
        <div class="mt-3 divide-y divide-[#143B2A]/8">
          <div
            v-for="it in order.items"
            :key="it.productId"
            class="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-0 text-[13px]"
          >
            <div class="min-w-0">
              <p class="truncate font-medium text-[#143B2A]">{{ it.name }}</p>
              <p class="mt-0.5 text-[11px] text-[#8B978E]">{{ it.unit }} · × {{ it.qty }}</p>
            </div>
            <PriceTag :value="it.subtotal" />
          </div>
        </div>
        <div class="receipt-rule my-3.5"></div>
        <div class="flex items-center justify-between">
          <span class="text-[12px] text-[#7B877F]">总金额</span>
          <PriceTag :value="order.totalAmount" size="lg" />
        </div>
      </div>

      <button
        v-if="canCancel"
        type="button"
        class="w-full h-12 rounded-full border border-[#E3B7AE] bg-[#FFF8F6] text-[13.5px] font-medium text-[#B44A3A] hover:bg-[#FDEEE9] disabled:opacity-50"
        :disabled="cancelling"
        @click="askCancel = true"
      >
        {{ cancelling ? '取消中…' : '取消订单' }}
      </button>
      <p v-else-if="order.status === ORDER_STATUS.CANCELLED" class="text-center text-[12px] text-[#9AA59C]">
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
  </div>
</template>
