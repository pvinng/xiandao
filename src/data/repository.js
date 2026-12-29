// 数据读写层（仓储）：页面唯一的数据出入口。
//
// 约定：
// 1. 所有方法返回 Promise，页面只用 `await repository.xxx()`，绝不直接碰 localStorage。
// 2. 业务规则（校验、截单判断、扣库存、状态机）全部写在这里，适配器只做存取。
// 3. 换云端时只改 src/data/index.js 里选用的适配器，本文件与页面代码都不动。
//
// 适配器需要实现的接口：
//   name                          字符串，标识数据源
//   ensureSeed(seedFactory)       可选，首次初始化
//   readAll(collection)           读取整个集合
//   readOne(collection, id)       读取单条
//   upsert(collection, item)      新增或覆盖一条
//   remove(collection, id)        删除一条

import {
  COLLECTIONS,
  ORDER_STATUS,
  ORDER_STATUS_META,
  BATCH_STATUS,
  ACTOR,
  canTransition,
  validateBuyer,
  validateProduct,
  validateStock,
  validatePrice
} from './models'
import { makeOrderNo } from '../utils/id'

const { PRODUCTS, BATCHES, ORDERS } = COLLECTIONS

function byCutoffDesc(a, b) {
  return (b.cutoffAt || 0) - (a.cutoffAt || 0)
}

const ACTIVE_GROUP_KEY = 'xiandao:activeGroup:v1'
const GROUP_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

function readActiveGroupId() {
  try {
    return localStorage.getItem(ACTIVE_GROUP_KEY) || ''
  } catch {
    return ''
  }
}

function writeActiveGroupId(id) {
  try {
    if (id) localStorage.setItem(ACTIVE_GROUP_KEY, id)
    else localStorage.removeItem(ACTIVE_GROUP_KEY)
  } catch {
    // 存储不可用时只影响刷新后的记忆
  }
}

/** 给没有 code 的批次补一个稳定口令（如云端旧批次），不写回数据库 */
function ensureBatchCode(batch) {
  if (!batch) return null
  if (batch.code) return batch
  const digits = String(batch.id || '').replace(/[^0-9A-Za-z]/g, '')
  return { ...batch, code: `XD${digits.slice(-4) || '0001'}`.toUpperCase() }
}

function makeGroupCode(existingCodes) {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    let code = ''
    for (let i = 0; i < 6; i += 1) {
      code += GROUP_CODE_ALPHABET[Math.floor(Math.random() * GROUP_CODE_ALPHABET.length)]
    }
    if (!existingCodes.has(code)) return code
  }
  return `XD${Date.now().toString(36).slice(-4).toUpperCase()}`
}

