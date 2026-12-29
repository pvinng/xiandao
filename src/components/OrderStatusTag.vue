<script setup>
import { computed } from 'vue'
import { ORDER_STATUS_META } from '../data/models'

const props = defineProps({
  status: { type: String, required: true }
})

const meta = computed(() => ORDER_STATUS_META[props.status] || { label: props.status, tone: 'gray' })

// Tailwind 需要字面量类名，这里集中维护，页面不硬编码颜色
const toneClass = {
  amber: 'bg-[#FBF0E4] text-[#B55B22] border-[#F0D8C2]',
  blue: 'bg-[#EAF1F7] text-[#37698F] border-[#CFE0ED]',
  green: 'bg-[#EAF3ED] text-[#1A7A50] border-[#CFE3D7]',
  gray: 'bg-[#F1EEE7] text-[#8A948C] border-[#E4DFD5]'
}
</script>

<template>
  <span
    class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[10.5px] font-medium tracking-[0.03em] whitespace-nowrap"
    :class="toneClass[meta.tone] || toneClass.gray"
  >
    <span class="w-1 h-1 rounded-full bg-current opacity-70"></span>
    {{ meta.label }}
  </span>
</template>