// Web Crypto works in both Next.js middleware (Edge) and route handlers.
export const SESSION_SECONDS = 60 * 60 * 24 * 30
const encoder = new TextEncoder()

async function signingKey(secret: string) {
  return crypto.subtle.importKey('raw', encoder.encode(`wedding-manager-session:${secret}`), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify'])
}

function toHex(bytes: ArrayBuffer) {
  return Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2, '0')).join('')
}

export async function createSession(secret: string): Promise<string> {
  const expires = Math.floor(Date.now() / 1000) + SESSION_SECONDS
  const payload = `v1.${expires}.${crypto.randomUUID()}`
  const signature = await crypto.subtle.sign('HMAC', await signingKey(secret), encoder.encode(payload))
  return `${payload}.${toHex(signature)}`
}

export async function verifySession(token: string | undefined, secret: string | undefined): Promise<boolean> {
  if (!token || !secret) return false
  const parts = token.split('.')
  if (parts.length !== 4 || parts[0] !== 'v1' || !/^\d+$/.test(parts[1]) || !/^[a-f0-9]{64}$/.test(parts[3])) return false
  if (Number(parts[1]) <= Math.floor(Date.now() / 1000)) return false
  try {
    const signature = new Uint8Array(parts[3].match(/../g)!.map(byte => parseInt(byte, 16)))
    return await crypto.subtle.verify('HMAC', await signingKey(secret), signature, encoder.encode(parts.slice(0, 3).join('.')))
  } catch { return false }
}
