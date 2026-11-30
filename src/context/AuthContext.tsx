import React, { createContext, useContext, useState, useEffect, useCallback } from 'react'
import type { User, LoginCredentials, AuthResponse } from '@/types/auth'
import { AUTH_TOKEN_KEY, AUTH_USER_KEY, apiClient, refreshAuthSession, getCsrfToken } from '@/api/client'
import { selectMerchantDirect, type LoginSession } from '@/api/auth.api'
import { getLastOutletSelection, clearLastOutletSelection } from '@/api/lastOutlet'
import { INITIAL_MOCK_USER } from '@/api/mockData'
import { queryClient } from '@/api/queryClient'
import { setAccessToken, setPlatformSession, userFromAccessToken, getTokenExpirationMs } from '@/api/session'
import { env } from '@/config/env'
import { can as roleCan, type Permission } from '@/constants/permissions'
import { useLocale } from './LocaleContext'

interface AuthContextType {
  user: User | null
  token: string | null
  isAuthenticated: boolean
  isLoading: boolean
  /** Akun boleh masuk sebagai SUPERADMIN (flag dari respons login; server tetap yang memutuskan). */
  platformAdmin: boolean
  login: (session: AuthResponse, userOverride?: Partial<User>) => void
  loginDemo: (credentials: LoginCredentials, isRegister?: boolean) => void
  logout: () => Promise<void>
  refreshToken: () => Promise<AuthResponse>
  hasRole: (roles: User['role'][]) => boolean
  can: (permission: Permission) => boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

function getInitialAuthState(): { token: string | null; user: User | null } {
  if (env.apiMode !== 'mock') return { token: null, user: null }
  try {
    const storedToken = localStorage.getItem(AUTH_TOKEN_KEY)
    const storedUser = localStorage.getItem(AUTH_USER_KEY)

    if (storedToken && storedUser) {
      return { token: storedToken, user: JSON.parse(storedUser) }
    }
    // Pre-seed demo user
    const demoToken = 'mock_jwt_token_demo_saas'
    localStorage.setItem(AUTH_TOKEN_KEY, demoToken)
    localStorage.setItem(AUTH_USER_KEY, JSON.stringify(INITIAL_MOCK_USER))
    return { token: demoToken, user: INITIAL_MOCK_USER }
  } catch {
    return { token: null, user: null }
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { t } = useLocale()
  const [authState, setAuthState] = useState(getInitialAuthState)
  const [isLoading, setIsLoading] = useState<boolean>(env.apiMode === 'remote')
  const [platformAdmin, setPlatformAdmin] = useState<boolean>(env.apiMode === 'mock')

  // Respons tanpa flag (mis. refresh) tidak menghapus flag yang sudah diketahui.
  const rememberPlatformAdmin = useCallback((session: AuthResponse) => {
    const flag = session.role === 'SUPERADMIN' ? true : (session as LoginSession).platformAdmin
    if (typeof flag === 'boolean') setPlatformAdmin(flag)
  }, [])

  const clearSession = useCallback(() => {
    setAccessToken(null)
    setPlatformSession(false)
    setPlatformAdmin(env.apiMode === 'mock')
    setAuthState({ token: null, user: null })
    if (env.apiMode === 'mock') {
      localStorage.removeItem(AUTH_TOKEN_KEY)
      localStorage.removeItem(AUTH_USER_KEY)
    }
    // cashier_last_selection is intentionally preserved per AC-5 across logouts
    // Clear TanStack Query cache on logout to ensure tenant privacy
    queryClient.clear()
  }, [])

  useEffect(() => {
    const handleUnauthorized = () => {
      clearSession()
    }
    window.addEventListener('auth:unauthorized', handleUnauthorized)
    return () => window.removeEventListener('auth:unauthorized', handleUnauthorized)
  }, [clearSession])

  useEffect(() => {
    const handleRefreshed = (event: Event) => {
      const customEvent = event as CustomEvent<AuthResponse>
      const session = customEvent.detail
      if (session?.accessToken) {
        if (env.apiMode === 'mock') {
          return
        }
        const user = userFromAccessToken(session.accessToken)
        if (!user.role && session.role) {
          user.role = session.role
        }
        if (session.tenantId) {
          user.storeId = session.tenantId
        }
        if (session.outletId) {
          user.outletId = session.outletId
        }
        setAuthState({ token: session.accessToken, user })
        rememberPlatformAdmin(session)
      }
    }
    window.addEventListener('auth:refreshed', handleRefreshed)
    return () => window.removeEventListener('auth:refreshed', handleRefreshed)
  }, [rememberPlatformAdmin])

  // Proactive Silent Refresh: Memperbarui token sebelum kedaluwarsa (2 menit sebelum exp)
  useEffect(() => {
    if (env.apiMode === 'mock' || !authState.token) return

    const expMs = getTokenExpirationMs(authState.token)
    // Refresh 2 menit (120 detik) sebelum token habis; default 12 menit jika exp tidak terbaca
    const leadTimeMs = 120_000
    const delayMs = expMs ? Math.max(expMs - Date.now() - leadTimeMs, 10_000) : 12 * 60 * 1000

    const timerId = window.setTimeout(() => {
      void refreshAuthSession().catch((err) => {
        console.warn('Proactive silent refresh gagal:', err)
      })
    }, delayMs)

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && authState.token) {
        const currentExpMs = getTokenExpirationMs(authState.token)
        if (currentExpMs && currentExpMs - Date.now() < leadTimeMs) {
          void refreshAuthSession().catch((err) => {
            console.warn('Visibility silent refresh gagal:', err)
          })
        }
      }
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)

    return () => {
      window.clearTimeout(timerId)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [authState.token])

  useEffect(() => {
    if (env.apiMode === 'mock') return
    let active = true
    const restoreSession = async () => {
      try {
        let session = await refreshAuthSession()
        if (session.nextStep === 'SELECT_MERCHANT_OUTLET') {
          const last = getLastOutletSelection()
          if (last) {
            try {
              const scopedSession = await selectMerchantDirect(last.tenantId, last.outletId)
              session = scopedSession
            } catch {
              clearLastOutletSelection()
            }
          }
        }
        const user = userFromAccessToken(session.accessToken)
        if (!user.role && session.role) {
          user.role = session.role
        }
        if (session.tenantId) {
          user.storeId = session.tenantId
        }
        if (session.outletId) {
          user.outletId = session.outletId
        }
        if (active) {
          setAccessToken(session.accessToken)
          setAuthState({ token: session.accessToken, user })
          rememberPlatformAdmin(session)
        }
      } catch {
        if (active) {
          setAccessToken(null)
          setAuthState({ token: null, user: null })
        }
      } finally {
        if (active) setIsLoading(false)
      }
    }
    void restoreSession()
    return () => { active = false }
  }, [rememberPlatformAdmin])

  const login = (session: AuthResponse, userOverride?: Partial<User>) => {
    let user: User

    if (env.apiMode === 'mock') {
      let storedUser: User | null = null
      try {
        const stored = localStorage.getItem(AUTH_USER_KEY)
        if (stored) {
          storedUser = JSON.parse(stored) as User
        }
      } catch {
        storedUser = null
      }

      const baseUser: User = userOverride
        ? { ...(storedUser || authState.user || INITIAL_MOCK_USER), ...userOverride }
        : storedUser || authState.user || INITIAL_MOCK_USER

      user = {
        ...baseUser,
        ...(session.role ? { role: session.role } : {}),
        ...(session.tenantId !== undefined && session.tenantId !== null ? { storeId: session.tenantId } : {}),
        ...(session.outletId !== undefined && session.outletId !== null ? { outletId: session.outletId } : {}),
        ...userOverride,
      }
      localStorage.setItem(AUTH_TOKEN_KEY, session.accessToken)
      localStorage.setItem(AUTH_USER_KEY, JSON.stringify(user))
    } else {
      user = userFromAccessToken(session.accessToken)
      if (!user.role && session.role) {
        user.role = session.role
      }
      if (session.tenantId) {
        user.storeId = session.tenantId
      }
      if (session.outletId) {
        user.outletId = session.outletId
      }
      if (userOverride) {
        user = { ...user, ...userOverride }
      }
      if (!user.storeName && authState.user?.storeName) {
        user.storeName = authState.user.storeName
      }
    }

    queryClient.clear()
    setAccessToken(session.accessToken)
    setAuthState({ token: session.accessToken, user })
    rememberPlatformAdmin(session)
  }

  const loginDemo = (credentials: LoginCredentials, isRegister: boolean = false) => {
    if (env.apiMode !== 'mock') throw new Error('Mode demo tidak aktif')

    // Simulate 401 Unauthorized when password does not match default mock passwords
    const validMockPasswords = ['password123', 'Password123!']
    const isValidPassword = isRegister || validMockPasswords.includes(credentials.password)
    const isSpecialBypass = credentials.email === 'demo.google@kedaimbo.id'

    if (!isValidPassword && !isSpecialBypass) {
      const error = new Error(t.auth.invalidCredentials) as Error & {
        status?: number
        statusCode?: number
        response?: { status: number; data: { code: string; message: string } }
      }
      error.status = 401
      error.statusCode = 401
      error.response = {
        status: 401,
        data: {
          code: 'AUTH_INVALID_CREDENTIALS',
          message: 'Email, nomor WhatsApp, atau PIN/kata sandi kasir tidak cocok.',
        },
      }
      throw error
    }

    const generatedToken = 'mock_jwt_token_' + Date.now()
    const loggedUser: User = {
      ...INITIAL_MOCK_USER,
      email: credentials.email,
      name: credentials.email.includes('@') ? credentials.email.split('@')[0].toUpperCase() : credentials.email,
    }
    setAccessToken(generatedToken)
    setAuthState({ token: generatedToken, user: loggedUser })
    localStorage.setItem(AUTH_TOKEN_KEY, generatedToken)
    localStorage.setItem(AUTH_USER_KEY, JSON.stringify(loggedUser))
  }

  const logout = async (): Promise<void> => {
    if (env.apiMode === 'mock') {
      clearSession()
      return
    }
    try {
      await getCsrfToken()
      await apiClient.post('/auth/logout')
    } catch (error) {
      console.error('Gagal mencabut sesi di server', error)
    } finally {
      clearSession()
    }
  }

  const hasRole = (roles: User['role'][]): boolean => {
    if (!authState.user) return false
    return roles.includes(authState.user.role)
  }

  const can = (permission: Permission): boolean => roleCan(authState.user?.role, permission)

  return (
    <AuthContext.Provider
      value={{
        user: authState.user,
        token: authState.token,
        isAuthenticated: !!authState.token && !!authState.user,
        isLoading,
        platformAdmin,
        login,
        loginDemo,
        logout,
        refreshToken: refreshAuthSession,
        hasRole,
        can,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
