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
  <div
    class="inline-flex items-center gap-0.5 p-0.5 rounded-full bg-[#F6F2E9] border border-[#143B2A]/10"
  >
    <button
      type="button"
      class="w-7 h-7 rounded-full bg-white flex items-center justify-center text-[#143B2A] shadow-[0_2px_6px_rgba(20,59,42,0.06)] disabled:text-[#C4CCC6] disabled:shadow-none disabled:bg-transparent"
      :disabled="disabled || modelValue <= min"
      aria-label="减少数量"
      @click="step(-1)"
    >
      <Minus :size="13" />
    </button>
    <span class="min-w-[24px] text-center text-[13.5px] font-semibold tabular-nums text-[#143B2A]">
      {{ modelValue }}
    </span>
    <button
      type="button"
      class="w-7 h-7 rounded-full bg-white flex items-center justify-center text-[#143B2A] shadow-[0_2px_6px_rgba(20,59,42,0.06)] disabled:text-[#C4CCC6] disabled:shadow-none disabled:bg-transparent"
      :disabled="disabled || modelValue >= max"
      aria-label="增加数量"
      @click="step(1)"
    >
      <Plus :size="13" />
    </button>
  </div>
</template>