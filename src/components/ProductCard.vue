<script setup>
import { computed } from 'vue'
import { MapPin, Plus } from '@lucide/vue'
import PriceTag from './PriceTag.vue'
import Stepper from './Stepper.vue'
import { useCart } from '../composables/useCart'
import { useToast } from '../composables/useToast'
import { resolveImage } from '../utils/format'

const props = defineProps({
  product: { type: Object, required: true }
})

const { items, add, setQty } = useCart()
const { show } = useToast()

const qty = computed(() => {
  const row = items.find((it) => it.productId === props.product.id)
  return row ? row.qty : 0
})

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
  <article class="bg-white rounded-[20px] p-3 flex gap-3">
    <RouterLink :to="`/product/${product.id}`" class="shrink-0">
      <img
        :src="resolveImage(product.image)"
        :alt="product.name"
        class="w-20 h-20 rounded-lg object-cover bg-gray-100"
      />
    </RouterLink>

    <div class="flex-1 min-w-0 flex flex-col">
      <RouterLink
        :to="`/product/${product.id}`"
        class="text-[17px] font-bold text-gray-900 truncate"
      >
        {{ product.name }}
      </RouterLink>

      <p class="mt-0.5 flex items-center gap-1 text-[12px] text-[#7A837C] truncate">
        <MapPin :size="12" class="shrink-0" />
        <span class="truncate">{{ product.origin }} · {{ product.unit }}</span>
      </p>

      <div class="mt-auto pt-2 flex items-end justify-between gap-2">
        <div class="min-w-0">
          <PriceTag :value="product.price" size="lg" />
          <span v-if="soldOut" class="ml-1.5 text-[11px] text-[#7A837C]">已售罄</span>
          <span v-else class="ml-1.5 text-[11px] text-[#7A837C]">库存 {{ product.stock }}</span>
        </div>

        <Stepper
          v-if="qty > 0"
          :model-value="qty"
          :min="0"
          :max="product.stock"
          @update:model-value="onChange"
        />
        <button
          v-else
          type="button"
          class="w-7 h-7 rounded-full bg-green-600 text-white flex items-center justify-center disabled:bg-gray-200"
          :disabled="soldOut"
          :aria-label="`加入购物车：${product.name}`"
          @click="onAdd"
        >
          <Plus :size="16" />
        </button>
      </div>
    </div>
  </article>
</template>
