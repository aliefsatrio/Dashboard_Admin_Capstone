import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { api, setUnauthorizedHandler, tokenStorage } from '../lib/api'
import type { AuthTokens, UserView } from '../types/api'

interface AuthContextValue {
  user: UserView | null
  isAuthenticated: boolean
  isLoading: boolean
  login: (identifier: string, password: string) => Promise<UserView>
  logout: () => Promise<void>
  refreshMe: () => Promise<void>
  hasPermission: (permission: string) => boolean
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserView | null>(() => tokenStorage.getUser<UserView>())
  const [isLoading, setIsLoading] = useState<boolean>(() => Boolean(tokenStorage.getAccessToken()))

  const clearSession = useCallback(() => {
    tokenStorage.clear()
    setUser(null)
  }, [])

  const refreshMe = useCallback(async () => {
    const token = tokenStorage.getAccessToken()
    if (!token) {
      setUser(null)
      setIsLoading(false)
      return
    }
    try {
      const res = await api.get<UserView>('/auth/me')
      if (res.data) {
        setUser(res.data)
        tokenStorage.setUser(res.data)
      }
    } catch {
      clearSession()
    } finally {
      setIsLoading(false)
    }
  }, [clearSession])

  useEffect(() => {
    setUnauthorizedHandler(() => {
      clearSession()
    })
    void refreshMe()
  }, [clearSession, refreshMe])

  const login = useCallback(async (identifier: string, password: string) => {
    const res = await api.post<AuthTokens>(
      '/auth/login',
      { identifier: identifier.trim(), password },
      { skipAuth: true },
    )
    const tokens = res.data
    tokenStorage.setSession(tokens.access_token, tokens.refresh_token, tokens.user)
    try {
      const meRes = await api.get<UserView>('/auth/me')
      if (meRes.data) {
        setUser(meRes.data)
        tokenStorage.setUser(meRes.data)
        return meRes.data
      }
    } catch {
      // Gunakan user dari respons login jika /auth/me gagal sementara
    }
    setUser(tokens.user)
    return tokens.user
  }, [])

  const logout = useCallback(async () => {
    const refreshToken = tokenStorage.getRefreshToken()
    try {
      if (tokenStorage.getAccessToken()) {
        await api.post('/auth/logout', refreshToken ? { refresh_token: refreshToken } : {})
      }
    } catch {
      // Tetap hapus sesi lokal meski server tidak dapat dihubungi
    } finally {
      clearSession()
    }
  }, [clearSession])

  const hasPermission = useCallback(
    (permission: string) => {
      if (!user) return false
      if (user.roles?.includes('admin')) return true
      return Boolean(user.permissions?.includes(permission))
    },
    [user],
  )

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user && tokenStorage.getAccessToken()),
        isLoading,
        login,
        logout,
        refreshMe,
        hasPermission,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth harus digunakan di dalam AuthProvider')
  return ctx
}
