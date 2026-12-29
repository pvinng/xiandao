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
  'p-strawberry': '限量'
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
  <article
    class="bg-white rounded-[20px] p-3 flex gap-3 lg:flex-col lg:gap-0 lg:p-0 lg:rounded-[22px] lg:overflow-hidden lg:shadow-[0_2px_12px_rgba(23,61,43,0.05)] lg:hover:shadow-[0_10px_30px_rgba(23,61,43,0.10)] lg:transition-shadow"
  >
    <RouterLink
      :to="`/product/${product.id}`"
      class="relative shrink-0 lg:block lg:w-full lg:aspect-[4/3] lg:overflow-hidden lg:bg-[#F1EEE6]"
    >
      <img
        :src="resolveImage(product.image)"
        :alt="product.name"
        class="w-20 h-20 rounded-lg object-cover bg-gray-100 lg:w-full lg:h-full lg:rounded-none lg:object-cover lg:transition-transform lg:duration-300 lg:hover:scale-[1.03]"
      />
      <span
        class="hidden lg:inline-flex absolute left-3 top-3 items-center rounded-lg bg-[#173D2B]/90 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-sm"
      >
        {{ badge }}
      </span>
    </RouterLink>

    <div class="flex-1 min-w-0 flex flex-col lg:px-4 lg:pb-4 lg:pt-3">
      <RouterLink
        :to="`/product/${product.id}`"
        class="text-[17px] lg:text-[18px] font-bold text-gray-900 truncate hover:text-[#1F8A5B] transition-colors"
      >
        {{ product.name }}
      </RouterLink>

      <p class="mt-0.5 flex items-center gap-1 text-[12px] lg:text-[12px] text-[#7A837C] truncate">
        <MapPin :size="12" class="shrink-0" />
        <span class="truncate">{{ product.origin }} · {{ product.unit }}</span>
      </p>

      <p v-if="product.intro" class="hidden lg:block mt-1.5 text-[12px] leading-5 text-[#7A837C]">
        <span class="line-clamp-1">{{ product.intro }}</span>
      </p>

      <div class="mt-auto pt-2 lg:pt-3 flex items-end justify-between gap-2">
        <div class="min-w-0">
          <PriceTag :value="product.price" size="lg" />
          <span v-if="soldOut" class="ml-1.5 text-[11px] text-[#7A837C]">已售罄</span>
          <span v-else class="ml-1.5 text-[11px] text-[#7A837C]">库存 {{ product.stock }}</span>
        </div>

        <Stepper
          v-if="qty > 0"
          class="lg:hidden"
          :model-value="qty"
          :min="0"
          :max="product.stock"
          @update:model-value="onChange"
        />
        <button
          v-else
          type="button"
          class="lg:hidden w-7 h-7 rounded-full bg-green-600 text-white flex items-center justify-center disabled:bg-gray-200"
          :disabled="soldOut"
          :aria-label="`加入购物车：${product.name}`"
          @click="onAdd"
        >
          <Plus :size="16" />
        </button>
      </div>

      <div class="hidden lg:flex mt-3.5 items-center gap-2">
        <template v-if="qty > 0">
          <Stepper
            :model-value="qty"
            :min="0"
            :max="product.stock"
            @update:model-value="onChange"
          />
          <RouterLink
            to="/cart"
            class="flex-1 h-9 rounded-[12px] bg-[#173D2B] text-white text-[13px] font-medium inline-flex items-center justify-center hover:bg-[#1F8A5B] transition-colors"
          >
            去购物车
          </RouterLink>
        </template>
        <template v-else>
          <RouterLink
            :to="`/product/${product.id}`"
            class="flex-1 h-9 rounded-[12px] border border-[#DCE5DF] bg-[#F7FAF8] text-[#173D2B] text-[13px] font-medium inline-flex items-center justify-center hover:border-[#1F8A5B] transition-colors"
          >
            查看详情
          </RouterLink>
          <button
            type="button"
            class="flex-1 h-9 rounded-[12px] bg-[#1F8A5B] text-white text-[13px] font-medium hover:bg-[#17744C] transition-colors disabled:bg-gray-200 disabled:text-gray-400"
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