import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { LoginCredentials, AuthResponse, MerchantOutletChoice, SelectMerchantInput, UserRole } from '@/types/auth'
import type { RegisterFormValues } from '@/schema/auth.schema'
import { apiClient, getCsrfToken, refreshAuthSession } from './client'
import { setAccessToken, setPlatformSession } from './session'
import { useAuth } from '@/context/AuthContext'
import { env } from '@/config/env'
import type { ApiResponse } from '@/types/common'
import { unwrapApiResponse } from './response'
import { setLastOutletSelection } from './lastOutlet'
import { mockAuthAdapter } from './mock/auth.mock'
import { mockPlatformAdapter } from './mock/platform.mock'

export { getCsrfToken, refreshAuthSession }

export const DASHBOARD_PATH = '/dashboard'
export const CASHIER_LANDING_PATH = '/pos'
export const PLATFORM_LANDING_PATH = '/platform'

/** Respons login membawa `platformAdmin` (akun boleh masuk sebagai SUPERADMIN). */
export type LoginSession = AuthResponse & { platformAdmin?: boolean }

/** Kasir mendarat di POS, SUPERADMIN di panel platform; dashboard memakai endpoint /merchant yang khusus OWNER. */
export function landingPathFor(role?: UserRole | null): string {
  if (role === 'SUPERADMIN') return PLATFORM_LANDING_PATH
  return role === 'CASHIER' ? CASHIER_LANDING_PATH : DASHBOARD_PATH
}

/** Tentukan halaman berikutnya dari sesi login/onboarding. */
export function nextRouteFor(session: LoginSession): string {
  if (session.nextStep === 'PLATFORM') return PLATFORM_LANDING_PATH
  // Admin platform tanpa tenant memilih sendiri: masuk Superadmin atau lengkapi bisnis.
  if (session.platformAdmin && session.nextStep === 'COMPLETE_ONBOARDING') return '/select-outlet'
  if (session.nextStep === 'COMPLETE_ONBOARDING') return '/onboarding'
  if (session.nextStep === 'SELECT_MERCHANT_OUTLET') return '/select-outlet'
  if (session.tenantId && session.outletId) return landingPathFor(session.role)
  if (session.tenantId) return '/select-outlet'
  return session.nextStep === 'DASHBOARD' ? landingPathFor(session.role) : '/onboarding'
}

export function useLoginMutation() {
  const { login, loginDemo } = useAuth()

  return useMutation({
    mutationFn: async (credentials: LoginCredentials): Promise<LoginSession> => {
      if (env.apiMode === 'mock') {
        loginDemo(credentials)
        return mockAuthAdapter.createDemoSession()
      }
      // Panggil /auth/csrf agar XSRF cookie dan header siap sebelum posting credentials
      await getCsrfToken()
      const response = await apiClient.post<ApiResponse<LoginSession>>('/auth/login', {
        email: credentials.email,
        password: credentials.password,
      })
      const session = unwrapApiResponse(response.data)
      setAccessToken(session.accessToken)
      setPlatformSession(false)
      login(session)
      return session
    },
  })
}

/** POST /auth/platform: tukar token ACCOUNT dengan token PLATFORM (404 bila bukan admin platform). */
export function usePlatformLoginMutation() {
  const { login } = useAuth()

  return useMutation({
    mutationFn: async (): Promise<AuthResponse> => {
      if (env.apiMode === 'mock') {
        const session = mockPlatformAdapter.session()
        login(session, { role: 'SUPERADMIN', storeId: null, outletId: null, storeName: '' })
        return session
      }
      await getCsrfToken()
      const response = await apiClient.post<ApiResponse<AuthResponse>>('/auth/platform')
      const session = unwrapApiResponse(response.data)
      setAccessToken(session.accessToken)
      setPlatformSession(true)
      login(session)
      return session
    },
  })
}

