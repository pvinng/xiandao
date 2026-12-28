<script setup>
import { ShoppingCart } from '@lucide/vue'
import { useCart } from '../composables/useCart'

const { count } = useCart()
</script>

<template>
  <span class="relative inline-flex">
    <ShoppingCart :size="22" />
    <span
      v-if="count > 0"
      class="absolute -top-1.5 -right-2 min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[11px] leading-[18px] text-center font-medium"
    >
      {{ count > 99 ? '99+' : count }}
    </span>
  </span>
</template>
