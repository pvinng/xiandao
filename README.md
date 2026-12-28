# 鲜到 · 校园水果团购

面向校园团购场景的移动端网页：同学看今日开团、加入购物车、下单；团长看全部订单并导出对账。

## 运行

需要 Node.js ≥ 20.19 或 ≥ 22.12。

```bash
npm install      # 安装依赖
npm run dev      # 本地开发，http://localhost:5173
npm run build    # 构建静态产物到 dist/
npm run preview  # 本地预览构建产物，http://localhost:4173
```

手机与电脑在同一 WiFi 下，可用 `http://<电脑局域网 IP>:5173` 打开。

## 目录

```
index.html              唯一入口
vite.config.js          Vite 配置（Tailwind 插件、相对基础路径）
src/
  main.js               启动：初始化数据 → 挂载应用
  App.vue               根布局：页面容器 + 轻提示 + 底部导航
  router/index.js       路由表（hash 模式）与团长守卫
  pages/                页面，一个文件对应一条路由
  components/           公共组件
  composables/          状态与副作用（购物车、身份、轻提示）
  data/                 数据层，页面唯一的数据出入口
    index.js            装配点：换数据源只改这里
    repository.js       读写接口 + 业务规则（校验、扣库存、状态机）
    adapters/local.js   localStorage 实现
    models.js           数据模型常量、状态枚举、状态机
    seed.js             首次访问写入的示例数据
  utils/                金额与日期格式化、订单号生成
public/images/          自绘 SVG 商品图
licenses/               第三方依赖许可证全文
```

## 团长入口

首页右上角「团长」→ 输入口令 `xiandao2026` → 进入团长订单页。

- 登录态存 `sessionStorage`，关闭标签页即失效；团长页右上角可退出。
- 口令是前端硬编码的演示口令，只能防误触，不具备真实安全性；正式上线应改为后端校验。

## 数据层约定

- 页面只调用 `await repository.xxx()`，不直接读写 `localStorage`。
- 金额一律以「分」为整数存储。
- 订单里的商品名称与价格是下单时的快照，事后改价不影响已下的单。
- 数据源装配在 `src/data/index.js`：默认走 WorkBuddy 云服务，云端出错自动回退 localStorage 并在页面顶部提示。
- 换别的云端数据库时只需新增 `src/data/adapters/cloud.js` 的替代实现并修改 `src/data/index.js`，
  页面与 `repository.js` 不需要改动。

## TODO（正式上线前必做）

- [ ] **订单数据目前对拿到链接的任何人可读**（含姓名、手机号、宿舍楼），匿名访客也能新增订单。
      正式上线前必须改成「加登录的隔离版」（订单按用户隔离），或至少把团长口令校验放到服务端。
      现在团长口令 `xiandao2026` 是前端硬编码的，拦不住懂技术的人。
- [ ] 库存扣减与订单写入不是同一个事务，高并发下可能超卖；正式版应改为单个数据库函数完成。
- [ ] 演示阶段只用测试数据，不要填真实同学的个人信息。

## 第三方依赖

见 `THIRD-PARTY-NOTICES.md`。
