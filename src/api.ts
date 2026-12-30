export class ApiError extends Error {
  status: number
  errors: string[]

  constructor(status: number, message: string, errors: string[] = []) {
    super(message)
    this.status = status
    this.errors = errors
  }
}

let csrfReady = false

function xsrfToken(): string {
  const match = document.cookie.match(/(?:^|; )XSRF-TOKEN=([^;]+)/)
  return match ? decodeURIComponent(match[1]) : ''
}

export async function ensureCsrf(): Promise<void> {
  if (csrfReady) return
  await fetch('/sanctum/csrf-cookie', { credentials: 'include' })
  csrfReady = true
}

export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  await ensureCsrf()
  const headers = new Headers(options.headers)
  headers.set('Accept', 'application/json')
  headers.set('X-Requested-With', 'XMLHttpRequest')
  const token = xsrfToken()
  if (token) headers.set('X-XSRF-TOKEN', token)
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  const response = await fetch(path, {
    ...options,
    headers,
    credentials: 'include',
  })

  if (response.status === 204) return undefined as T

  const text = await response.text()
  const data = text ? JSON.parse(text) as Record<string, unknown> : {}

  if (!response.ok) {
    const errors = data.errors && typeof data.errors === 'object'
      ? Object.values(data.errors as Record<string, string[]>).flat()
      : Array.isArray(data.errors) ? data.errors as string[] : []
    throw new ApiError(response.status, String(data.message ?? 'Request failed'), errors)
  }

  return data as T
}
