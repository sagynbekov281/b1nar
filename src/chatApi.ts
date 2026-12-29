
import { apiUrl } from './api'

export async function chatApi<T = unknown>(
  path: string,
  body?: unknown
): Promise<T> {
  const token = localStorage.getItem('vwb_token')

  const response = await fetch(apiUrl(path), {
    method: body === undefined ? 'GET' : 'POST',
    headers: {
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    },
    body: body === undefined ? undefined : JSON.stringify(body)
  })

  const data = await response.json().catch(() => ({}))

  if (!response.ok) {
    throw new Error(data.error || `Request failed: ${response.status}`)
  }

  return data as T
}
