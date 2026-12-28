# 第三方组件与许可证

本项目只使用下列开源依赖，全部通过 npm 安装，未复制或改写任何第三方项目源码。
各依赖的许可证全文保存在 `licenses/` 目录。

| 依赖 | 版本 | 用途 | 许可证 | 仓库 | 许可证全文 |
|---|---|---|---|---|---|
| vue | 3.5.48 | 视图框架（运行时） | MIT | https://github.com/vuejs/core | `licenses/vue-LICENSE.txt` |
| vue-router | 5.7.7 | 前端路由，hash 模式（运行时） | MIT | https://github.com/vuejs/router | `licenses/vue-router-LICENSE.txt` |
| @lucide/vue | 1.96.0 | 图标，按需导入（运行时） | ISC（部分图标源自 Feather，MIT） | https://github.com/lucide-icons/lucide | `licenses/lucide-vue-LICENSE.txt` |
| vite | 8.4.6 | 构建与本地开发服务器（开发依赖） | MIT | https://github.com/vitejs/vite | `licenses/vite-LICENSE.md` |
| @vitejs/plugin-vue | 6.1.2 | Vite 的 Vue 单文件组件支持（开发依赖） | MIT | https://github.com/vitejs/vite-plugin-vue | `licenses/vitejs-plugin-vue-LICENSE.txt` |
| tailwindcss | 4.3.5 | 原子化样式（开发依赖） | MIT | https://github.com/tailwindlabs/tailwindcss | `licenses/tailwindcss-LICENSE.txt` |
| @tailwindcss/vite | 4.3.5 | Tailwind 的 Vite 插件（开发依赖） | MIT | https://github.com/tailwindlabs/tailwindcss | `licenses/tailwindcss-vite-LICENSE.txt` |

## 素材说明

- `public/images/*.svg` 均为本项目自绘的矢量示意图，不含任何第三方图片素材。
- 未使用付费模板、付费图标包或来源不明的素材。

## 未引入的候选

- pinia：第一版用 composables 管理状态，暂不引入。
- vite-plugin-singlefile：不需要双击打开构建产物，暂不引入。
