import { reactive } from 'vue'

// 全局轻提示：任何页面都能调用，不依赖组件层级
const state = reactive({ items: [] })
let seq = 0

export function useToast() {
  function dismiss(id) {
    const index = state.items.findIndex((item) => item.id === id)
    if (index >= 0) state.items.splice(index, 1)
  }

  /**
   * @param {string} text 提示文案
   * @param {'info'|'success'|'error'} type 提示类型
   * @param {number} duration 持续时间（毫秒）
   */
  function show(text, type = 'info', duration = 1800) {
    const id = ++seq
    state.items.push({ id, text, type })
    setTimeout(() => dismiss(id), duration)
  }

  return { toasts: state.items, show, dismiss }
}
