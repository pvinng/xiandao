// 复制文本到剪贴板。
// 顺序：Clipboard API → textarea + document.execCommand('copy') 兜底。
// 两种方式都失败时返回 false，由调用方弹出可手动复制的预览并全选文本，绝不静默失败。

export async function tryClipboardApi(text) {
  try {
    if (typeof navigator === 'undefined' || !navigator.clipboard) return false
    if (typeof window !== 'undefined' && window.isSecureContext === false) return false
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    // iframe 预览、无权限、非安全上下文等都会走到这里
    return false
  }
}

export function tryExecCommand(text) {
  try {
    if (typeof document === 'undefined' || !document.body) return false
    const area = document.createElement('textarea')
    area.value = text
    area.setAttribute('readonly', '')
    // 放在视口内但不可见，避免部分浏览器因元素不可见而拒绝复制
    area.style.position = 'fixed'
    area.style.top = '0'
    area.style.left = '0'
    area.style.width = '1px'
    area.style.height = '1px'
    area.style.padding = '0'
    area.style.border = 'none'
    area.style.outline = 'none'
    area.style.boxShadow = 'none'
    area.style.background = 'transparent'
    area.style.opacity = '0'
    document.body.appendChild(area)
    area.focus()
    area.select()
    area.setSelectionRange(0, text.length)
    const copied = document.execCommand('copy')
    document.body.removeChild(area)
    return copied === true
  } catch {
    return false
  }
}

/**
 * 尝试复制文本，成功返回 true。
 * @param {string} text
 * @returns {Promise<boolean>}
 */
export async function copyToClipboard(text) {
  if (await tryClipboardApi(text)) return true
  if (tryExecCommand(text)) return true
  return false
}
