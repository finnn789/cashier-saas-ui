import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios'
import { env } from '@/config/env'
import { getAccessToken, setAccessToken, isPlatformSession } from './session'
import type { ApiResponse } from '@/types/common'
import type { AuthResponse } from '@/types/auth'
import {
  unwrapApiResponse,
  ApiErrorResponse,
  ApiConflictError,
  OutletOverAllowanceError,
  type OutletOverAllowanceData,
  RateLimitError,
  isApiErrorResponse,
} from './response'

export const AUTH_TOKEN_KEY = 'cashier_saas_auth_token'
export const AUTH_USER_KEY = 'cashier_saas_auth_user'

const NETWORK_ERROR_MESSAGE = 'Koneksi internet terputus atau server tidak dapat dihubungi.'

let rateLimitedUntil = 0

export function getRateLimitedUntil(): number {
  return rateLimitedUntil
}

export const apiClient = axios.create({
  baseURL: env.apiUrl,
  timeout: env.apiTimeoutMs,
  withCredentials: env.withCredentials,
  withXSRFToken: env.withCredentials,
  xsrfCookieName: 'XSRF-TOKEN',
  xsrfHeaderName: 'X-XSRF-TOKEN',
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
})

// Request Interceptor: Attach Auth Token
apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    // Default Content-Type JSON membuat axios mengubah FormData menjadi JSON; biarkan browser memberi multipart + boundary.
    if (typeof FormData !== 'undefined' && config.data instanceof FormData) {
      config.headers.delete('Content-Type')
    }
    // Jangan sertakan header Authorization Bearer untuk endpoint refresh, login, register, atau csrf.
    // Backend Spring Boot akan menolak /auth/refresh jika menerima Authorization Bearer yang kedaluwarsa.
    const isAuthBypassEndpoint =
      config.url?.includes('/auth/refresh') ||
      config.url?.includes('/auth/login') ||
      config.url?.includes('/auth/register') ||
      config.url?.includes('/auth/csrf')

    if (isAuthBypassEndpoint) {
      if (config.headers) {
        delete config.headers.Authorization
      }
      return config
    }

    const token =
      env.apiMode === 'mock' && typeof localStorage !== 'undefined'
        ? localStorage.getItem(AUTH_TOKEN_KEY)
        : getAccessToken()
    if (!config.headers.Authorization && token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error: AxiosError) => {
    return Promise.reject(error)
  },
)

let csrfPromise: Promise<string> | null = null

export async function getCsrfToken(): Promise<string> {
  if (env.apiMode === 'mock') return 'mock-csrf-token'
  if (csrfPromise) return csrfPromise

  csrfPromise = (async () => {
    try {
      const response = await apiClient.get<ApiResponse<string>>('/auth/csrf')
      const token = unwrapApiResponse(response.data)
      if (typeof token === 'string' && token) {
        apiClient.defaults.headers.common['X-XSRF-TOKEN'] = token
        return token
      }
      return ''
    } catch (error) {
      console.warn('Gagal memuat token CSRF dari server:', error)
      return ''
    } finally {
      csrfPromise = null
    }
  })()

  return csrfPromise
}

let refreshSessionPromise: Promise<AuthResponse> | null = null

export function refreshAuthSession(): Promise<AuthResponse> {
  if (env.apiMode === 'mock') {
    return Promise.resolve({
      accessToken: 'mock',
      tokenType: 'Bearer',
      expiresAt: '',
      nextStep: 'DASHBOARD',
    })
  }

  if (!refreshSessionPromise) {
    refreshSessionPromise = (async () => {
      try {
        // Ambil CSRF token terlebih dahulu
        await getCsrfToken()

        // Kirim request refresh (browser menyertakan cookie refreshToken)
        const response = await apiClient.post<ApiResponse<AuthResponse>>('/auth/refresh')
        let session = unwrapApiResponse(response.data)

        // Sesi tanpa tenant selalu kembali sebagai token ACCOUNT; admin platform menukarnya lagi.
        if (isPlatformSession()) {
          const platform = await apiClient.post<ApiResponse<AuthResponse>>('/auth/platform', undefined, {
            headers: { Authorization: `Bearer ${session.accessToken}` },
          })
          session = unwrapApiResponse(platform.data)
        }

        // Set access token baru di memori
        setAccessToken(session.accessToken)

        // Broadcast event agar AuthContext memperbarui user & state
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('auth:refreshed', { detail: session }))
        }

        return session
      } catch (error) {
        setAccessToken(null)
        throw error
      } finally {
        refreshSessionPromise = null
      }
    })()
  }

  return refreshSessionPromise
}

