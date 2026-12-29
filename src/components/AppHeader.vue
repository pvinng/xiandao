<script setup>
defineProps({
  title: { type: String, default: '' },
  subtitle: { type: String, default: '' }
})
</script>

<template>
  <header class="sticky top-0 lg:top-[72px] z-20 bg-[#F5F1E8]/88 backdrop-blur-xl border-b border-[#143B2A]/8">
    <div
      class="max-w-[480px] lg:max-w-[1120px] mx-auto px-4 lg:px-0 h-[58px] lg:h-auto lg:py-7 flex items-center justify-between gap-3"
    >
      <div class="flex items-center gap-3 min-w-0">
        <slot name="left" />
        <div class="min-w-0">
          <div class="hidden lg:block">
            <p class="eyebrow mb-2.5">XIANGDAO · CAMPUS MARKET</p>
          </div>
          <h1 class="font-display text-[19px] leading-tight lg:text-[30px] text-[#143B2A] truncate">
            {{ title }}
          </h1>
          <p v-if="subtitle" class="mt-0.5 lg:mt-1.5 text-[11px] lg:text-[12.5px] text-[#7A837C] truncate">
            {{ subtitle }}
          </p>
        </div>
      </div>
      <slot name="right" />
    </div>
  </header>
</template>