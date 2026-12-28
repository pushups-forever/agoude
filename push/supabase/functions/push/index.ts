import { createClient } from 'npm:@supabase/supabase-js@2'
import { isPushEndpoint, isTimes, vapidHeader } from './lib.ts'

declare const EdgeRuntime: { waitUntil(p: Promise<unknown>): void }

const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
const cors = {
  'Access-Control-Allow-Origin': 'https://pushups-forever.github.io',
  'Access-Control-Allow-Methods': 'POST, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Max-Age': '86400',
}
const reply = (status: number) => new Response(null, { status, headers: cors })
const PAGE = 500
const CONCURRENCY = 100

async function sendDue(config: { vapid_public: string; vapid_private: string }) {
  const at = new Date()
  const headers = new Map<string, Promise<string>>()
  const auth = (origin: string) => {
    if (!headers.has(origin)) headers.set(origin, vapidHeader(origin, config.vapid_public, config.vapid_private))
    return headers.get(origin)!
  }
  const gone: string[] = []
  let sent = 0, failed = 0, after = ''

  while (true) {
    const { data, error } = await db.rpc('due_endpoints', { p_at: at.toISOString(), p_after: after, p_limit: PAGE })
    if (error) { console.error('due_endpoints', error.message); break }
    const page = data as string[]
    if (!page.length) break
    after = page[page.length - 1]
    const queue = [...page]
    await Promise.all(Array.from({ length: CONCURRENCY }, async () => {
      for (let endpoint = queue.pop(); endpoint; endpoint = queue.pop()) {
        try {
          const res = await fetch(endpoint, {
            method: 'POST',
            headers: { Authorization: await auth(new URL(endpoint).origin), TTL: '10800', Urgency: 'high' },
            signal: AbortSignal.timeout(10_000),
          })
          const text = await res.text()
          if (res.ok) sent++
          else if (res.status === 404 || res.status === 410 || text.includes('BadWebPushToken')) gone.push(endpoint)
          else { failed++; console.error('push', res.status, text.slice(0, 200)) }
        } catch (e) {
          failed++
          console.error('push', String(e))
        }
      }
    }))
  }
  // 通知を切った・アプリを消した人を片づける（URLが長いので小分けにする）
  for (let i = 0; i < gone.length; i += 20) {
    await db.from('push_subscribers').delete().in('endpoint', gone.slice(i, i + 20))
  }
  console.log(JSON.stringify({ sent, failed, removed: gone.length, ms: Date.now() - at.getTime() }))
}

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return reply(204)
  if (req.method !== 'POST' && req.method !== 'DELETE') return reply(405)

  const secret = req.headers.get('x-cron-secret')
  if (secret) {
    const { data: config } = await db.from('push_config').select('*').single()
    if (!config || secret !== config.cron_secret) return reply(403)
    EdgeRuntime.waitUntil(sendDue(config))
    return reply(202)
  }

  let body
  try { body = await req.json() } catch { return reply(400) }
  if (!isPushEndpoint(body?.endpoint)) return reply(400)
  if (req.method === 'DELETE') {
    const { error } = await db.from('push_subscribers').delete().eq('endpoint', body.endpoint)
    return reply(error ? 500 : 204)
  }
  if (typeof body.tz !== 'string' || body.tz.length > 64) return reply(400)
  // times がないのは、時刻を選べなかった頃の古い画面から
  if (body.times != null && !isTimes(body.times)) return reply(400)
  const { error } = await db.rpc('save_subscription', { p_endpoint: body.endpoint, p_tz: body.tz, p_times: body.times ?? null })
  if (error) console.error('save', error.message)
  return reply(error ? (error.code === '22023' ? 400 : 500) : 204)
})
