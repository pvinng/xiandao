<script setup>
import { computed } from 'vue'
import { yuan } from '../utils/format'

const props = defineProps({
  // 金额，单位：分
  value: { type: Number, default: 0 },
  size: { type: String, default: 'md' }
})

const parts = computed(() => {
  const [int, dec] = yuan(props.value).split('.')
  return { int, dec }
})

const sizeClass = computed(() =>
  props.size === 'xl' ? 'text-[32px]' : props.size === 'lg' ? 'text-[22px]' : 'text-[17px]'
)
</script>

<template>
  <span class="text-[#E8662A] font-bold tabular-nums tracking-[-0.02em]" :class="sizeClass">
    <span class="text-[0.68em] mr-0.5 font-semibold">¥</span>
    <span>{{ parts.int }}</span>
    <span class="text-[0.68em]">.{{ parts.dec }}</span>
  </span>
</template>