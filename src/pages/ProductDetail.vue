<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ChevronLeft, MapPin, Package, ShoppingCart } from '@lucide/vue'
import AppHeader from '../components/AppHeader.vue'
import EmptyState from '../components/EmptyState.vue'
import PriceTag from '../components/PriceTag.vue'
import Stepper from '../components/Stepper.vue'
import { repository } from '../data'
import { useCart } from '../composables/useCart'
import { useToast } from '../composables/useToast'
import { resolveImage } from '../utils/format'

const route = useRoute()
const router = useRouter()
const { items, add } = useCart()
const { show } = useToast()

const loading = ref(true)
const errorMsg = ref('')
const product = ref(null)
const qty = ref(1)

const soldOut = computed(() => !!product.value && product.value.stock <= 0)

const inCart = computed(() => {
  if (!product.value) return 0
  const row = items.find((it) => it.productId === product.value.id)
  return row ? row.qty : 0
})

async function load() {
  loading.value = true
  errorMsg.value = ''
  try {
    product.value = await repository.getProduct(route.params.id)
    qty.value = 1
  } catch (err) {
    errorMsg.value = err.message || '加载失败，请重试'
  } finally {
    loading.value = false
  }
}

function onAdd() {
  if (!product.value || soldOut.value) return
  if (inCart.value + qty.value > product.value.stock) {
    show(`库存仅剩 ${product.value.stock} 份，购物车已有 ${inCart.value} 份`, 'error')
    return
  }
  add(product.value, qty.value)
  show(`已加入购物车 ${qty.value} 份`, 'success')
  qty.value = 1
}

onMounted(load)
watch(() => route.params.id, load)
</script>

