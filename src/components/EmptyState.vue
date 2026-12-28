<script setup>
import { Inbox } from '@lucide/vue'

defineProps({
  text: { type: String, default: '这里还没有内容' },
  hint: { type: String, default: '' }
})
</script>

<template>
  <div class="py-16 px-6 flex flex-col items-center text-center">
    <Inbox :size="40" class="text-gray-300 mb-3" />
    <p class="text-[14px] text-gray-500">{{ text }}</p>
    <p v-if="hint" class="mt-1 text-[12px] text-gray-400">{{ hint }}</p>
    <div class="mt-4">
      <slot />
    </div>
  </div>
</template>
