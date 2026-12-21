// In production the address must come from VITE_API_URL. The localhost fallback is for `npm run dev` only,
// because a live site cannot reach the visitor's own computer.
const DEV_API = 'http://localhost:8000'
export const API_URL = (import.meta.env.VITE_API_URL || (import.meta.env.DEV ? DEV_API : '')).replace(/\/+$/, '')

// Render-style hosts can take a while to wake up, so allow a generous wait
const TIMEOUT_MS = 40000

// Turn a failed response into one short, readable sentence (never a page of HTML)
async function readError(res) {
  let text = ''
  try {
    text = await res.text()
  } catch {
    /* unreadable body */
  }
  try {
    const data = JSON.parse(text)
    const detail = data?.detail ?? data?.message ?? data?.error
    if (typeof detail === 'string' && detail) return detail
    if (Array.isArray(detail)) {
      const msgs = detail.map((d) => d?.msg).filter(Boolean)
      if (msgs.length) return msgs.join('; ')
    }
  } catch {
    /* not JSON */
  }
  const plain = text.trim()
  if (plain && !plain.startsWith('<') && plain.length <= 200) return plain
  return `Request failed (${res.status}${res.statusText ? ` ${res.statusText}` : ''})`
}

async function request(path, options = {}) {
  if (!API_URL) throw new Error('The API address is not configured (set VITE_API_URL)')

  const { timeoutMs = TIMEOUT_MS, headers, ...init } = options
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)

  try {
    const res = await fetch(`${API_URL}${path}`, {
      ...init,
      // Only requests that send a body declare JSON, which avoids needless browser pre-checks on reads
      headers: { ...(init.body ? { 'Content-Type': 'application/json' } : {}), ...(headers || {}) },
      signal: init.signal ?? controller.signal,
    })
    if (!res.ok) throw new Error(await readError(res))
    if (res.status === 204) return null
    return await res.json()
  } catch (err) {
    if (err?.name === 'AbortError' && !init.signal) throw new Error('The server took too long to respond')
    if (err instanceof TypeError) throw new Error('Cannot reach the server')
    throw err
  } finally {
    clearTimeout(timer)
  }
}

export const api = {
  getWatersheds: () => request('/watersheds'),
  getScores: (id) => request(`/watersheds/${id}/scores`),
  getLatestScore: (id) => request(`/watersheds/${id}/health-score`),
  getAlerts: () => request('/alerts'),
  subscribeAlerts: (body) => request('/alerts/subscribe', { method: 'POST', body: JSON.stringify(body) }),
  createRestoration: (body) => request('/restoration', { method: 'POST', body: JSON.stringify(body) }),
  estimateCarbon: (body) => request('/carbon/estimate', { method: 'POST', body: JSON.stringify(body) }),
}
