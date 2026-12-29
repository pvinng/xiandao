// 云端适配器：基于 WorkBuddy 云服务（PostgREST），实现与 localStorage 适配器完全相同的接口。
//
// 权限收敛（演示阶段）：
//   products / batches  匿名只读
//   orders              匿名可读、可新增；不允许删除
//   库存、价格与上下架    平台禁止匿名 UPDATE，只能走数据库函数
//                       set_product_stock / set_product_price / set_product_on_sale
//   订单状态            set_order_status
// 因此本适配器把「改库存」「改价格」「上下架」「改状态」翻译成函数调用，
// repository.js 与页面代码都不用改。

import { createWorkBuddyCloud } from '@tencent-ai/workbuddy-cloud-sdk'
import { COLLECTIONS } from '../models'
import { cloudPublicConfig } from '../cloudConfig'

const { PRODUCTS, BATCHES, ORDERS } = COLLECTIONS

/** 各集合主键对应的数据库列名 */
const PK_COLUMN = {
  [PRODUCTS]: 'id',
  [BATCHES]: 'id',
  [ORDERS]: 'order_no'
}

function toProduct(row) {
  return {
    id: row.id,
    name: row.name,
    unit: row.unit,
    price: Number(row.price),
    origin: row.origin || '',
    image: row.image || '',
    stock: Number(row.stock),
    onSale: row.on_sale !== false,
    batchId: row.batch_id || '',
    intro: row.intro || ''
  }
}

function toBatch(row) {
  return {
    id: row.id,
    code: row.code || '',
    title: row.title,
    cutoffAt: Number(row.cutoff_at),
    pickupAt: Number(row.pickup_at),
    pickupPlace: row.pickup_place || '',
    status: row.status,
    ownerName: row.owner_name || ''
  }
}

function toOrder(row) {
  return {
    orderNo: row.order_no,
    idemKey: row.idem_key || '',
    batchId: row.batch_id || '',
    buyerName: row.buyer_name,
    buyerPhone: row.buyer_phone,
    dorm: row.dorm,
    items: Array.isArray(row.items) ? row.items : [],
    totalAmount: Number(row.total_amount),
    status: row.status,
    createdAt: Number(row.created_at),
    remark: row.remark || ''
  }
}

const FROM_ROW = {
  [PRODUCTS]: toProduct,
  [BATCHES]: toBatch,
  [ORDERS]: toOrder
}

/** 把底层错误翻译成用户能看懂的中文，不把原始报文抛给页面 */
function wrapError(error, fallback) {
  const code = error?.code || ''
  const message = error?.message || ''
  if (code === '42501') return new Error('云端权限不足，无法完成该操作')
  if (code === '42P01') return new Error('云端数据表尚未创建')
  if (code === '23505') return new Error('数据已存在，请勿重复提交')
  if (/fetch|network|timeout/i.test(message)) return new Error('网络异常，暂时连不上云端')
  return new Error(message || fallback)
}

export function createCloudAdapter(config = cloudPublicConfig) {
  const cloud = createWorkBuddyCloud({
    endpoint: config.endpoint,
    oauthRelayBaseUrl: config.oauthRelayBaseUrl,
    publishableKey: config.publishableKey
  })
  const db = cloud.database

  async function selectAll(collection) {
    const { data, error } = await db.from(collection).select('*')
    if (error) throw wrapError(error, '云端读取失败')
    return (data || []).map(FROM_ROW[collection])
  }

  async function selectOne(collection, id) {
    const { data, error } = await db
      .from(collection)
      .select('*')
      .eq(PK_COLUMN[collection], id)
      .maybeSingle()
    if (error) throw wrapError(error, '云端读取失败')
    return data ? FROM_ROW[collection](data) : null
  }

  /** 订单：已存在则只改状态（走函数），不存在则新增（走函数） */
  async function upsertOrder(order) {
    const existing = await selectOne(ORDERS, order.orderNo)

    if (existing) {
      const { data, error } = await db.rpc('set_order_status', {
        p_order_no: order.orderNo,
        p_status: order.status
      })
      if (error) throw wrapError(error, '订单状态更新失败')
      return { ...existing, status: data || order.status }
    }

    const { data, error } = await db.rpc('insert_order', { p_order: order })
    if (error) {
      // 幂等键冲突：同一次结算被重复提交，直接返回已存在的订单
      if (error.code === '23505') {
        const all = await selectAll(ORDERS)
        const same = all.find((o) => o.idemKey && o.idemKey === order.idemKey)
        if (same) return same
      }
      throw wrapError(error, '下单失败')
    }
    return toOrder(data)
  }

  /**
   * 商品：演示阶段只允许改库存、价格与上下架，且都走数据库函数，
   * 不开放匿名直接 UPDATE 表。新增、删除一律拒绝（商品由后台初始化）。
   * 只在字段确实变化时才调用对应函数，下单扣库存不会误触价格或上下架。
   */
  async function updateProduct(product) {
    const existing = await selectOne(PRODUCTS, product.id)
    if (!existing) throw new Error('云端没有这个商品，演示阶段商品由后台维护')

    let next = existing

    if (Number(product.stock) !== existing.stock) {
      const { data, error } = await db.rpc('set_product_stock', {
        p_id: product.id,
        p_stock: Number(product.stock)
      })
      if (error) throw wrapError(error, '库存更新失败')
      next = { ...next, stock: typeof data === 'number' ? data : Number(product.stock) }
    }

    if (Number(product.price) !== existing.price) {
      const nextPrice = Number(product.price)
      const { data, error } = await db.rpc('set_product_price', {
        p_id: product.id,
        p_price: nextPrice
      })
      if (error) throw wrapError(error, '价格更新失败')
      next = { ...next, price: typeof data === 'number' ? data : nextPrice }
    }

    if (product.onSale !== existing.onSale) {
      const want = product.onSale === true
      const { data, error } = await db.rpc('set_product_on_sale', {
        p_id: product.id,
        p_on_sale: want
      })
      if (error) throw wrapError(error, '上下架失败')
      next = { ...next, onSale: data === true }
    }

    return next
  }

  return {
    name: 'cloud',

    /** 云端商品由后台初始化；这里只做检查，缺数据时抛错，由 index.js 回退本地 */
    async ensureSeed() {
      const list = await selectAll(PRODUCTS)
      if (!list.length) throw new Error('云端商品数据尚未初始化')
      return false
    },

    async readAll(collection) {
      return selectAll(collection)
    },

    async readOne(collection, id) {
      if (!id) return null
      return selectOne(collection, id)
    },

    async upsert(collection, item) {
      if (collection === ORDERS) return upsertOrder(item)
      if (collection === PRODUCTS) return updateProduct(item)
      throw new Error('云端不支持修改开团信息')
    },

    async remove() {
      throw new Error('云端不支持删除数据')
    }
  }
}
