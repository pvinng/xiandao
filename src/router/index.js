import { createRouter, createWebHashHistory } from 'vue-router'
import { useUser } from '../composables/useUser'

const routes = [
  { path: '/', name: 'home', component: () => import('../pages/Home.vue'), meta: { title: '今日开团' } },
  { path: '/product/:id', name: 'product', component: () => import('../pages/ProductDetail.vue'), meta: { title: '商品详情' } },
  { path: '/cart', name: 'cart', component: () => import('../pages/Cart.vue'), meta: { title: '购物车' } },
  { path: '/checkout', name: 'checkout', component: () => import('../pages/Checkout.vue'), meta: { title: '确认订单', requiresStudent: true } },
  { path: '/login', name: 'login', component: () => import('../pages/Login.vue'), meta: { title: '登录', authTab: 'student' } },
  { path: '/order-success/:orderNo', name: 'orderSuccess', component: () => import('../pages/OrderSuccess.vue'), meta: { title: '下单成功' } },
  { path: '/orders', name: 'orders', component: () => import('../pages/MyOrders.vue'), meta: { title: '我的订单', requiresStudent: true } },
  { path: '/orders/:orderNo', name: 'orderDetail', component: () => import('../pages/OrderDetail.vue'), meta: { title: '订单详情', requiresStudent: true } },
  { path: '/leader/login', name: 'leaderLogin', component: () => import('../pages/Login.vue'), meta: { title: '团长入口', authTab: 'leader' } },
  { path: '/leader/orders', name: 'leaderOrders', component: () => import('../pages/LeaderOrders.vue'), meta: { title: '团长订单', requiresLeader: true } },
  { path: '/:pathMatch(.*)*', name: 'notFound', component: () => import('../pages/NotFound.vue'), meta: { title: '页面不存在' } }
]

const router = createRouter({
  history: createWebHashHistory(),
  routes,
  scrollBehavior() {
    return { top: 0 }
  }
})

router.beforeEach((to) => {
  const user = useUser()
  if (to.meta.requiresLeader && !user.isLeader.value) {
    return { path: '/leader/login', query: { redirect: to.fullPath } }
  }
  if (to.meta.requiresStudent && !user.isStudent.value && !user.isLeader.value) {
    return { path: '/login', query: { redirect: to.fullPath } }
  }
  return true
})

router.afterEach((to) => {
  document.title = to.meta.title ? `${to.meta.title} · 鲜到` : '鲜到 · 校园水果团购'
})

export default router