<template>
  <AppHeader title="商品详情" :subtitle="product ? `${product.origin} · ${product.unit}` : ''">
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

  <div v-else-if="errorMsg" class="px-3 pt-3 lg:px-0 lg:pt-10 lg:max-w-[560px] lg:mx-auto lg:pb-12">
    <EmptyState class="lg:bg-[#FFFDF8] lg:border lg:border-[#143B2A]/10 lg:rounded-[28px]" text="商品加载失败" :hint="errorMsg">
      <button type="button" class="btn-outline h-10 !min-h-[40px] !px-5 text-[13px]" @click="load">重试</button>
    </EmptyState>
  </div>

  <div v-else-if="!product" class="px-3 pt-3 lg:px-0 lg:pt-10 lg:max-w-[560px] lg:mx-auto lg:pb-12">
    <EmptyState class="lg:bg-[#FFFDF8] lg:border lg:border-[#143B2A]/10 lg:rounded-[28px]" text="商品不存在或已下架" hint="回首页看看本期其他商品">
      <button type="button" class="btn-outline h-10 !min-h-[40px] !px-5 text-[13px]" @click="router.push('/')">返回首页</button>
    </EmptyState>
  </div>

  <div
    v-else
    class="page-rise pb-8 lg:pb-16 lg:pt-7 lg:grid lg:grid-cols-[1.04fr_0.96fr] lg:gap-10 lg:items-start"
  >
    <div
      class="relative mx-3 mt-3 aspect-square overflow-hidden rounded-[30px] bg-white border border-[#143B2A]/10 shadow-[0_24px_60px_-34px_rgba(20,59,42,0.4)] lg:mx-0 lg:mt-0 lg:sticky lg:top-[196px]"
    >
      <img
        :src="resolveImage(product.image)"
        :alt="product.name"
        class="w-full h-full object-cover"
      />
      <span
        class="absolute left-4 top-4 rounded-full bg-[#143B2A]/86 backdrop-blur-md px-3 py-1.5 text-[10.5px] font-medium tracking-[0.08em] text-white"
      >
        当季实拍 · 产地直采
      </span>
      <div
        class="absolute left-4 right-4 bottom-4 flex items-center justify-between gap-2 rounded-full bg-[#FFFDF8]/90 backdrop-blur-md border border-white/60 px-4 py-2.5"
      >
        <span class="flex items-center gap-1.5 text-[11.5px] text-[#5C6A61] min-w-0">
          <MapPin :size="12.5" class="text-[#1F8A5B] shrink-0" />
          <span class="truncate">{{ product.origin }}</span>
        </span>
        <span class="shrink-0 text-[11.5px] font-medium" :class="soldOut ? 'text-[#9A8578]' : 'text-[#1F8A5B]'">
          {{ soldOut ? '暂时售罄' : `现货 ${product.stock} 份` }}
        </span>
      </div>
    </div>

    <div class="relative -mt-5 mx-3 lg:mt-0 lg:mx-0 lg:space-y-4">
      <div class="rounded-[26px] bg-[#FFFDF8] border border-[#143B2A]/10 p-5 lg:p-8 shadow-[0_20px_50px_-34px_rgba(20,59,42,0.36)]">
        <p class="eyebrow !text-[9.5px] lg:!text-[10px]">FRESH PICK · 当季精选</p>
        <div class="mt-2.5 flex items-start justify-between gap-4">
          <h2 class="font-display text-[27px] leading-tight text-[#143B2A] lg:text-[36px]">{{ product.name }}</h2>
          <PriceTag :value="product.price" size="xl" />
        </div>

        <div class="mt-4 flex flex-wrap gap-2">
          <span class="inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-[#F4F0E7] text-[11.5px] text-[#5C6A61]">
            <MapPin :size="12" class="text-[#8B978E]" />
            {{ product.origin }}
          </span>
          <span class="inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-[#F4F0E7] text-[11.5px] text-[#5C6A61]">
            <Package :size="12" class="text-[#8B978E]" />
            {{ product.unit }}
          </span>
          <span
            class="inline-flex items-center h-8 px-3 rounded-full text-[11.5px]"
            :class="soldOut ? 'bg-[#F4F0E7] text-[#8B978E]' : 'bg-[#EAF3ED] text-[#1A7A50]'"
          >
            {{ soldOut ? '已售罄' : `库存 ${product.stock} 份` }}
          </span>
        </div>

        <div v-if="product.intro" class="mt-5 rounded-2xl bg-[#F8F5EE] border border-[#143B2A]/6 p-4">
          <p class="text-[10.5px] font-semibold tracking-[0.12em] text-[#8B978E]">果品介绍</p>
          <p class="mt-2 text-[13px] leading-6 text-[#4F6156] lg:text-[14px] lg:leading-7">
            {{ product.intro }}
          </p>
        </div>
      </div>

      <div class="mt-3 rounded-[22px] bg-[#FFFDF8] border border-[#143B2A]/10 px-4 py-4 lg:mt-0 lg:px-5 flex items-center justify-between gap-3">
        <div>
          <p class="text-[12px] font-semibold text-[#143B2A] lg:text-[13px]">购买数量</p>
          <p v-if="inCart" class="mt-0.5 text-[11px] text-[#7B877F]">购物车已有 {{ inCart }} 份</p>
          <p v-else class="mt-0.5 text-[11px] text-[#9AA59C]">按需选择，不浪费</p>
        </div>
        <Stepper v-model="qty" :min="1" :max="Math.max(product.stock, 1)" :disabled="soldOut" />
      </div>

      <div class="mt-3 flex items-center gap-2.5 lg:mt-4 lg:gap-3">
        <button
          type="button"
          class="flex-1 h-12 lg:h-[52px] rounded-full bg-[#173D2B] text-white text-[14px] lg:text-[15px] font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#1F8A5B] disabled:bg-[#E3E7E2] disabled:text-[#98A39B] shadow-[0_16px_30px_-18px_rgba(20,59,42,0.8)] disabled:shadow-none"
          :disabled="soldOut"
          @click="onAdd"
        >
          <ShoppingCart :size="17" />
          <span>{{ soldOut ? '已售罄' : '加入购物车' }}</span>
        </button>
        <button
          type="button"
          class="h-12 lg:h-[52px] px-5 lg:px-6 rounded-full border border-[#143B2A]/14 bg-[#FFFDF8] text-[13px] lg:text-[14px] font-medium text-[#143B2A] inline-flex items-center gap-1.5 hover:border-[#1F8A5B]/55"
          @click="router.push('/cart')"
        >
          <span>去购物车</span>
        </button>
      </div>
    </div>
  </div>
</template>
