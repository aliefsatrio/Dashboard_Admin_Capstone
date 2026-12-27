import type { ApiStandardResponse, AuthTokens } from '../types/api'

const RAW_BASE_URL = (import.meta.env.VITE_API_BASE_URL as string | undefined) || 'http://localhost:3000'
export const API_BASE_URL = RAW_BASE_URL.replace(/\/+$/, '')

const ACCESS_TOKEN_KEY = 'sigap_access_token'
const REFRESH_TOKEN_KEY = 'sigap_refresh_token'
const USER_KEY = 'sigap_user'

export const tokenStorage = {
  getAccessToken: () => localStorage.getItem(ACCESS_TOKEN_KEY),
  getRefreshToken: () => localStorage.getItem(REFRESH_TOKEN_KEY),
  getUser: <T>() => {
    const raw = localStorage.getItem(USER_KEY)
    if (!raw) return null
    try {
      return JSON.parse(raw) as T
    } catch {
      return null
    }
  },
  setSession: (accessToken: string, refreshToken: string | undefined, user: unknown) => {
    localStorage.setItem(ACCESS_TOKEN_KEY, accessToken)
    if (refreshToken) {
      localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken)
    }
    if (user !== undefined) {
      localStorage.setItem(USER_KEY, JSON.stringify(user))
    }
  },
  setUser: (user: unknown) => {
    localStorage.setItem(USER_KEY, JSON.stringify(user))
  },
  clear: () => {
    localStorage.removeItem(ACCESS_TOKEN_KEY)
    localStorage.removeItem(REFRESH_TOKEN_KEY)
    localStorage.removeItem(USER_KEY)
  },
}

export class ApiError extends Error {
  statusCode: number
  constructor(message: string, statusCode: number) {
    super(message)
    this.name = 'ApiError'
    this.statusCode = statusCode
  }
}

let onUnauthorizedCallback: (() => void) | null = null
export function setUnauthorizedHandler(cb: () => void) {
  onUnauthorizedCallback = cb
}

let refreshPromise: Promise<string | null> | null = null

async function tryRefreshToken(): Promise<string | null> {
  const refreshToken = tokenStorage.getRefreshToken()
  if (!refreshToken) return null

  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/auth/refresh`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refresh_token: refreshToken }),
        })
        if (!res.ok) return null
        const json = (await res.json()) as ApiStandardResponse<AuthTokens>
        if (!json.success || !json.data?.access_token) return null
        tokenStorage.setSession(json.data.access_token, json.data.refresh_token, json.data.user)
        return json.data.access_token
      } catch {
        return null
      } finally {
        refreshPromise = null
      }
    })()
  }

  return refreshPromise
}

interface RequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown
  skipAuth?: boolean
  _retried?: boolean
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {},
): Promise<ApiStandardResponse<T>> {
  const { body, skipAuth = false, _retried = false, headers: customHeaders, ...rest } = options

  const headers: Record<string, string> = {
    ...(customHeaders as Record<string, string> | undefined),
  }

  if (body !== undefined && !(body instanceof FormData)) {
    headers['Content-Type'] = 'application/json'
  }

  if (!skipAuth) {
    const token = tokenStorage.getAccessToken()
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }
  }

  let response: Response
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...rest,
      headers,
      body:
        body === undefined
          ? undefined
          : body instanceof FormData
            ? body
            : JSON.stringify(body),
    })
  } catch {
    throw new ApiError(
      'Tidak dapat terhubung ke server API. Pastikan backend SIGAP berjalan.',
      0,
    )
  }

  if (response.status === 401 && !skipAuth && !_retried) {
    const newToken = await tryRefreshToken()
    if (newToken) {
      return apiRequest<T>(path, { ...options, _retried: true })
    }
    tokenStorage.clear()
    onUnauthorizedCallback?.()
  }

  let json: ApiStandardResponse<T> | null = null
  try {
    json = (await response.json()) as ApiStandardResponse<T>
  } catch {
    json = null
  }

  if (!response.ok || (json && json.success === false)) {
    const message = json?.message || `Terjadi kesalahan (HTTP ${response.status})`
    throw new ApiError(message, json?.statusCode ?? response.status)
  }

  if (!json) {
    return {
      success: true,
      message: 'Berhasil',
      statusCode: response.status,
      data: null as T,
    }
  }

  return json
}

export const api = {
  get: <T>(path: string, options?: Omit<RequestOptions, 'method' | 'body'>) =>
    apiRequest<T>(path, { ...options, method: 'GET' }),
  post: <T>(path: string, body?: unknown, options?: Omit<RequestOptions, 'method' | 'body'>) =>
    apiRequest<T>(path, { ...options, method: 'POST', body }),
  put: <T>(path: string, body?: unknown, options?: Omit<RequestOptions, 'method' | 'body'>) =>
    apiRequest<T>(path, { ...options, method: 'PUT', body }),
  patch: <T>(path: string, body?: unknown, options?: Omit<RequestOptions, 'method' | 'body'>) =>
    apiRequest<T>(path, { ...options, method: 'PATCH', body }),
  delete: <T>(path: string, options?: Omit<RequestOptions, 'method' | 'body'>) =>
    apiRequest<T>(path, { ...options, method: 'DELETE' }),
}
