<script setup>
defineProps({
  title: { type: String, default: '' },
  subtitle: { type: String, default: '' }
})
</script>

<template>
  <header class="sticky top-0 lg:top-[68px] z-10 bg-[#F6F3EC]/95 backdrop-blur border-b border-[#EDE7DB]">
    <div class="max-w-[480px] lg:max-w-[1120px] mx-auto px-4 lg:px-0 h-12 lg:h-16 flex items-center justify-between gap-3">
      <div class="min-w-0">
        <h1 class="text-[15px] lg:text-[22px] lg:font-semibold lg:text-[#173D2B] truncate">{{ title }}</h1>
        <p v-if="subtitle" class="text-[11px] lg:text-[12px] text-gray-500 truncate">{{ subtitle }}</p>
      </div>
      <slot name="right" />
    </div>
  </header>
</template>