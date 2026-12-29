import { reactive, computed, watch } from 'vue'

const STORAGE_KEY = 'xiandao:cart:v1'

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

const state = reactive({
  items: load()
})

watch(
  () => state.items,
  (items) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
    } catch {
      // 存储写满或被禁用时忽略，不影响当前会话使用
    }
  },
  { deep: true }
)

function findIndex(productId) {
  return state.items.findIndex((it) => it.productId === productId)
}

export function useCart() {
  const count = computed(() => state.items.reduce((sum, it) => sum + it.qty, 0))

  const totalAmount = computed(() =>
    state.items.reduce((sum, it) => sum + it.price * it.qty, 0)
  )

  function add(product, qty = 1) {
    const index = findIndex(product.id)
    if (index >= 0) {
      state.items[index].qty += qty
    } else {
      state.items.push({
        productId: product.id,
        name: product.name,
        unit: product.unit,
        price: product.price,
        image: product.image,
        qty
      })
    }
  }

  function setQty(productId, qty) {
    const index = findIndex(productId)
    if (index < 0) return
    if (qty <= 0) {
      state.items.splice(index, 1)
    } else {
      state.items[index].qty = qty
    }
  }

  function remove(productId) {
    const index = findIndex(productId)
    if (index >= 0) state.items.splice(index, 1)
  }

  function clear() {
    state.items.splice(0, state.items.length)
  }

  /** 用最新商品数据刷新购物车里的名称、规格、价格和图片（团长改价后及时生效） */
  function syncFromProducts(productMap) {
    for (const it of state.items) {
      const p = productMap?.[it.productId]
      if (!p) continue
      if (it.name !== p.name) it.name = p.name
      if (it.unit !== p.unit) it.unit = p.unit
      if (it.price !== p.price) it.price = p.price
      if (it.image !== p.image) it.image = p.image
    }
  }

  return { items: state.items, count, totalAmount, add, setQty, remove, clear, syncFromProducts }
}
