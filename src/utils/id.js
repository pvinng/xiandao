// 订单号与幂等键生成。

function pad(n, len = 2) {
  return String(n).padStart(len, '0')
}

/** 订单号：XD + 日期 + 时间 + 随机后缀，便于人工核对与微信群沟通 */
export function makeOrderNo(date = new Date()) {
  const day = `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}`
  const time = `${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase()
  return `XD${day}${time}${rand}`
}

/** 幂等键：一次结算会话一个值，防止重复提交产生多张订单 */
export function makeIdemKey() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `k-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}
