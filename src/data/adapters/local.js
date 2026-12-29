// localStorage 适配器：只负责「按集合读写」，不含任何业务规则。
// 业务规则（校验、扣库存、状态机）统一写在 repository.js，换云端后依然生效。

import { COLLECTIONS, KEY_FIELD } from '../models'

const DB_KEY = 'xiandao:db:v1'

function emptyDb() {
  return {
    version: 1,
    seededAt: 0,
    [COLLECTIONS.PRODUCTS]: [],
    [COLLECTIONS.BATCHES]: [],
    [COLLECTIONS.ORDERS]: []
  }
}

function readDb() {
  try {
    const raw = localStorage.getItem(DB_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return null
    return { ...emptyDb(), ...parsed }
  } catch {
    return null
  }
}

function writeDb(db) {
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(db))
  } catch {
    throw new Error('本地存储写入失败，可能是浏览器隐私模式或空间已满')
  }
}

function requireDb() {
  const db = readDb()
  if (!db) throw new Error('数据尚未初始化，请刷新页面重试')
  return db
}

function clone(value) {
  return value === null || value === undefined ? value : JSON.parse(JSON.stringify(value))
}

export function createLocalAdapter() {
  return {
    name: 'local',

    /**
     * 首次访问写入种子数据；旧版本本地数据只补齐新增商品，
     * 不改动已有商品的库存、价格、上下架状态和订单。
     */
    async ensureSeed(seedFactory) {
      const seed = seedFactory()
      const existing = readDb()
      if (!existing) {
        writeDb(seed)
        return true
      }
      if ((Number(existing.version) || 1) < seed.version) {
        const products = Array.isArray(existing.products) ? existing.products : []
        const ids = new Set(products.map((p) => p.id))
        const batch = (existing.batches || []).find((b) => b.status === 'open') || (existing.batches || [])[0]
        const missing = seed.products
          .filter((p) => !ids.has(p.id))
          .map((p) => ({ ...p, batchId: batch ? batch.id : p.batchId }))
        existing.products = [...products, ...missing]
        existing.version = seed.version
        writeDb(existing)
        return true
      }
      return false
    },

    async readAll(collection) {
      const db = requireDb()
      const list = db[collection]
      return Array.isArray(list) ? clone(list) : []
    },

    async readOne(collection, id) {
      const key = KEY_FIELD[collection]
      const list = await this.readAll(collection)
      return list.find((item) => item[key] === id) || null
    },

    async upsert(collection, item) {
      const key = KEY_FIELD[collection]
      const db = requireDb()
      const list = Array.isArray(db[collection]) ? db[collection] : []
      const index = list.findIndex((row) => row[key] === item[key])
      const next = clone(item)
      if (index >= 0) list[index] = next
      else list.push(next)
      db[collection] = list
      writeDb(db)
      return clone(next)
    },

    async remove(collection, id) {
      const key = KEY_FIELD[collection]
      const db = requireDb()
      const list = Array.isArray(db[collection]) ? db[collection] : []
      db[collection] = list.filter((row) => row[key] !== id)
      writeDb(db)
      return true
    }
  }
}
