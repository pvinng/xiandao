import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import { initData } from './data'
import './styles/main.css'

async function bootstrap() {
  try {
    await initData()
  } catch (err) {
    // 初始化失败不阻塞启动，页面会显示具体的错误提示
    console.error('[xiandao] 数据初始化失败：', err)
  }
  createApp(App).use(router).mount('#app')
}

bootstrap()
