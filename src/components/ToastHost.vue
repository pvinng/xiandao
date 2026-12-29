<script setup>
import { useToast } from '../composables/useToast'

const { toasts, dismiss } = useToast()

const toneClass = {
  info: 'bg-[#173D2B] text-white',
  success: 'bg-[#1F8A5B] text-white',
  error: 'bg-[#B84232] text-white'
}
</script>

<template>
  <div class="fixed bottom-[86px] lg:bottom-auto lg:top-24 inset-x-0 z-[60] flex flex-col items-center gap-2 px-4 pointer-events-none">
    <button
      v-for="item in toasts"
      :key="item.id"
      type="button"
      class="pointer-events-auto max-w-[320px] px-4 py-2.5 rounded-full text-[12.5px] leading-5 shadow-[0_18px_36px_-18px_rgba(20,59,42,0.65)]"
      :class="toneClass[item.type] || toneClass.info"
      @click="dismiss(item.id)"
    >
      {{ item.text }}
    </button>
  </div>
</template>