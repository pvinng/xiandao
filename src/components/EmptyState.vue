<script setup>
import { Inbox } from '@lucide/vue'

defineProps({
  text: { type: String, default: '这里还没有内容' },
  hint: { type: String, default: '' }
})
</script>

<template>
  <div class="py-16 px-6 flex flex-col items-center text-center">
    <span class="w-14 h-14 rounded-full bg-[#E8F0E9] flex items-center justify-center mb-4">
      <Inbox :size="24" class="text-[#7FA08D]" />
    </span>
    <p class="font-display text-[17px] text-[#143B2A]">{{ text }}</p>
    <p v-if="hint" class="mt-1.5 text-[12px] leading-5 text-[#8B978E]">{{ hint }}</p>
    <div class="mt-5">
      <slot />
    </div>
  </div>
</template>