// Queue for failed requests while token refresh is pending
interface QueuedRequest {
  resolve: (value?: unknown) => void
  reject: (reason?: unknown) => void
  config: InternalAxiosRequestConfig
}

let isRefreshing = false
let failedQueue: QueuedRequest[] = []

const processQueue = (error: AxiosError | null, token: string | null = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error)
    } else if (token) {
      if (prom.config.headers) {
        prom.config.headers.Authorization = `Bearer ${token}`
      }
      prom.resolve(apiClient(prom.config))
    }
  })
  failedQueue = []
}

// Response Interceptor: Global Error Handling, 401 Auto-Refresh & Auth Expiration
apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as (InternalAxiosRequestConfig & { _retry?: boolean }) | undefined

    if (error.response?.status === 401 && originalRequest) {
      const isAuthEndpoint = originalRequest.url?.includes('/auth/')

      // Jika endpoint auth (misal /auth/login, /auth/refresh) yang 401, jangan retry refresh
      if (isAuthEndpoint) {
        if (originalRequest.url?.includes('/auth/refresh')) {
          setAccessToken(null)
          if (env.apiMode === 'mock' && typeof localStorage !== 'undefined') {
            localStorage.removeItem(AUTH_TOKEN_KEY)
            localStorage.removeItem(AUTH_USER_KEY)
          }
          if (typeof window !== 'undefined') {
            window.dispatchEvent(new Event('auth:unauthorized'))
          }
        }
        return Promise.reject(error)
      }

      // Jika belum pernah dicoba di-retry
      if (!originalRequest._retry) {
        if (isRefreshing) {
          // Antrekan request sampai proses refresh selesai
          return new Promise((resolve, reject) => {
            failedQueue.push({ resolve, reject, config: originalRequest })
          })
        }

        originalRequest._retry = true
        isRefreshing = true

        try {
          const session = await refreshAuthSession()
          const newAccessToken = session.accessToken

          processQueue(null, newAccessToken)

          if (originalRequest.headers) {
            originalRequest.headers.Authorization = `Bearer ${newAccessToken}`
          }
          return apiClient(originalRequest)
        } catch (refreshError) {
          processQueue(refreshError as AxiosError, null)
          setAccessToken(null)
          if (env.apiMode === 'mock' && typeof localStorage !== 'undefined') {
            localStorage.removeItem(AUTH_TOKEN_KEY)
            localStorage.removeItem(AUTH_USER_KEY)
          }
          if (typeof window !== 'undefined') {
            window.dispatchEvent(new Event('auth:unauthorized'))
          }
          return Promise.reject(refreshError)
        } finally {
          isRefreshing = false
        }
      }
    }

    // 400 Bad Request — Petakan validationErrors dari respons backend
    if (error.response?.status === 400) {
      const data = error.response.data as ApiResponse<unknown> | undefined
      const message = data?.message || 'Data yang dikirimkan tidak valid.'
      const validationErrors = data?.validationErrors
      const apiError = new ApiErrorResponse(message, {
        code: data?.code,
        status: 400,
        validationErrors,
        timestamp: data?.timestamp,
      })
      return Promise.reject(apiError)
    }

    // 403 Forbidden — Akses ditolak
    if (error.response?.status === 403) {
      const data = error.response.data as ApiResponse<unknown> | undefined
      const message = data?.message || 'Akses ditolak (403): Anda tidak memiliki hak akses untuk tindakan ini.'
      const apiError = new ApiErrorResponse(message, {
        code: data?.code,
        status: 403,
        timestamp: data?.timestamp,
      })
      return Promise.reject(apiError)
    }

    // 402 Payment Required / Outlet Over Allowance
    if (error.response?.status === 402) {
      const data = error.response.data as ApiResponse<OutletOverAllowanceData> | undefined
      const payload = data?.data
      if (payload && payload.reason === 'OUTLET_OVER_ALLOWANCE') {
        const apiError = new OutletOverAllowanceError(
          payload,
          data?.message || 'Batas outlet telah terlampaui.',
          { code: data?.code, status: 402, timestamp: data?.timestamp },
        )
        return Promise.reject(apiError)
      }
      const apiError = new ApiErrorResponse(data?.message || 'Batas outlet telah terlampaui (402).', {
        code: data?.code,
        status: 402,
        timestamp: data?.timestamp,
      })
      return Promise.reject(apiError)
    }

    // 404 Not Found — Resource tidak ditemukan
    if (error.response?.status === 404) {
      const data = error.response.data as ApiResponse<unknown> | undefined
      const message = data?.message || 'Data atau endpoint yang dicari tidak ditemukan (404).'
      const apiError = new ApiErrorResponse(message, {
        code: data?.code,
        status: 404,
        timestamp: data?.timestamp,
      })
      return Promise.reject(apiError)
    }

    // 409 Conflict — Generic conflict (e.g. DB unique violations or @Version mismatch; stock movements wait on pessimistic locks)
    if (error.response?.status === 409) {
      const data = error.response.data as ApiResponse<unknown> | undefined
      const message = data?.message || 'Terjadi konflik data pada server (409).'
      const apiError = new ApiConflictError(message, {
        code: data?.code,
        status: 409,
        validationErrors: data?.validationErrors,
        timestamp: data?.timestamp,
      })
      return Promise.reject(apiError)
    }

    // 429 Too Many Requests — Hormati header Retry-After & tampilkan message backend apa adanya
    if (error.response?.status === 429) {
      const data = error.response.data as ApiResponse<unknown> | undefined
      const headers = error.response.headers as Record<string, string | undefined> | undefined
      const retryAfterHeader = headers?.['retry-after'] || headers?.['Retry-After']
      const retryAfterSec = retryAfterHeader ? parseInt(String(retryAfterHeader), 10) || 60 : 60
      const message =
        data?.message || `Terlalu banyak permintaan. Coba lagi dalam ${retryAfterSec} detik.`

      const until = Date.now() + retryAfterSec * 1000
      if (until > rateLimitedUntil) {
        rateLimitedUntil = until
      }

      if (typeof window !== 'undefined') {
        window.dispatchEvent(
          new CustomEvent('api:rate-limited', {
            detail: { retryAfterSeconds: retryAfterSec, rateLimitedUntil },
          }),
        )
      }

      const apiError = new RateLimitError(retryAfterSec, message, {
        code: data?.code || 429,
        status: 429,
        timestamp: data?.timestamp,
      })
      return Promise.reject(apiError)
    }

    // 5xx Server Error — Sembunyikan detail sensitif ke user, log di dev
    if (error.response?.status && error.response.status >= 500) {
      if (import.meta.env.DEV) {
        console.error('[API 5xx Server Error]:', {
          url: originalRequest?.url,
          status: error.response.status,
          data: error.response.data,
        })
      }
      const data = error.response.data as ApiResponse<unknown> | undefined
      const message = data?.message || 'Layanan sedang sibuk atau mengalami kendala. Silakan coba beberapa saat lagi.'
      const apiError = new ApiErrorResponse(message, {
        code: data?.code,
        status: error.response.status,
        timestamp: data?.timestamp,
      })
      return Promise.reject(apiError)
    }

    // Network error / disconnected
    if (!error.response) {
      const apiError = new ApiErrorResponse(NETWORK_ERROR_MESSAGE)
      return Promise.reject(apiError)
    }

    return Promise.reject(error)
  },
)

/** Penanda galat jaringan agar UI bisa menampilkan teks dari kamus (t.auth.offlineError). */
export function isNetworkError(error: unknown): boolean {
  return isApiErrorResponse(error) && error.message === NETWORK_ERROR_MESSAGE
}

export function getErrorMessage(error: unknown): string {
  if (isApiErrorResponse(error)) {
    return error.message
  }
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as ApiResponse<unknown> | undefined
    if (data?.message) return data.message
    if (error.response?.status === 403) return 'Akses ditolak (403): Anda tidak memiliki hak akses untuk tindakan ini.'
    if (error.response?.status === 404) return 'Data atau outlet tidak ditemukan (404).'
    if (error.response?.status === 409) return 'Data baru saja diubah oleh proses lain. Silakan coba lagi.'
    if (error.response?.status === 429) return 'Terlalu banyak permintaan. Silakan tunggu beberapa saat.'
    if (error.response?.status && error.response.status >= 500) {
      return 'Layanan sedang sibuk atau mengalami kendala. Silakan coba beberapa saat lagi.'
    }
    return error.message || 'Terjadi kesalahan pada server'
  }
  if (error instanceof Error) {
    return error.message
  }
  return 'Terjadi kesalahan tidak terduga'
}
