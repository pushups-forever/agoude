const PUSH_HOSTS = [/^fcm\.googleapis\.com$/, /\.push\.apple\.com$/, /\.push\.services\.mozilla\.com$/, /\.notify\.windows\.com$/]

// 本物の通知サービス以外のURLには送らない
export function isPushEndpoint(value: unknown): value is string {
  if (typeof value !== 'string' || value.length > 2000) return false
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && !url.port && PUSH_HOSTS.some(h => h.test(url.hostname))
  } catch {
    return false
  }
}

// 0時からの分。15分きざみで1つか2つ
export function isTimes(value: unknown): value is number[] {
  return Array.isArray(value) && value.length >= 1 && value.length <= 2 &&
    value.every(t => Number.isInteger(t) && t >= 0 && t < 1440 && t % 15 === 0)
}

const b64url = (data: Uint8Array | string) => {
  const bytes = typeof data === 'string' ? new TextEncoder().encode(data) : data
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}
const unb64url = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))

// 通知サービスに送信元を証明する Authorization ヘッダー（VAPID, RFC 8292）
export async function vapidHeader(origin: string, publicKey: string, privateKey: string, now = Date.now()) {
  const pub = unb64url(publicKey)
  const key = await crypto.subtle.importKey('jwk', {
    kty: 'EC', crv: 'P-256', d: privateKey, x: b64url(pub.slice(1, 33)), y: b64url(pub.slice(33, 65)),
  }, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign'])
  const claims = { aud: origin, exp: Math.floor(now / 1000) + 12 * 3600, sub: 'https://pushups-forever.github.io/agoude/' }
  const unsigned = b64url(JSON.stringify({ typ: 'JWT', alg: 'ES256' })) + '.' + b64url(JSON.stringify(claims))
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, new TextEncoder().encode(unsigned))
  return `vapid t=${unsigned}.${b64url(new Uint8Array(sig))}, k=${publicKey}`
}
