<script setup>
import { computed } from 'vue'
import { ORDER_STATUS_META } from '../data/models'

const props = defineProps({
  status: { type: String, required: true }
})

const meta = computed(() => ORDER_STATUS_META[props.status] || { label: props.status, tone: 'gray' })

// Tailwind 需要字面量类名，这里集中维护，页面不硬编码颜色
const toneClass = {
  amber: 'bg-amber-50 text-amber-700',
  blue: 'bg-blue-50 text-blue-700',
  green: 'bg-green-50 text-green-700',
  gray: 'bg-gray-100 text-gray-500'
}
</script>

<template>
  <span
    class="inline-flex items-center px-2 py-0.5 rounded text-[11px] whitespace-nowrap"
    :class="toneClass[meta.tone] || toneClass.gray"
  >
    {{ meta.label }}
  </span>
</template>
