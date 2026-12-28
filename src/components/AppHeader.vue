<script setup>
defineProps({
  title: { type: String, default: '' },
  subtitle: { type: String, default: '' }
})
</script>

<template>
  <header class="sticky top-0 z-10 bg-[#F6F3EC] border-b border-[#EDE7DB]">
    <div class="max-w-[480px] mx-auto px-4 h-12 flex items-center justify-between gap-3">
      <div class="min-w-0">
        <h1 class="text-[15px] font-medium truncate">{{ title }}</h1>
        <p v-if="subtitle" class="text-[11px] text-gray-500 truncate">{{ subtitle }}</p>
      </div>
      <slot name="right" />
    </div>
  </header>
</template>