export function useRegisterMutation() {
  const { login, loginDemo } = useAuth()

  return useMutation({
    mutationFn: async (values: RegisterFormValues): Promise<AuthResponse> => {
      if (env.apiMode === 'mock') {
        loginDemo({ email: values.email, password: values.password }, true)
        return mockAuthAdapter.createRegisterSession()
      }
      // Panggil /auth/csrf sebelum registrasi
      await getCsrfToken()
      const response = await apiClient.post<ApiResponse<AuthResponse>>('/auth/register', {
        fullName: values.fullName.trim(),
        email: values.email,
        phoneNumber: values.phoneNumber.trim(),
        password: values.password,
      })
      const session = unwrapApiResponse(response.data)
      if (session?.accessToken) {
        setAccessToken(session.accessToken)
      }
      login(session)
      return session
    },
  })
}

export function useRefreshTokenMutation() {
  const { login } = useAuth()

  return useMutation({
    mutationFn: async (): Promise<AuthResponse> => {
      const session = await refreshAuthSession()
      login(session)
      return session
    },
  })
}

/**
 * Fetch accessible merchant outlets for the authenticated account
 */
export function useOutletsQuery(enabled: boolean = true, token?: string) {
  const { user } = useAuth()

  return useQuery<MerchantOutletChoice[], Error>({
    queryKey: ['auth', 'outlets', token, user?.storeId],
    queryFn: async () => {
      if (env.apiMode === 'mock') {
        return mockAuthAdapter.getOutlets()
      }
      if (token) {
        const response = await apiClient.get<ApiResponse<MerchantOutletChoice[]>>('/auth/outlets', {
          headers: { Authorization: `Bearer ${token}` },
        })
        return unwrapApiResponse(response.data)
      }

      // Sesi MERCHANT: /auth/outlets selalu 403, jadi tidak ada fallback; error dibiarkan naik.
      const response = await apiClient.get<ApiResponse<Array<{ id: string; name: string }>>>('/cashier/outlets')
      const outlets = unwrapApiResponse(response.data)
      return outlets.map((o) => ({
        tenantId: user?.storeId || '',
        businessName: user?.storeName || 'KedaiMbo',
        outletId: o.id,
        outletName: o.name,
        role: user?.role || 'OWNERMERCHANT',
      }))
    },
    enabled,
  })
}

/**
 * Directly select merchant and outlet without hook context.
 * Useful for automated restoration during session reload or background operations.
 */
export async function selectMerchantDirect(tenantId: string, outletId: string, token?: string): Promise<AuthResponse> {
  setLastOutletSelection({ tenantId, outletId })
  if (env.apiMode === 'mock') {
    return mockAuthAdapter.selectMerchantDirect(tenantId, outletId)
  }

  await getCsrfToken()
  const response = token
    ? await apiClient.post<ApiResponse<AuthResponse>>(
        '/auth/select-merchant',
        { tenantId, outletId },
        { headers: { Authorization: `Bearer ${token}` } }
      )
    : await apiClient.post<ApiResponse<AuthResponse>>('/auth/select-merchant', {
        tenantId,
        outletId,
      })
  const session = unwrapApiResponse(response.data)
  setAccessToken(session.accessToken)
  return session
}

/**
 * Select active merchant and outlet to obtain scoped session
 */
export function useSelectMerchantMutation() {
  const { login } = useAuth()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (payload: SelectMerchantInput): Promise<AuthResponse> => {
      if (env.apiMode === 'mock') {
        const { session, user } = mockAuthAdapter.selectMerchant(payload)
        login(session, user)
        setLastOutletSelection({ tenantId: payload.tenantId, outletId: payload.outletId })
        return session
      }
      await getCsrfToken()
      const response = await apiClient.post<ApiResponse<AuthResponse>>('/auth/select-merchant', {
        tenantId: payload.tenantId,
        outletId: payload.outletId,
      })
      const session = unwrapApiResponse(response.data)
      setAccessToken(session.accessToken)
      login(session, {
        storeId: payload.tenantId,
        outletId: payload.outletId,
      })
      setLastOutletSelection({ tenantId: payload.tenantId, outletId: payload.outletId })
      return session
    },
    onSuccess: (_, payload) => {
      setLastOutletSelection({ tenantId: payload.tenantId, outletId: payload.outletId })
      queryClient.clear()
    },
  })
}

/**
 * Logout session and clear tokens
 */
export function useLogoutMutation() {
  const { logout } = useAuth()

  return useMutation({
    mutationFn: () => logout(),
  })
}
