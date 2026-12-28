// 展示层格式化工具。金额一律以「分」为整数存储，避免小数误差。

/** 分 → 元，保留两位小数，例如 2990 → "29.90" */
export function yuan(fen) {
  const value = Number(fen) || 0
  return (value / 100).toFixed(2)
}

/** 分 → "¥29.90" */
export function formatPrice(fen) {
  return `¥${yuan(fen)}`
}

function pad(n) {
  return String(n).padStart(2, '0')
}

/** 时间戳 → "12月28日 21:00" */
export function formatDateTime(ts) {
  if (!ts) return ''
  const d = new Date(ts)
  return `${d.getMonth() + 1}月${d.getDate()}日 ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

/** 时间戳 → "2026-12-28 21:00:05"（导出对账用） */
export function formatFullDateTime(ts) {
  if (!ts) return ''
  const d = new Date(ts)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(
    d.getMinutes()
  )}:${pad(d.getSeconds())}`
}

/**
 * 倒计时文案
 * @param {number} targetTs 目标时间戳
 * @param {number} now 当前时间戳
 * @returns {{expired:boolean, text:string, remaining:number}}
 */
export function countdown(targetTs, now = Date.now()) {
  const remaining = targetTs - now
  if (remaining <= 0) return { expired: true, text: '已截单', remaining: 0 }
  const totalSeconds = Math.floor(remaining / 1000)
  const h = Math.floor(totalSeconds / 3600)
  const m = Math.floor((totalSeconds % 3600) / 60)
  const s = totalSeconds % 60
  return {
    expired: false,
    text: `${pad(h)}:${pad(m)}:${pad(s)}`,
    remaining
  }
}

/**
 * 商品图地址：相对路径拼上构建基础路径，绝对地址原样返回。
 * 以后图片换成云存储地址时这里不用改。
 */
export function resolveImage(src) {
  if (!src) return ''
  if (/^(https?:|data:|blob:)/.test(src)) return src
  const base = import.meta.env.BASE_URL || './'
  return `${base}${String(src).replace(/^\.?\//, '')}`
}
