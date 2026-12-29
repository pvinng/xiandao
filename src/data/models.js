// 数据模型常量、状态枚举、状态机与校验规则。
// 字段名与（未来的）云端数据库列名保持一致，换云端时不用改页面代码。

/** 集合名，适配器按集合读写 */
export const COLLECTIONS = {
  PRODUCTS: 'products',
  BATCHES: 'batches',
  ORDERS: 'orders'
}

/** 各集合的主键字段 */
export const KEY_FIELD = {
  products: 'id',
  batches: 'id',
  orders: 'orderNo'
}

/**
 * 订单状态枚举（今天只做三态）
 * pending 待确认 → confirmed 已确认 → ready 已取货
 * 待确认、已确认可取消；已取货与已取消为终态
 */
export const ORDER_STATUS = {
  PENDING: 'pending',
  CONFIRMED: 'confirmed',
  READY: 'ready',
  CANCELLED: 'cancelled'
}

/** 状态展示文案与色调，页面不硬编码颜色 */
export const ORDER_STATUS_META = {
  pending: { label: '待确认', tone: 'amber' },
  confirmed: { label: '已确认', tone: 'blue' },
  ready: { label: '已取货', tone: 'green' },
  cancelled: { label: '已取消', tone: 'gray' }
}

/** 团长允许的状态迁移 */
export const ORDER_TRANSITIONS = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['ready', 'cancelled'],
  ready: [],
  cancelled: []
}

/** 买家允许的状态迁移：只能取消自己的待确认订单 */
export const BUYER_TRANSITIONS = {
  pending: ['cancelled'],
  confirmed: [],
  ready: [],
  cancelled: []
}

/** 操作者身份 */
export const ACTOR = {
  BUYER: 'buyer',
  LEADER: 'leader'
}

export const BATCH_STATUS = {
  OPEN: 'open',
  CLOSED: 'closed',
  DONE: 'done'
}

/**
 * 判断状态迁移是否合法
 * @param {string} from 当前状态
 * @param {string} to 目标状态
 * @param {'buyer'|'leader'} actor 操作者
 */
export function canTransition(from, to, actor = ACTOR.LEADER) {
  const table = actor === ACTOR.BUYER ? BUYER_TRANSITIONS : ORDER_TRANSITIONS
  return (table[from] || []).includes(to)
}

export function isFinalStatus(status) {
  return (ORDER_TRANSITIONS[status] || []).length === 0
}

/** 某状态下某身份可执行的操作列表 */
export function nextStatuses(from, actor = ACTOR.LEADER) {
  const table = actor === ACTOR.BUYER ? BUYER_TRANSITIONS : ORDER_TRANSITIONS
  return table[from] || []
}

const PHONE_RE = /^1[3-9]\d{9}$/

/** 下单人信息校验，返回错误文案；通过返回 null */
export function validateBuyer({ buyerName, buyerPhone, dorm }) {
  if (!buyerName || !String(buyerName).trim()) return '请填写姓名'
  if (String(buyerName).trim().length > 20) return '姓名不超过 20 个字'
  if (!buyerPhone || !PHONE_RE.test(String(buyerPhone).trim())) return '请填写 11 位手机号'
  if (!dorm || !String(dorm).trim()) return '请填写宿舍楼栋'
  if (String(dorm).trim().length > 30) return '宿舍楼栋不超过 30 个字'
  return null
}

/** 单个字段校验，供表单逐项提示 */
export function validateBuyerField(field, value) {
  const text = String(value ?? '').trim()
  if (field === 'buyerName') {
    if (!text) return '请填写姓名'
    if (text.length > 20) return '姓名不超过 20 个字'
    return null
  }
  if (field === 'buyerPhone') {
    if (!text) return '请填写手机号'
    if (!PHONE_RE.test(text)) return '手机号格式不正确，请填 11 位数字'
    return null
  }
  if (field === 'dorm') {
    if (!text) return '请填写宿舍楼栋'
    if (text.length > 30) return '宿舍楼栋不超过 30 个字'
    return null
  }
  if (field === 'remark') {
    if (text.length > 100) return '备注不超过 100 个字'
    return null
  }
  return null
}

/** 价格取值范围（团长端可改，单位：分） */
export const PRICE_MIN = 1
export const PRICE_MAX = 999999

/** 价格校验：必须是 1–999999 的整数（即 ¥0.01–¥9999.99），通过返回 null */
export function validatePrice(price) {
  if (!Number.isInteger(price)) return '价格必须是整数（单位：分）'
  if (price < PRICE_MIN || price > PRICE_MAX) {
    return `价格必须在 ¥${(PRICE_MIN / 100).toFixed(2)}–¥${(PRICE_MAX / 100).toFixed(2)} 之间`
  }
  return null
}

/** 商品校验，返回错误文案；通过返回 null */
export function validateProduct(product) {
  if (!product || !product.id) return '缺少商品 ID'
  if (!product.name || !String(product.name).trim()) return '请填写商品名称'
  if (!product.unit || !String(product.unit).trim()) return '请填写规格'
  const priceError = validatePrice(product.price)
  if (priceError) return priceError
  if (!Number.isInteger(product.stock) || product.stock < 0) return '库存必须是不小于 0 的整数'
  return null
}

/** 库存取值范围（团长端可改） */
export const STOCK_MIN = 0
export const STOCK_MAX = 9999

/** 库存校验：必须是 0–9999 的整数，返回错误文案；通过返回 null */
export function validateStock(stock) {
  if (!Number.isInteger(stock)) return '库存必须是整数'
  if (stock < STOCK_MIN || stock > STOCK_MAX) {
    return `库存必须是 ${STOCK_MIN}–${STOCK_MAX} 之间的整数`
  }
  return null
}
