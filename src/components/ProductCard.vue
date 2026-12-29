<script setup>
import { computed } from 'vue'
import { MapPin, Plus } from '@lucide/vue'
import PriceTag from './PriceTag.vue'
import Stepper from './Stepper.vue'
import { useCart } from '../composables/useCart'
import { useToast } from '../composables/useToast'
import { resolveImage } from '../utils/format'

const BADGES = {
  'p-apple': '今日推荐',
  'p-banana': '早餐搭档',
  'p-grape': '宿舍分享',
  'p-mango': '热带风味',
  'p-orange': '课间补给',
  'p-strawberry': '限量',
  'p-kiwi': '维C满满',
  'p-pitaya': '红心爆汁',
  'p-pomelo': '清甜解腻',
  'p-watermelon': '冰镇更爽'
}

const props = defineProps({
  product: { type: Object, required: true }
})

const { items, add, setQty } = useCart()
const { show } = useToast()

const qty = computed(() => {
  const row = items.find((it) => it.productId === props.product.id)
  return row ? row.qty : 0
})

const badge = computed(() => BADGES[props.product.id] || '当季鲜果')
const soldOut = computed(() => props.product.stock <= 0)

function onAdd() {
  if (soldOut.value) return
  if (qty.value + 1 > props.product.stock) {
    show(`「${props.product.name}」库存仅剩 ${props.product.stock} 份`, 'error')
    return
  }
  add(props.product, 1)
  show('已加入购物车', 'success', 1200)
}

function onChange(next) {
  if (next > props.product.stock) {
    show(`「${props.product.name}」库存仅剩 ${props.product.stock} 份`, 'error')
    return
  }
  setQty(props.product.id, next)
}
</script>

<template>
  <article class="product-card flex gap-3.5 p-3 lg:flex-col lg:gap-0 lg:p-0">
    <RouterLink
      :to="`/product/${product.id}`"
      class="relative shrink-0 overflow-hidden rounded-[18px] lg:block lg:m-2.5 lg:mb-0 lg:rounded-[21px] lg:bg-[#F1EEE6]"
    >
      <img
        :src="resolveImage(product.image)"
        :alt="product.name"
        class="w-[94px] h-[94px] object-cover bg-[#F3F0E8] lg:w-full lg:h-auto lg:aspect-[4/3] lg:transition-transform lg:duration-500 lg:hover:scale-[1.045]"
      />
      <span
        class="hidden lg:inline-flex absolute left-3 top-3 items-center rounded-full bg-[#143B2A]/88 px-3 py-1.5 text-[10.5px] font-medium tracking-[0.06em] text-white backdrop-blur-md"
      >
        {{ badge }}
      </span>
    </RouterLink>

    <div class="flex-1 min-w-0 flex flex-col lg:px-5 lg:pb-5 lg:pt-4">
      <div class="flex items-start justify-between gap-2">
        <RouterLink
          :to="`/product/${product.id}`"
          class="font-display text-[18px] leading-snug lg:text-[21px] text-[#143B2A] truncate hover:text-[#1F8A5B]"
        >
          {{ product.name }}
        </RouterLink>
        <button
          v-if="qty === 0"
          type="button"
          class="lg:hidden shrink-0 w-8 h-8 rounded-full bg-[#173D2B] text-white flex items-center justify-center shadow-[0_8px_18px_-10px_rgba(20,59,42,0.95)] disabled:bg-[#D9DED9] disabled:text-[#8B978E] disabled:shadow-none"
          :disabled="soldOut"
          :aria-label="`加入购物车：${product.name}`"
          @click="onAdd"
        >
          <Plus :size="15" />
        </button>
      </div>

      <p class="mt-1 flex items-center gap-1 text-[11.5px] text-[#7B877F] truncate">
        <MapPin :size="11.5" class="shrink-0 text-[#A4AEA6]" />
        <span class="truncate">{{ product.origin }} · {{ product.unit }}</span>
      </p>

      <p v-if="product.intro" class="hidden lg:block mt-2.5 text-[12px] leading-5 text-[#7B877F]">
        <span class="line-clamp-2">{{ product.intro }}</span>
      </p>

      <div class="mt-auto pt-2.5 lg:pt-4 flex items-end justify-between gap-2">
        <div class="min-w-0">
          <PriceTag :value="product.price" size="lg" />
          <span
            v-if="soldOut"
            class="ml-2 inline-flex items-center h-5 px-2 rounded-full bg-[#F3F0E8] text-[10px] text-[#8B978E]"
          >
            已售罄
          </span>
          <span
            v-else
            class="ml-2 hidden lg:inline-flex items-center h-5 px-2 rounded-full bg-[#EFF5EF] text-[10px] text-[#5D7868]"
          >
            库存 {{ product.stock }}
          </span>
        </div>

        <Stepper
          v-if="qty > 0"
          class="lg:hidden"
          :model-value="qty"
          :min="0"
          :max="product.stock"
          @update:model-value="onChange"
        />
      </div>

      <div class="hidden lg:flex mt-4 items-center gap-2">
        <template v-if="qty > 0">
          <Stepper
            :model-value="qty"
            :min="0"
            :max="product.stock"
            @update:model-value="onChange"
          />
          <RouterLink
            to="/cart"
            class="flex-1 h-10 rounded-full bg-[#173D2B] text-white text-[13px] font-medium inline-flex items-center justify-center hover:bg-[#1F8A5B]"
          >
            去购物车
          </RouterLink>
        </template>
        <template v-else>
          <RouterLink
            :to="`/product/${product.id}`"
            class="flex-1 h-10 rounded-full border border-[#143B2A]/14 bg-white text-[#143B2A] text-[13px] font-medium inline-flex items-center justify-center hover:border-[#1F8A5B]/55 hover:bg-[#FBFCFA]"
          >
            查看详情
          </RouterLink>
          <button
            type="button"
            class="flex-1 h-10 rounded-full bg-[#1F8A5B] text-white text-[13px] font-medium hover:bg-[#17744C] shadow-[0_10px_22px_-16px_rgba(31,138,91,0.95)] disabled:bg-[#E3E7E2] disabled:text-[#98A39B] disabled:shadow-none"
            :disabled="soldOut"
            @click="onAdd"
          >
            {{ soldOut ? '已售罄' : '加入购物车' }}
          </button>
        </template>
      </div>
    </div>
  </article>
</template>