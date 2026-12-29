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
  <div class="page-rise">
    <AppHeader title="下单成功" subtitle="订单已提交，等待团长确认" />

    <div v-if="loading" class="py-24 flex flex-col items-center gap-3 text-[12px] text-[#8B978E]">
      <span class="w-7 h-7 rounded-full border-2 border-[#DDE7DF] border-t-[#1F8A5B] animate-spin"></span>
      加载中…
    </div>

    <div v-else-if="!order" class="px-3 pt-4 lg:px-0 lg:pt-10 lg:max-w-[560px] lg:mx-auto">
      <div class="paper-card">
        <EmptyState text="找不到这张订单" hint="订单号可能不正确">
          <button type="button" class="btn-outline h-10 !min-h-[40px] !px-5 text-[13px]" @click="router.push('/orders')">看我的订单</button>
        </EmptyState>
      </div>
    </div>

    <div
      v-else
      class="px-3 pt-4 pb-7 space-y-3 lg:px-0 lg:pt-6 lg:pb-14 lg:max-w-[700px] lg:mx-auto lg:space-y-4"
    >
      <!-- 成功主卡 -->
      <div class="relative overflow-hidden rounded-[30px] hero-surface p-6 lg:p-8 text-center text-white shadow-[0_26px_58px_-32px_rgba(20,59,42,0.75)]">
        <div class="absolute inset-0 hero-grain" aria-hidden="true"></div>
        <div class="relative z-10">
          <span class="w-16 h-16 mx-auto rounded-full bg-[#F7F3EA] text-[#1F8A5B] flex items-center justify-center shadow-[0_14px_30px_-16px_rgba(0,0,0,0.5)]">
            <CircleCheck :size="33" />
          </span>
          <p class="mt-4 font-display text-[25px] lg:text-[30px] text-white">下单成功</p>
          <p class="mt-2 text-[12px] text-[#BFD8C8]">请截图或记住订单号，取货时出示</p>

          <div class="mt-5 inline-flex flex-col items-center rounded-[20px] border border-white/14 bg-white/[0.08] backdrop-blur px-5 py-3.5">
            <span class="text-[10px] tracking-[0.16em] text-[#AFC9B9]">订单号</span>
            <span class="mt-1 font-mono text-[17px] lg:text-[19px] font-semibold tracking-[0.05em] text-white break-all">
              {{ order.orderNo }}
            </span>
          </div>
        </div>
      </div>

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

      <div class="flex gap-2.5">
        <button type="button" class="btn-ink flex-1 h-12" @click="router.push(`/orders/${order.orderNo}`)">
          查看订单
        </button>
        <button type="button" class="btn-outline h-12 px-7" @click="router.push('/')">回首页</button>
      </div>
    </div>
  </div>
</template>
