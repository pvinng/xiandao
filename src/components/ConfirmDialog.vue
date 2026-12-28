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
    class="fixed inset-0 z-40 bg-black/40 flex items-center justify-center px-6"
    role="dialog"
    aria-modal="true"
    @click.self="emit('cancel')"
  >
    <div class="w-full max-w-[320px] rounded-xl bg-white p-4">
      <h3 class="text-[15px] font-medium text-gray-900">{{ title }}</h3>
      <p v-if="description" class="mt-1.5 text-[13px] leading-5 text-gray-500">{{ description }}</p>
      <div class="mt-4 flex gap-2">
        <button
          type="button"
          class="flex-1 py-2 rounded-[14px] border border-gray-200 text-[13px] text-gray-600"
          @click="emit('cancel')"
        >
          {{ cancelText }}
        </button>
        <button
          type="button"
          class="flex-1 py-2 rounded-[14px] text-[13px] text-white"
          :class="danger ? 'bg-red-600' : 'bg-green-600'"
          @click="emit('confirm')"
        >
          {{ confirmText }}
        </button>
      </div>
    </div>
  </div>
</template>
