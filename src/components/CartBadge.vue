<script setup>
import { ShoppingCart } from '@lucide/vue'
import { useCart } from '../composables/useCart'

const { count } = useCart()
</script>

<template>
  <span class="relative inline-flex">
    <ShoppingCart :size="19" />
    <span
      v-if="count > 0"
      class="absolute -top-1.5 -right-2 min-w-[17px] h-[17px] px-1 rounded-full bg-[#E8662A] text-white text-[10px] leading-[17px] text-center font-semibold ring-2 ring-[#FFFDF8]"
    >
      {{ count > 99 ? '99+' : count }}
    </span>
  </span>
</template>