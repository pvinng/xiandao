// 数据源装配点：页面与 repository.js 都不需要知道数据存在哪里。
//
// 现在：WorkBuddy 云服务（跨设备同步）
// 兜底：云端初始化或读写失败时，自动回退到 localStorage，并让页面显示提示，绝不白屏。

import { reactive } from 'vue'
import { createLocalAdapter } from './adapters/local'
import { createCloudAdapter } from './adapters/cloud'
import { createRepository } from './repository'
import { buildSeed } from './seed'

const local = createLocalAdapter()

/** 数据源状态，供页面提示用 */
export const dataStatus = reactive({
  /** 当前实际使用的数据源：cloud / local */
  source: 'local',
  /** 是否已从云端回退到本地 */
  degraded: false,
  /** 回退原因（给用户看的中文） */
  message: ''
})

let current = local
let cloud = null

// 原来绑定 WorkBuddy 云服务的站点直接走云端；
// 其他域名只有在构建时配置了 VITE_CLOUD_ENDPOINT（中转服务地址）才走云端，
// 否则跨域访问必然失败，直接用本机演示数据，避免启动时等待超时。
const cloudAllowed =
  window.location.hostname.endsWith('.workbuddy.host') ||
  window.location.hostname.endsWith('.pages.dev') ||
  Boolean(import.meta.env.VITE_CLOUD_ENDPOINT)

if (cloudAllowed) {
  try {
    cloud = createCloudAdapter()
    current = cloud
    dataStatus.source = cloud.name
  } catch (err) {
    dataStatus.degraded = true
    dataStatus.message = '云端初始化失败，已改用本机数据'
    console.error('[xiandao] 云端适配器初始化失败：', err)
  }
} else {
  dataStatus.source = local.name
  dataStatus.degraded = true
  dataStatus.message = '演示版：当前数据只保存在这台设备，换手机或浏览器不同步'
}

/** 云端出错 → 切回本地，并保证本地有种子数据，避免页面空白 */
async function degrade(err) {
  if (current === local) return
  console.error('[xiandao] 云端读写失败，回退本机数据：', err)
  current = local
  dataStatus.source = local.name
  dataStatus.degraded = true
  dataStatus.message = '云端同步失败，已改用本机数据（本次操作只保存在这台设备）'
  try {
    await local.ensureSeed(buildSeed)
  } catch {
    // 本地也写不进去时，页面会拿到具体错误提示
  }
}

async function call(method, ...args) {
  if (current === cloud) {
    try {
      return await cloud[method](...args)
    } catch (err) {
      await degrade(err)
      return local[method](...args)
    }
  }
  return local[method](...args)
}

const adapter = {
  get name() {
    return current.name
  },
  ensureSeed: (seedFactory) => call('ensureSeed', seedFactory),
  readAll: (collection) => call('readAll', collection),
  readOne: (collection, id) => call('readOne', collection, id),
  upsert: (collection, item) => call('upsert', collection, item),
  remove: (collection, id) => call('remove', collection, id)
}

/** 页面唯一的数据入口 */
export const repository = createRepository(adapter)

/** 当前数据源名称（可能随回退变化，页面请用 dataStatus） */
export const dataSource = adapter.name

/** 应用启动时调用一次：云端检查数据是否就绪，本地首次访问写入示例数据 */
export async function initData() {
  return adapter.ensureSeed(buildSeed)
}
