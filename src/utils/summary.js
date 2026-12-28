// 团长端汇总与对账文本：全部是纯函数，数字一律由订单明细实时计算，不写死任何值。
// 有效订单（待确认 / 已确认 / 已取货）计入应收；已取消订单单独统计，不计入应收。

import { ORDER_STATUS } from '../data/models'
import { formatDateTime, yuan } from './format'

function isCancelled(order) {
  return order.status === ORDER_STATUS.CANCELLED
}

/** 有效订单：排除已取消 */
export function validOrders(orders = []) {
  return orders.filter((o) => !isCancelled(o))
}

/** 已取消订单 */
export function cancelledOrders(orders = []) {
  return orders.filter(isCancelled)
}

function itemAmount(it) {
  return Number(it.subtotal ?? it.price * it.qty) || 0
}

function itemQty(it) {
  return Number(it.qty) || 0
}

function sumQty(order) {
  return (order.items || []).reduce((s, it) => s + itemQty(it), 0)
}

/** 对账文本要发到微信群，手机号只留前 3 后 4，避免泄露同学隐私 */
export function maskPhone(phone) {
  const text = String(phone || '')
  if (text.length !== 11) return text
  return `${text.slice(0, 3)}****${text.slice(7)}`
}

/**
 * 按商品汇总：每种水果的「有效份数 / 已取消份数」与有效金额。
 * 已取消金额只用于展示，不计入应收。
 */
export function summarizeByProduct(orders = []) {
  const map = new Map()
  for (const order of orders) {
    const cancelled = isCancelled(order)
    for (const it of order.items || []) {
      const key = it.productId || it.name
      const row = map.get(key) || {
        productId: key,
        name: it.name,
        unit: it.unit,
        qty: 0,
        amount: 0,
        cancelledQty: 0,
        cancelledAmount: 0
      }
      if (cancelled) {
        row.cancelledQty += itemQty(it)
        row.cancelledAmount += itemAmount(it)
      } else {
        row.qty += itemQty(it)
        row.amount += itemAmount(it)
      }
      map.set(key, row)
    }
  }
  return [...map.values()].sort(
    (a, b) =>
      b.qty - a.qty ||
      b.cancelledQty - a.cancelledQty ||
      String(a.name).localeCompare(String(b.name))
  )
}

/**
 * 按人汇总：每个同学的有效应付金额，以及已取消的订单与数量。
 * 同一人的多张有效订单会合并；已取消订单单独列出，不计入应收。
 */
export function summarizeByBuyer(orders = []) {
  const map = new Map()
  for (const order of orders) {
    const key = order.buyerPhone || order.buyerName
    let row = map.get(key)
    if (!row) {
      row = {
        key,
        buyerName: order.buyerName,
        buyerPhone: order.buyerPhone,
        dorm: order.dorm,
        orderNos: [],
        remarks: [],
        items: new Map(),
        totalAmount: 0,
        cancelledOrders: [],
        cancelledAmount: 0,
        cancelledQty: 0
      }
      map.set(key, row)
    }

    if (isCancelled(order)) {
      row.cancelledOrders.push({
        orderNo: order.orderNo,
        createdAt: order.createdAt,
        totalAmount: Number(order.totalAmount) || 0,
        remark: order.remark || '',
        qty: sumQty(order),
        items: (order.items || []).map((it) => ({
          productId: it.productId || it.name,
          name: it.name,
          unit: it.unit,
          qty: itemQty(it),
          amount: itemAmount(it)
        }))
      })
      row.cancelledAmount += Number(order.totalAmount) || 0
      row.cancelledQty += sumQty(order)
      continue
    }

    row.orderNos.push(order.orderNo)
    if (order.remark) row.remarks.push(order.remark)
    row.totalAmount += Number(order.totalAmount) || 0
    for (const it of order.items || []) {
      const itemKey = it.productId || it.name
      const item = row.items.get(itemKey) || {
        productId: itemKey,
        name: it.name,
        unit: it.unit,
        qty: 0,
        amount: 0
      }
      item.qty += itemQty(it)
      item.amount += itemAmount(it)
      row.items.set(itemKey, item)
    }
  }

  return [...map.values()]
    .map((row) => ({
      ...row,
      items: [...row.items.values()].sort((a, b) => b.qty - a.qty),
      orderCount: row.orderNos.length,
      cancelledOrders: row.cancelledOrders.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
    }))
    .sort(
      (a, b) =>
        b.totalAmount - a.totalAmount || String(a.buyerName).localeCompare(String(b.buyerName))
    )
}

/** 整体合计：有效与已取消分开 */
export function summarizeTotal(orders = []) {
  const valid = validOrders(orders)
  const cancelled = cancelledOrders(orders)
  const amountOf = (list) => list.reduce((s, o) => s + (Number(o.totalAmount) || 0), 0)
  const qtyOf = (list) => list.reduce((s, o) => s + sumQty(o), 0)
  return {
    orderCount: valid.length,
    qty: qtyOf(valid),
    amount: amountOf(valid),
    cancelledCount: cancelled.length,
    cancelledQty: qtyOf(cancelled),
    cancelledAmount: amountOf(cancelled)
  }
}

/**
 * 生成可直接粘贴到微信群的对账文本：商品汇总 + 每人明细 + 已取消订单。
 * @param {{orders:object[], batch?:object|null}} params
 */
export function buildReconcileText({ orders = [], batch = null } = {}) {
  const total = summarizeTotal(orders)
  const products = summarizeByProduct(orders)
  const buyers = summarizeByBuyer(orders)
  const cancelled = cancelledOrders(orders).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))

  const lines = []
  lines.push(`【鲜到对账】${batch ? batch.title : '本期开团'}`)
  if (batch) {
    lines.push(`取货：${formatDateTime(batch.pickupAt)} · ${batch.pickupPlace}`)
  }
  lines.push(`有效订单 ${total.orderCount} 单，合计 ¥${yuan(total.amount)}`)
  if (total.cancelledCount > 0) {
    lines.push(`（另有 ${total.cancelledCount} 单已取消，见文末）`)
  }

  lines.push('')
  lines.push('一、商品汇总')
  if (!products.length) {
    lines.push('暂无订单')
  } else {
    products.forEach((p, i) => {
      lines.push(`${i + 1}. ${p.name}（${p.unit}）× ${p.qty} 份　¥${yuan(p.amount)}`)
    })
  }

  lines.push('')
  lines.push('二、每人明细')
  if (!buyers.length) {
    lines.push('暂无订单')
  } else {
    buyers.forEach((b, i) => {
      lines.push(`${i + 1}. ${b.buyerName}｜${b.dorm}｜${maskPhone(b.buyerPhone)}`)
      if (b.items.length) {
        b.items.forEach((it) => {
          lines.push(`　${it.name} × ${it.qty}　¥${yuan(it.amount)}`)
        })
      }
      if (b.remarks.length) {
        lines.push(`　备注：${b.remarks.join('；')}`)
      }
      lines.push(`　应付 ¥${yuan(b.totalAmount)}`)
      if (b.cancelledOrders.length) {
        lines.push(`　已取消 ${b.cancelledOrders.length} 单 / ${b.cancelledQty} 份，不计入应收`)
      }
    })
  }

  if (cancelled.length) {
    lines.push('')
    lines.push('三、已取消订单（不计入应收）')
    cancelled.forEach((o, i) => {
      lines.push(`${i + 1}. ${o.orderNo}｜${o.buyerName}`)
    })
  }

  lines.push('')
  lines.push('请核对金额后转账，取货时凭订单号核对。')
  return lines.join('\n')
}
