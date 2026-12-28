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

const sizeClass = computed(() => (props.size === 'lg' ? 'text-[20px]' : 'text-[16px]'))
</script>

<template>
  <span class="text-red-600 font-semibold tabular-nums" :class="sizeClass">
    <span class="text-[0.72em] mr-0.5">¥</span>
    <span>{{ parts.int }}</span>
    <span class="text-[0.72em]">.{{ parts.dec }}</span>
  </span>
</template>
