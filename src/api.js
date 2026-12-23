import { useAuth } from './store'

// Empty = same origin (Vite proxy in dev). For a deployed frontend set VITE_API_URL to the gateway URL.
const BASE = import.meta.env.VITE_API_URL ?? ''
const setToken = (token) => useAuth.getState().setToken(token)

// One fetch for everything: JSON or FormData body, optional Bearer token, readable errors.
async function send(path, { method = 'GET', body, token } = {}) {
  const form = body instanceof FormData
  const res = await fetch(BASE + path, {
    method,
    credentials: 'include', // sends the refresh cookie
    headers: {
      ...(body && !form && { 'Content-Type': 'application/json' }), // for FormData the browser sets it
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: body && (form ? body : JSON.stringify(body)),
  })
  if (!res.ok) {
    // Services answer {"error": "..."}; Spring's own errors come as {"detail": "..."}
    const d = await res.json().catch(() => ({}))
    const message = d.error || d.message || d.detail || `Request failed (${res.status})`
    throw Object.assign(new Error(message), { status: res.status })
  }
  return res
}

const parse = (res) =>
  res.status === 204 ? null : res.headers.get('content-type')?.includes('json') ? res.json() : res.text()

const post = (path, body) => send(path, { method: 'POST', body }).then(parse)

// ---- auth ----
export const register = (form) => post('/api/v1/auth/register', form)

export const login = async (email, password) =>
  setToken((await post('/api/v1/auth/login', { email, password })).accessToken)

export const logout = () =>
  post('/api/v1/auth/logout')
    .catch(() => {})
    .finally(() => setToken(null))

// Refresh tokens are rotated, so two refresh calls at the same time would break each other.
// Everyone who needs a refresh shares the one request that is in flight.
let pending
export function refresh() {
  pending ??= post('/api/v1/auth/refresh-token')
    .then((d) => (setToken(d.accessToken), true))
    .catch(() => (setToken(null), false))
    .finally(() => (pending = null))
  return pending
}

// ---- calls with the access token. On 401: refresh once, then retry once ----
export async function api(path, opts = {}) {
  const call = () => send(path, { ...opts, token: useAuth.getState().token })
  let res
  try {
    res = await call()
  } catch (e) {
    if (e.status !== 401 || !(await refresh())) throw e
    res = await call()
  }
  return opts.raw ? res : parse(res)
}

// A plain <a href> can't send the Bearer header, so fetch the file and save the blob.
export async function download(file) {
  const blob = await (await api(`/files/${file.id}/download`, { raw: true })).blob()
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: file.name })
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}