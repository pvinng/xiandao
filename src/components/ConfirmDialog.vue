<script setup>
defineProps({
  visible: { type: Boolean, default: false },
  title: { type: String, default: '确认操作' },
  description: { type: String, default: '' },
  confirmText: { type: String, default: '确定' },
  cancelText: { type: String, default: '取消' },
  danger: { type: Boolean, default: false }
})

const emit = defineEmits(['confirm', 'cancel'])
</script>

<template>
  <div
    v-if="visible"
    class="modal-backdrop !z-[70]"
    role="dialog"
    aria-modal="true"
    @click.self="emit('cancel')"
  >
    <div class="w-full max-w-[330px] rounded-[26px] bg-[#FFFDF8] p-5 border border-white/70 shadow-[0_24px_60px_-28px_rgba(20,59,42,0.55)]">
      <h3 class="font-display text-[18px] text-[#143B2A]">{{ title }}</h3>
      <p v-if="description" class="mt-2 text-[12.5px] leading-5 text-[#7B877F]">{{ description }}</p>
      <div class="mt-5 flex gap-2.5">
        <button
          type="button"
          class="flex-1 h-10 rounded-full border border-[#143B2A]/14 bg-white text-[13px] font-medium text-[#5C6A61] hover:border-[#143B2A]/30"
          @click="emit('cancel')"
        >
          {{ cancelText }}
        </button>
        <button
          type="button"
          class="flex-1 h-10 rounded-full text-[13px] font-medium text-white"
          :class="danger ? 'bg-[#C4503F] hover:bg-[#B34434]' : 'bg-[#1F8A5B] hover:bg-[#17744C]'"
          @click="emit('confirm')"
        >
          {{ confirmText }}
        </button>
      </div>
    </div>
  </div>
</template>