// 云服务公开配置。
// 这三个值来自 WorkBuddy 云服务开通后返回的 publicConfig，可以随前端代码一起发布：
//   endpoint        当前应用的发布域名（数据面）
//   oauthRelayBaseUrl  登录中转地址（本站暂未使用登录，保留以便后续接入）
//   publishableKey  只标识「哪个应用」，本身不带任何权限，真正的权限由数据库 RLS 与函数控制
// 不要把任何长期密钥写进这里。

export const cloudPublicConfig = {
  endpoint: 'https://xiandao-campus-groupbuy.app.workbuddy.host',
  oauthRelayBaseUrl: 'https://www.workbuddy.cn/v2/as/genie-baas/oauth',
  publishableKey: 'wbpk_4B3UYpG8LNMkpAdc1jMsPl_5YSIteaFw56ijqeE93Ns7ptx0D642Vi7'
}