function dateTag(ts) {
  const d = new Date(ts)
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`
}

export function createRepository(adapter) {
  /** 当前开团批次：优先取当前选中的拼团，其次取状态为 open 的最新批次 */
  async function resolveBatch(id) {
    if (id) {
      const found = await adapter.readOne(BATCHES, id)
      return ensureBatchCode(found)
    }

    const activeId = readActiveGroupId()
    if (activeId) {
      const active = await adapter.readOne(BATCHES, activeId)
      if (active) return ensureBatchCode(active)
      writeActiveGroupId('')
    }

    const list = await adapter.readAll(BATCHES)
    if (!list.length) return null
    const open = list.filter((b) => b.status === BATCH_STATUS.OPEN).sort(byCutoffDesc)
    return ensureBatchCode(open[0] || list.slice().sort(byCutoffDesc)[0])
  }

  return {
    /** 当前使用的数据源名称，页面可用于显示「本地演示数据」等提示 */
    source: adapter.name,

    /** 所有拼团批次（含口令） */
    async listGroups() {
      const list = await adapter.readAll(BATCHES)
      return list.map(ensureBatchCode).sort(byCutoffDesc)
    },

    /** 按拼团口令查找并切换当前拼团；找不到返回 null */
    async joinGroupByCode(code) {
      const text = String(code || '').trim().toUpperCase()
      if (!text) return null
      const list = await adapter.readAll(BATCHES)
      const found = list.map(ensureBatchCode).find((b) => String(b.code).toUpperCase() === text)
      if (!found) return null
      writeActiveGroupId(found.id)
      return found
    },

    /** 发起新拼团：生成唯一口令并切换到这个团（本地演示数据可用） */
    async createGroup({ ownerName = '', title = '' } = {}) {
      if (adapter.name === 'cloud') {
        throw new Error('当前云端版暂不支持发起新拼团，请等团长开团')
      }
      const list = await adapter.readAll(BATCHES)
      if (!list.length) throw new Error('当前没有可用的开团批次')
      const base = list.filter((b) => b.status === BATCH_STATUS.OPEN).sort(byCutoffDesc)[0] || list.slice().sort(byCutoffDesc)[0]
      const now = Date.now()
      const cutoffAt = base.cutoffAt > now ? base.cutoffAt : now + 6 * 60 * 60 * 1000
      const pickupAt = base.pickupAt > cutoffAt ? base.pickupAt : cutoffAt + 16 * 60 * 60 * 1000
      const existingCodes = new Set(list.map(ensureBatchCode).map((b) => b.code))
      const code = makeGroupCode(existingCodes)
      const name = String(ownerName || '').trim() || '同学'
      const group = {
        id: `b-${dateTag(now)}-${code}`,
        code,
        title: String(title || '').trim() || `${name}的拼团 · 晚间自提`,
        cutoffAt,
        pickupAt,
        pickupPlace: base.pickupPlace || '东区宿舍楼下自提点',
        status: BATCH_STATUS.OPEN,
        ownerName: name,
        createdAt: now
      }
      await adapter.upsert(BATCHES, group)
      writeActiveGroupId(group.id)
      return ensureBatchCode(group)
    },

    /** 退出当前拼团，回到默认开团批次 */
    async resetGroup() {
      writeActiveGroupId('')
      return resolveBatch()
    },

    /** 上架商品列表，默认只返回在售商品 */
    async listProducts({ includeOffShelf = false, batchId } = {}) {
      const list = await adapter.readAll(PRODUCTS)
      return list
        .filter((p) => (includeOffShelf ? true : p.onSale !== false))
        .filter((p) => (batchId ? p.batchId === batchId : true))
        .sort((a, b) => String(a.id).localeCompare(String(b.id)))
    },

    async getProduct(id) {
      if (!id) return null
      return adapter.readOne(PRODUCTS, id)
    },

    /** 新增或修改商品（团长用，今天不做） */
    async saveProduct(product) {
      const error = validateProduct(product)
      if (error) throw new Error(error)
      return adapter.upsert(PRODUCTS, product)
    },

    /**
     * 团长改库存：必须是 0–9999 的整数。
     * 云端走 set_product_stock 函数，不开放匿名直接 UPDATE 表。
     */
    async setProductStock(id, stock) {
      if (!id) throw new Error('缺少商品 ID')
      const error = validateStock(stock)
      if (error) throw new Error(error)
      const product = await adapter.readOne(PRODUCTS, id)
      if (!product) throw new Error('商品不存在')
      return adapter.upsert(PRODUCTS, { ...product, stock })
    },

    /**
     * 团长改价格：必须是 1–999999 的整数（单位：分）。
     * 云端走 set_product_price 函数，不开放匿名直接 UPDATE 表。
     * 已提交订单里的商品名称与价格是下单时的快照，不受影响。
     */
    async setProductPrice(id, price) {
      if (!id) throw new Error('缺少商品 ID')
      const error = validatePrice(price)
      if (error) throw new Error(error)
      const product = await adapter.readOne(PRODUCTS, id)
      if (!product) throw new Error('商品不存在')
      return adapter.upsert(PRODUCTS, { ...product, price })
    },

    /**
     * 团长上下架。下架后首页列表不再显示该商品；
     * 历史订单里的商品名称与价格是下单时的快照，不受影响。
     * 云端走 set_product_on_sale 函数，不开放匿名直接 UPDATE 表。
     */
    async setProductOnSale(id, onSale) {
      if (!id) throw new Error('缺少商品 ID')
      if (typeof onSale !== 'boolean') throw new Error('上架状态不正确')
      const product = await adapter.readOne(PRODUCTS, id)
      if (!product) throw new Error('商品不存在')
      return adapter.upsert(PRODUCTS, { ...product, onSale })
    },

    /** 不传 id 时返回当前开团批次 */
    async getBatch(id) {
      return resolveBatch(id)
    },

    async saveBatch(batch) {
      if (!batch || !batch.id) throw new Error('缺少批次 ID')
      if (!batch.title) throw new Error('请填写开团标题')
      return adapter.upsert(BATCHES, batch)
    },

    /**
     * 下单：校验截单时间与库存 → 扣库存 → 写订单。
     * 订单里的商品名称与价格是下单时的快照，团长事后改价不影响已下的单。
     *
     * @param {object} payload
     * @param {string} payload.buyerName 姓名
     * @param {string} payload.buyerPhone 手机号
     * @param {string} payload.dorm 宿舍楼栋
     * @param {string} [payload.remark] 备注
     * @param {{productId:string, qty:number}[]} payload.items
     * @param {string} [payload.idemKey] 幂等键：同一次结算会话生成的唯一值，
     *        重复提交时直接返回已创建的订单，避免重复下单
     */
    async createOrder(payload) {
      const { buyerName, buyerPhone, dorm, remark = '', items = [], idemKey = '' } = payload || {}

      // 幂等：同一结算会话已下过单，直接返回原订单
      if (idemKey) {
        const all = await adapter.readAll(ORDERS)
        const existing = all.find((o) => o.idemKey === idemKey)
        if (existing) return existing
      }

      const buyerError = validateBuyer({ buyerName, buyerPhone, dorm })
      if (buyerError) throw new Error(buyerError)

      if (!Array.isArray(items) || items.length === 0) throw new Error('购物车是空的')

      const batch = await resolveBatch()
      if (!batch) throw new Error('当前没有开团批次')
      if (batch.status !== BATCH_STATUS.OPEN) throw new Error('本期已截单，请等下一期')
      if (Date.now() >= batch.cutoffAt) throw new Error('已过截单时间，本期不再接单')

      // 逐项校验并生成快照
      const snapshot = []
      for (const row of items) {
        const qty = Number(row.qty)
        if (!Number.isInteger(qty) || qty <= 0) throw new Error('商品数量必须是不小于 1 的整数')
        const product = await adapter.readOne(PRODUCTS, row.productId)
        if (!product || product.onSale === false) throw new Error('有商品已下架，请刷新后重试')
        if (product.stock < qty) {
          throw new Error(`「${product.name}」库存不足，仅剩 ${product.stock} 份`)
        }
        snapshot.push({
          productId: product.id,
          name: product.name,
          unit: product.unit,
          price: product.price,
          qty,
          subtotal: product.price * qty
        })
      }

      const totalAmount = snapshot.reduce((sum, it) => sum + it.subtotal, 0)

      // 先扣库存再写订单。localStorage 下这两步不是原子操作，
      // 若中途失败可能少扣库存；接云端后改用数据库事务或 RPC 解决。
      for (const it of snapshot) {
        const product = await adapter.readOne(PRODUCTS, it.productId)
        await adapter.upsert(PRODUCTS, { ...product, stock: product.stock - it.qty })
      }

      const order = {
        orderNo: makeOrderNo(),
        idemKey: String(idemKey || ''),
        batchId: batch.id,
        buyerName: String(buyerName).trim(),
        buyerPhone: String(buyerPhone).trim(),
        dorm: String(dorm).trim(),
        items: snapshot,
        totalAmount,
        status: ORDER_STATUS.PENDING,
        createdAt: Date.now(),
        remark: String(remark || '').trim()
      }

      return adapter.upsert(ORDERS, order)
    },

    /** 订单列表；传 buyerPhone 只返回该同学自己的订单，传 batchId 按拼团筛选 */
    async listOrders({ buyerPhone, batchId } = {}) {
      const list = await adapter.readAll(ORDERS)
      return list
        .filter((o) => (buyerPhone ? o.buyerPhone === buyerPhone : true))
        .filter((o) => (batchId ? o.batchId === batchId : true))
        .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
    },

    async getOrder(orderNo) {
      if (!orderNo) return null
      return adapter.readOne(ORDERS, orderNo)
    },

    /**
     * 状态流转；非法迁移直接抛错，取消时回滚库存。
     * @param {string} orderNo 订单号
     * @param {string} nextStatus 目标状态
     * @param {{actor?:'buyer'|'leader'}} options actor 决定允许的迁移表
     */
    async updateOrderStatus(orderNo, nextStatus, { actor = ACTOR.LEADER } = {}) {
      const order = await adapter.readOne(ORDERS, orderNo)
      if (!order) throw new Error('订单不存在')
      if (!canTransition(order.status, nextStatus, actor)) {
        const who = actor === ACTOR.BUYER ? '买家' : '团长'
        const from = ORDER_STATUS_META[order.status]?.label || order.status
        const to = ORDER_STATUS_META[nextStatus]?.label || nextStatus
        throw new Error(`${who}不能把订单从「${from}」改为「${to}」`)
      }

      if (nextStatus === ORDER_STATUS.CANCELLED) {
        for (const it of order.items || []) {
          const product = await adapter.readOne(PRODUCTS, it.productId)
          if (product) {
            await adapter.upsert(PRODUCTS, { ...product, stock: product.stock + it.qty })
          }
        }
      }

      return adapter.upsert(ORDERS, { ...order, status: nextStatus })
    }
  }
}
