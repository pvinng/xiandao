// 首次访问写入的示例数据。
// 说明：商品与价格均为演示用示例，不代表真实市场行情；图片为自绘 SVG，无第三方素材。

const HOUR = 60 * 60 * 1000

function pad(n, len = 2) {
  return String(n).padStart(len, '0')
}

function batchIdOf(date) {
  return `b-${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}-01`
}

/**
 * 生成种子数据。截单时间取「现在 + 6 小时」，保证演示时始终可下单。
 * @param {number} now 时间戳，默认当前时间
 */
export function buildSeed(now = Date.now()) {
  const start = new Date(now)
  const cutoffAt = now + 6 * HOUR
  const pickupAt = cutoffAt + 16 * HOUR
  const batchId = batchIdOf(start)

  const batch = {
    id: batchId,
    code: 'XD8888',
    title: '今日开团 · 晚间自提',
    cutoffAt,
    pickupAt,
    pickupPlace: '东区宿舍楼下自提点',
    status: 'open',
    ownerName: '团长',
    createdAt: now
  }

  const products = [
    {
      id: 'p-apple',
      name: '冰糖心苹果',
      unit: '5 斤装',
      price: 2990,
      origin: '新疆阿克苏',
      image: 'images/fruits/apple.jpg',
      stock: 40,
      onSale: true,
      batchId,
      intro: '果肉脆甜、带糖心，适合宿舍分着吃。整箱 5 斤，约 12-14 个。'
    },
    {
      id: 'p-orange',
      name: '赣南脐橙',
      unit: '5 斤装',
      price: 2680,
      origin: '江西赣州',
      image: 'images/fruits/orange.jpg',
      stock: 30,
      onSale: true,
      batchId,
      intro: '皮薄多汁、酸甜适口。整箱 5 斤，约 8-10 个。'
    },
    {
      id: 'p-banana',
      name: '高山香蕉',
      unit: '3 斤装',
      price: 1850,
      origin: '云南河口',
      image: 'images/fruits/banana.jpg',
      stock: 25,
      onSale: true,
      batchId,
      intro: '自然熟、不催熟，收到时偏青，放两天更甜。'
    },
    {
      id: 'p-grape',
      name: '巨峰葡萄',
      unit: '2 斤装',
      price: 3200,
      origin: '浙江嘉兴',
      image: 'images/fruits/grape.jpg',
      stock: 20,
      onSale: true,
      batchId,
      intro: '果粒饱满、带果霜，甜中微酸。冷鲜发货，建议当天取。'
    },
    {
      id: 'p-strawberry',
      name: '红颜草莓',
      unit: '1 斤装',
      price: 3990,
      origin: '辽宁丹东',
      image: 'images/fruits/strawberry.jpg',
      stock: 15,
      onSale: true,
      batchId,
      intro: '香气浓、个头匀，盒装 1 斤。易磕碰，务必本人当面取。'
    },
    {
      id: 'p-mango',
      name: '小台芒',
      unit: '3 斤装',
      price: 2490,
      origin: '海南三亚',
      image: 'images/fruits/mango.jpg',
      stock: 18,
      onSale: true,
      batchId,
      intro: '核薄肉厚、纤维少，熟透后甜度高。'
    }
  ]

  return {
    version: 1,
    seededAt: now,
    batches: [batch],
    products,
    orders: []
  }
}
