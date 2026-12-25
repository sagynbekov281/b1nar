import type { Project } from './engine/config'
const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '')
export const apiUrl = (path: string) => `${API_BASE}/api${path}`
let token = localStorage.getItem('vwb_token')
const setToken = (value: string | null) => {
  token = value
  if (value) localStorage.setItem('vwb_token', value)
  else localStorage.removeItem('vwb_token')
}

export class ApiError extends Error {
  constructor(message: string, public status: number, public body: Record<string, unknown>) { super(message) }
}
async function call<T>(path: string, method = 'GET', body?: unknown, headers: Record<string, string> = {}): Promise<T> {
  const r = await fetch(apiUrl(path), { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...headers }, body: body ? JSON.stringify(body) : undefined })
  const d = await r.json().catch(() => ({}))
  if (!r.ok) { if (r.status === 401 && token) setToken(null); throw new ApiError(d.error || 'Request failed', r.status, d) }
  return d as T
}
export type Session = { guest: boolean; email: string | null }
export const getProfile = () => call<Session>('/profile')

export async function startGuestSession() {
  const r = await fetch(apiUrl('/guest'), { method: 'POST' })
  const d = await r.json().catch(() => ({}))
  if (!r.ok) throw new ApiError(d.error || 'Could not start a guest session', r.status, d)
  setToken(d.token)
  return getProfile()
}

export async function ensureSession() {
  if (token) {
    try { return await getProfile() }
    catch (e) { if (!(e instanceof ApiError) || e.status !== 401) throw e }
  }
  return startGuestSession()
}

export async function auth(mode: 'register' | 'login', email: string, password: string, nick = '') {
  const d = await call<{ token: string }>(`/${mode}`, 'POST', { email, password, nick })
  setToken(d.token)
  return getProfile()
}

export type Role = 'owner' | 'editor'
export type Listed = { role: Role; rev: number; data: unknown }
export const listProjects = () => call<Listed[]>('/projects')
export const getProject = (id: string) => call<{ rev: number; role: Role; data: unknown }>(`/projects/${id}`)
export const projectRev = (id: string) => call<{ rev: number }>(`/projects/${id}/rev`)
// rev is the revision this save is based on; 0 creates a new project
export const saveProject = (p: Project, rev: number) => call<{ rev: number }>(`/projects/${p.id}`, 'PUT', p, rev ? { 'If-Match': String(rev) } : {})
export const deleteProject = (id: string) => call(`/projects/${id}`, 'DELETE')

export const members = (id: string) => call<{ role: Role; members: string[] }>(`/projects/${id}/members`)
export const setMembers = (id: string, emails: string[]) => call<{ members: string[] }>(`/projects/${id}/members`, 'PUT', { emails })
export const presence = (id: string) => call<{ others: string[] }>(`/projects/${id}/presence`, 'POST')

export const publishedSlug = (id: string) => call<{ slug: string | null }>(`/projects/${id}/publish`)
export const publish = (id: string, slug: string, html: string) => call<{ ok: boolean; slug: string }>(`/projects/${id}/publish`, 'PUT', { slug, html })
export const unpublish = (id: string) => call(`/projects/${id}/publish`, 'DELETE')
export const submissions = (id: string) => call<{ ts: number; data: Record<string, string> }[]>(`/projects/${id}/submissions`)
export const versions = (id: string) => call<{ ts: number; label: string }[]>(`/projects/${id}/versions`)
export const saveVersion = (id: string, label: string) => call(`/projects/${id}/versions`, 'POST', { label })
export const getVersion = (id: string, ts: number) => call<unknown>(`/projects/${id}/versions/${ts}`)
export const translate = (texts: string[], source: string, target: string) => call<{ texts: string[] }>('/translate', 'POST', { texts, source, target }).then(r => r.texts)
