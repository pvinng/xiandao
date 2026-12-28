// 数据源装配点：换云端只改这里的适配器，页面与 repository.js 都不用动。
//
// 现在：localStorage（单机演示）
// 以后：把下面这行换成云端适配器，例如
//   import { createSupabaseAdapter } from './adapters/cloud'
//   const adapter = createSupabaseAdapter({ url, anonKey })

import { createLocalAdapter } from './adapters/local'
import { createRepository } from './repository'
import { buildSeed } from './seed'

const adapter = createLocalAdapter()

/** 页面唯一的数据入口 */
export const repository = createRepository(adapter)

/** 当前数据源名称 */
export const dataSource = adapter.name

/** 应用启动时调用一次：首次访问写入示例商品与开团批次 */
export async function initData() {
  if (typeof adapter.ensureSeed !== 'function') return false
  return adapter.ensureSeed(buildSeed)
}
