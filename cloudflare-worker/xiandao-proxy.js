// 鲜到 · 云端中转服务（Cloudflare Worker）
// 作用：把网页发来的数据库请求转发给原 WorkBuddy 云服务，并补上跨域响应头。
const ALLOWED = new Set([
  'https://pvinng.github.io',
  'http://127.0.0.1:4173',
  'http://localhost:4173'
])
const UPSTREAM = 'https://xiandao-campus-groupbuy.app.workbuddy.host'
const KEY = 'wbpk_4B3UYpG8LNMkpAdc1jMsPl_5YSIteaFw56ijqeE93Ns7ptx0D642Vi7'

export default {
  async fetch(request) {
    const url = new URL(request.url)
    const origin = request.headers.get('Origin') || ''

    if (origin && !ALLOWED.has(origin)) {
      return new Response(JSON.stringify({ code: 'CORS_FORBIDDEN', message: 'Origin not allowed' }), {
        status: 403,
        headers: { 'content-type': 'application/json' }
      })
    }

    const cors = {
      'Access-Control-Allow-Origin': origin || '*',
      'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
      'Access-Control-Allow-Headers':
        request.headers.get('Access-Control-Request-Headers') ||
        'x-wb-webapp-access-key, content-type, prefer, accept',
      'Access-Control-Expose-Headers': 'content-range, content-location, x-request-id',
      'Access-Control-Max-Age': '86400',
      Vary: 'Origin'
    }

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: cors })
    }

    if (!url.pathname.startsWith('/.cloud/database/rest/')) {
      return new Response(JSON.stringify({ code: 'NOT_FOUND', message: 'xiandao cloud proxy' }), {
        status: 404,
        headers: { ...cors, 'content-type': 'application/json' }
      })
    }

    const headers = new Headers()
    headers.set('x-wb-webapp-access-key', KEY)
    for (const name of ['content-type', 'prefer', 'accept', 'range']) {
      const value = request.headers.get(name)
      if (value) headers.set(name, value)
    }

    try {
      const upstream = await fetch(UPSTREAM + url.pathname + url.search, {
        method: request.method,
        headers,
        body: ['GET', 'HEAD'].includes(request.method) ? undefined : await request.text()
      })

      const out = new Headers(cors)
      for (const name of ['content-type', 'content-range', 'content-location', 'x-request-id']) {
        const value = upstream.headers.get(name)
        if (value) out.set(name, value)
      }
      return new Response(upstream.body, { status: upstream.status, headers: out })
    } catch (err) {
      return new Response(JSON.stringify({ code: 'UPSTREAM_ERROR', message: String(err) }), {
        status: 502,
        headers: { ...cors, 'content-type': 'application/json' }
      })
    }
  }
}
