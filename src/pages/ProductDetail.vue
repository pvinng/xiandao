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
  <AppHeader title="商品详情" :subtitle="product ? product.origin : ''">
    <template #right>
      <button type="button" class="p-1 text-gray-500" aria-label="返回" @click="router.back()">
        <ChevronLeft :size="20" />
      </button>
    </template>
  </AppHeader>

  <div v-if="loading" class="py-16 text-center text-[13px] text-gray-400">加载中…</div>

  <div v-else-if="errorMsg" class="px-3 pt-3 lg:px-0 lg:pt-10 lg:max-w-[560px] lg:mx-auto lg:pb-12">
    <EmptyState text="商品加载失败" :hint="errorMsg">
      <button
        type="button"
        class="px-4 py-2 rounded-[14px] border border-gray-200 bg-white text-[13px] text-gray-600"
        @click="load"
      >
        重试
      </button>
    </EmptyState>
  </div>

  <div v-else-if="!product" class="px-3 pt-3 lg:px-0 lg:pt-10 lg:max-w-[560px] lg:mx-auto lg:pb-12">
    <EmptyState text="商品不存在或已下架" hint="回首页看看本期其他商品">
      <button
        type="button"
        class="px-4 py-2 rounded-[14px] border border-gray-200 bg-white text-[13px] text-gray-600"
        @click="router.push('/')"
      >
        返回首页
      </button>
    </EmptyState>
  </div>

  <div
    v-else
    class="pb-4 lg:pb-10 lg:pt-4 lg:grid lg:grid-cols-2 lg:gap-8 lg:items-start"
  >
    <img
      :src="resolveImage(product.image)"
      :alt="product.name"
      class="w-full aspect-square object-cover bg-white lg:rounded-[28px] lg:shadow-[0_12px_36px_rgba(23,61,43,0.10)]"
    />

    <div class="lg:space-y-4">
      <div class="mx-3 mt-3 lg:mx-0 lg:mt-0 rounded-xl lg:rounded-[22px] bg-white p-3.5 lg:p-6">
        <div class="flex items-start justify-between gap-3">
          <h2 class="text-[16px] lg:text-[26px] lg:font-bold lg:text-[#173D2B] text-gray-900">{{ product.name }}</h2>
          <PriceTag :value="product.price" size="lg" />
        </div>

        <div class="mt-2 lg:mt-3 space-y-1 text-[12px] lg:text-[13px] text-gray-500">
          <p class="flex items-center gap-1.5">
            <MapPin :size="13" class="text-gray-400 shrink-0" />
            <span>产地 {{ product.origin }}</span>
          </p>
          <p class="flex items-center gap-1.5">
            <Package :size="13" class="text-gray-400 shrink-0" />
            <span>规格 {{ product.unit }}</span>
            <span class="text-gray-300">·</span>
            <span v-if="soldOut" class="text-gray-400">已售罄</span>
            <span v-else>库存 {{ product.stock }}</span>
          </p>
        </div>

        <p v-if="product.intro" class="mt-3 pt-3 border-t border-gray-100 text-[13px] lg:text-[14px] leading-6 lg:leading-7 text-gray-600">
          {{ product.intro }}
        </p>
      </div>

      <div class="mx-3 mt-3 lg:mx-0 lg:mt-0 rounded-xl lg:rounded-[20px] bg-white p-3.5 lg:p-5 flex items-center justify-between gap-3">
        <div>
          <p class="text-[12px] lg:text-[13px] text-gray-500">购买数量</p>
          <p v-if="inCart" class="mt-0.5 text-[12px] text-gray-400">购物车已有 {{ inCart }} 份</p>
        </div>
        <Stepper v-model="qty" :min="1" :max="Math.max(product.stock, 1)" :disabled="soldOut" />
      </div>

      <div class="mx-3 mt-3 lg:mx-0 lg:mt-0 flex items-center gap-2.5 lg:gap-3">
        <button
          type="button"
          class="flex-1 py-2.5 lg:py-3 rounded-[14px] bg-green-600 text-white text-[14px] lg:text-[15px] font-medium disabled:bg-gray-200 disabled:text-gray-400 hover:bg-[#17744C] transition-colors"
          :disabled="soldOut"
          @click="onAdd"
        >
          {{ soldOut ? '已售罄' : '加入购物车' }}
        </button>
        <button
          type="button"
          class="px-3.5 lg:px-5 py-2.5 lg:py-3 rounded-[14px] border border-gray-200 bg-white text-[13px] lg:text-[14px] text-gray-600 inline-flex items-center gap-1.5 hover:border-gray-300"
          @click="router.push('/cart')"
        >
          <ShoppingCart :size="16" />
          <span>去购物车</span>
        </button>
      </div>
    </div>
  </div>
</template>
