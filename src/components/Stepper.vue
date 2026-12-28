<script setup>
import { Minus, Plus } from '@lucide/vue'

const props = defineProps({
  modelValue: { type: Number, default: 1 },
  min: { type: Number, default: 1 },
  max: { type: Number, default: 99 },
  disabled: { type: Boolean, default: false }
})

const emit = defineEmits(['update:modelValue'])

function step(delta) {
  if (props.disabled) return
  const next = props.modelValue + delta
  if (next < props.min || next > props.max) return
  emit('update:modelValue', next)
}
</script>

<template>
  <div class="inline-flex items-center gap-2">
    <button
      type="button"
      class="w-7 h-7 rounded-full border border-gray-200 flex items-center justify-center text-gray-600 disabled:text-gray-300 disabled:border-gray-100"
      :disabled="disabled || modelValue <= min"
      aria-label="减少数量"
      @click="step(-1)"
    >
      <Minus :size="14" />
    </button>
    <span class="min-w-[20px] text-center text-[14px] tabular-nums">{{ modelValue }}</span>
    <button
      type="button"
      class="w-7 h-7 rounded-full border border-gray-200 flex items-center justify-center text-gray-600 disabled:text-gray-300 disabled:border-gray-100"
      :disabled="disabled || modelValue >= max"
      aria-label="增加数量"
      @click="step(1)"
    >
      <Plus :size="14" />
    </button>
  </div>
</template>
