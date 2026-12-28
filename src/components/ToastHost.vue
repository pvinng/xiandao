<script setup>
import { useToast } from '../composables/useToast'

const { toasts, dismiss } = useToast()

const toneClass = {
  info: 'bg-gray-800/90 text-white',
  success: 'bg-green-600 text-white',
  error: 'bg-red-600 text-white'
}
</script>

<template>
  <div class="fixed top-14 inset-x-0 z-50 flex flex-col items-center gap-2 px-4 pointer-events-none">
    <button
      v-for="item in toasts"
      :key="item.id"
      type="button"
      class="pointer-events-auto max-w-[320px] px-3.5 py-2 rounded-lg text-[13px] leading-5 shadow-sm"
      :class="toneClass[item.type] || toneClass.info"
      @click="dismiss(item.id)"
    >
      {{ item.text }}
    </button>
  </div>
</template>
