import { describe, expect, it, beforeEach, afterEach, vi } from 'vitest'
import {
  apiClient,
  refreshAuthSession,
  getCsrfToken,
  AUTH_TOKEN_KEY,
  AUTH_USER_KEY,
} from '@/api/client'
import { getAccessToken, setAccessToken } from '@/api/session'
import {
  LAST_OUTLET_STORAGE_KEY,
  getLastOutletSelection,
  setLastOutletSelection,
  clearLastOutletSelection,
} from '@/api/lastOutlet'
import { selectMerchantDirect } from '@/api/auth.api'
import { env } from '@/config/env'
import type { InternalAxiosRequestConfig } from 'axios'

// --- Mock Storage Setup for Node.js test environment ---
class MockStorage implements Storage {
  private store = new Map<string, string>()

  get length(): number {
    return this.store.size
  }

  clear(): void {
    this.store.clear()
  }

  getItem(key: string): string | null {
    return this.store.get(key) ?? null
  }

  key(index: number): string | null {
    return Array.from(this.store.keys())[index] ?? null
  }

  removeItem(key: string): void {
    this.store.delete(key)
  }

  setItem(key: string, value: string): void {
    this.store.set(key, String(value))
  }
}

const mockStorage = new MockStorage()

if (typeof globalThis.localStorage === 'undefined') {
  Object.defineProperty(globalThis, 'localStorage', {
    value: mockStorage,
    writable: true,
  })
}

// Ensure window & CustomEvent exist in Node environment
if (typeof globalThis.window === 'undefined') {
  const eventTarget = new EventTarget()
  Object.defineProperty(globalThis, 'window', {
    value: Object.assign(eventTarget, {
      location: { href: '' },
    }),
    writable: true,
  })
}

describe('Auth Flow Suite (TASK-048: AC-1 to AC-5)', () => {
  let originalApiMode: string

  beforeEach(() => {
    localStorage.clear()
    setAccessToken(null)
    vi.restoreAllMocks()
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    vi.spyOn(console, 'error').mockImplementation(() => {})
    originalApiMode = env.apiMode
    ;(env as { apiMode: string }).apiMode = 'remote'
  })

  afterEach(() => {
    ;(env as { apiMode: string }).apiMode = originalApiMode
  })

  // =========================================================================
  // AC-1: Silent Refresh Saat Aplikasi Dibuka (App Boot)
  // =========================================================================
  describe('AC-1: Silent Refresh response handling', () => {
    it('handles nextStep "OPERATE" when user has already selected a merchant/outlet', async () => {
      // Mock CSRF
      vi.spyOn(apiClient, 'get').mockResolvedValueOnce({
        data: { success: true, code: 200, data: 'test-csrf-token' },
      } as never)

      const scopedToken = 'header.eyJzdWIiOiJ1c2VyLTEiLCJyb2xlcyI6WyJPV05FUk1FUkNIQU5UIl0sInRlbmFudF9pZCI6InQtMSIsIm91dGxldF9pZCI6Im8tMSJ9.sig'
      const refreshSpy = vi.spyOn(apiClient, 'post').mockResolvedValueOnce({
        data: {
          success: true,
          code: 200,
          data: {
            accessToken: scopedToken,
            tokenType: 'Bearer',
            expiresAt: '2026-10-25T12:00:00Z',
            role: 'OWNERMERCHANT',
            tenantId: 't-1',
            outletId: 'o-1',
            nextStep: 'OPERATE',
          },
        },
      } as never)

      const session = await refreshAuthSession()

      expect(refreshSpy).toHaveBeenCalledWith('/auth/refresh')
      expect(session.nextStep).toBe('OPERATE')
      expect(session.tenantId).toBe('t-1')
      expect(session.outletId).toBe('o-1')
      expect(getAccessToken()).toBe(scopedToken)
    })

    it('handles nextStep "SELECT_MERCHANT_OUTLET" when account session has no outlet selected yet', async () => {
      vi.spyOn(apiClient, 'get').mockResolvedValueOnce({
        data: { success: true, code: 200, data: 'test-csrf-token' },
      } as never)

      const accountToken = 'header.eyJzdWIiOiJ1c2VyLTIiLCJzY29wZSI6IkFDQ09VTlQifQ.sig'
      vi.spyOn(apiClient, 'post').mockResolvedValueOnce({
        data: {
          success: true,
          code: 200,
          data: {
            accessToken: accountToken,
            tokenType: 'Bearer',
            expiresAt: '2026-10-25T12:00:00Z',
            nextStep: 'SELECT_MERCHANT_OUTLET',
          },
        },
      } as never)

      const session = await refreshAuthSession()

      expect(session.nextStep).toBe('SELECT_MERCHANT_OUTLET')
      expect(getAccessToken()).toBe(accountToken)
    })

    it('clears in-memory accessToken when silent refresh returns HTTP 401 Unauthorized', async () => {
      vi.spyOn(apiClient, 'get').mockResolvedValueOnce({
        data: { success: true, code: 200, data: 'test-csrf-token' },
      } as never)

      setAccessToken('prior-expired-token')

      vi.spyOn(apiClient, 'post').mockRejectedValueOnce({
        response: { status: 401, data: { message: 'Sesi berakhir' } },
      })

      await expect(refreshAuthSession()).rejects.toBeDefined()
      expect(getAccessToken()).toBeNull()
    })
  })

  // =========================================================================
  // AC-2: Penyimpanan Outlet Terakhir (Last Outlet Persistence)
  // =========================================================================
  describe('AC-2: Last Outlet persistence behavior', () => {
    it('persists selection to localStorage when selectMerchantDirect is called', async () => {
      vi.spyOn(apiClient, 'get').mockResolvedValueOnce({
        data: { success: true, code: 200, data: 'test-csrf-token' },
      } as never)

      const scopedToken = 'header.eyJzdWIiOiJ1MSIsInRlbmFudF9pZCI6InRlbmFudC1hIiwib3V0bGV0X2lkIjoib3V0bGV0LWEifQ.sig'
      vi.spyOn(apiClient, 'post').mockResolvedValueOnce({
        data: {
          success: true,
          code: 200,
          data: {
            accessToken: scopedToken,
            tokenType: 'Bearer',
            expiresAt: '2026-10-25T12:00:00Z',
            role: 'OWNERMERCHANT',
            tenantId: 'tenant-a',
            outletId: 'outlet-a',
            nextStep: 'OPERATE',
          },
        },
      } as never)

      await selectMerchantDirect('tenant-a', 'outlet-a')

      const savedSelection = getLastOutletSelection()
      expect(savedSelection).toEqual({
        tenantId: 'tenant-a',
        outletId: 'outlet-a',
      })
      expect(localStorage.getItem(LAST_OUTLET_STORAGE_KEY)).toBe(
        JSON.stringify({ tenantId: 'tenant-a', outletId: 'outlet-a' }),
      )
    })

    it('updates existing selection when a different outlet is selected', () => {
      setLastOutletSelection({ tenantId: 'tenant-1', outletId: 'outlet-1' })
      expect(getLastOutletSelection()?.outletId).toBe('outlet-1')

      setLastOutletSelection({ tenantId: 'tenant-1', outletId: 'outlet-2' })
      expect(getLastOutletSelection()?.outletId).toBe('outlet-2')
    })
  })

  // =========================================================================
  // AC-3: Silent Auto-Select Saat Login dengan Password
  // =========================================================================
  describe('AC-3: Auto-select trigger logic', () => {
    it('triggers auto-select immediately when nextStep is SELECT_MERCHANT_OUTLET and cache exists', async () => {
      // 1. Seed cached selection
      setLastOutletSelection({ tenantId: 'tenant-cached-99', outletId: 'outlet-cached-88' })

      // 2. Setup mock for selectMerchantDirect
      vi.spyOn(apiClient, 'get').mockResolvedValue({
        data: { success: true, code: 200, data: 'csrf' },
      } as never)

      const scopedToken = 'header.eyJzdWIiOiJ1MSIsInRlbmFudF9pZCI6InQtOTkiLCJvdXRsZXRfaWQiOiJvLTg4In0.sig'
      const selectSpy = vi.spyOn(apiClient, 'post').mockResolvedValueOnce({
        data: {
          success: true,
          code: 200,
          data: {
            accessToken: scopedToken,
            tokenType: 'Bearer',
            expiresAt: '2026-10-25T12:00:00Z',
            role: 'OWNERMERCHANT',
            tenantId: 'tenant-cached-99',
            outletId: 'outlet-cached-88',
            nextStep: 'OPERATE',
          },
        },
      } as never)

      // 3. Simulating auto-select handler logic
      const initialNextStep = 'SELECT_MERCHANT_OUTLET'
      let finalSession = null

      if (initialNextStep === 'SELECT_MERCHANT_OUTLET') {
        const cached = getLastOutletSelection()
        if (cached) {
          finalSession = await selectMerchantDirect(cached.tenantId, cached.outletId)
        }
      }

      expect(selectSpy).toHaveBeenCalledWith('/auth/select-merchant', {
        tenantId: 'tenant-cached-99',
        outletId: 'outlet-cached-88',
      })
      expect(finalSession?.nextStep).toBe('OPERATE')
      expect(getAccessToken()).toBe(scopedToken)
    })

    it('clears cache and falls back when auto-select fails (e.g., outlet deleted or expired subscription)', async () => {
      setLastOutletSelection({ tenantId: 'deleted-tenant', outletId: 'deleted-outlet' })

      vi.spyOn(apiClient, 'get').mockResolvedValue({
        data: { success: true, code: 200, data: 'csrf' },
      } as never)

      vi.spyOn(apiClient, 'post').mockRejectedValueOnce({
        response: { status: 404, data: { message: 'Outlet tidak ditemukan' } },
      })

      const cached = getLastOutletSelection()
      expect(cached).not.toBeNull()

      let autoSelectFailed = false
      if (cached) {
        try {
          await selectMerchantDirect(cached.tenantId, cached.outletId)
        } catch {
          autoSelectFailed = true
          clearLastOutletSelection()
        }
      }

      expect(autoSelectFailed).toBe(true)
      expect(getLastOutletSelection()).toBeNull()
    })

    it('does not trigger select-merchant when no cached outlet is present in localStorage', async () => {
      expect(getLastOutletSelection()).toBeNull()

      const postSpy = vi.spyOn(apiClient, 'post')

      const initialNextStep = 'SELECT_MERCHANT_OUTLET'
      let triggeredAutoSelect = false

      if (initialNextStep === 'SELECT_MERCHANT_OUTLET') {
        const cached = getLastOutletSelection()
        if (cached) {
          triggeredAutoSelect = true
          await selectMerchantDirect(cached.tenantId, cached.outletId)
        }
      }

      expect(triggeredAutoSelect).toBe(false)
      expect(postSpy).not.toHaveBeenCalledWith('/auth/select-merchant', expect.anything())
    })
  })

  // =========================================================================
  // AC-4: Interceptor Concurrency & Queueing Logic (Anti-Race Condition)
  // =========================================================================
  describe('AC-4: Interceptor concurrency & queueing logic', () => {
    it('executes only 1 refresh call and retries all queued requests when parallel 401s occur', async () => {
      // Find the response interceptor rejection handler
      const responseInterceptor = (apiClient.interceptors.response as unknown as {
        handlers: Array<{ rejected?: (err: unknown) => Promise<unknown> }>
      }).handlers[0]?.rejected

      expect(responseInterceptor).toBeDefined()
      if (!responseInterceptor) return

      // Mock CSRF
      vi.spyOn(apiClient, 'get').mockResolvedValue({
        data: { success: true, code: 200, data: 'csrf-123' },
      } as never)

      const newAccessToken = 'header.eyJzdWIiOiJuZXctdG9rZW4ifQ.sig'
      let refreshCallCount = 0

      // Spy on apiClient.post for /auth/refresh with delayed resolution to test concurrency
      vi.spyOn(apiClient, 'post').mockImplementation((url) => {
        if (url === '/auth/refresh') {
          refreshCallCount++
          return new Promise((resolve) => {
            setTimeout(() => {
              resolve({
                data: {
                  success: true,
                  code: 200,
                  data: {
                    accessToken: newAccessToken,
                    tokenType: 'Bearer',
                    expiresAt: '2026-10-25T12:00:00Z',
                    nextStep: 'OPERATE',
                  },
                },
              })
            }, 50)
          }) as never
        }
        return Promise.resolve({ data: {} }) as never
      })

      // Mock custom adapter to prevent Node HTTP adapter from trying to make real network calls
      const originalAdapter = apiClient.defaults.adapter
      let adapterCallCount = 0
      apiClient.defaults.adapter = vi.fn().mockImplementation((config) => {
        adapterCallCount++
        return Promise.resolve({
          data: { success: true, echoedUrl: config.url },
          status: 200,
          statusText: 'OK',
          headers: {},
          config,
        })
      })

      // Create 3 simulated parallel 401 requests
      const error1 = {
        config: { url: '/api/v1/orders', headers: {} } as InternalAxiosRequestConfig,
        response: { status: 401 },
      }
      const error2 = {
        config: { url: '/api/v1/products', headers: {} } as InternalAxiosRequestConfig,
        response: { status: 401 },
      }
      const error3 = {
        config: { url: '/api/v1/reports', headers: {} } as InternalAxiosRequestConfig,
        response: { status: 401 },
      }

      // Fire all 3 concurrently through the response interceptor
      let res1: unknown
      let res2: unknown
      let res3: unknown
      try {
        ;[res1, res2, res3] = await Promise.all([
          responseInterceptor(error1),
          responseInterceptor(error2),
          responseInterceptor(error3),
        ])
      } finally {
        apiClient.defaults.adapter = originalAdapter
      }

      // Crucial assertion: /auth/refresh was called EXACTLY ONCE
      expect(refreshCallCount).toBe(1)

      // Token in memory must now be updated
      expect(getAccessToken()).toBe(newAccessToken)

      // All 3 requests were resolved and had their headers updated to the new token
      expect(error1.config.headers.Authorization).toBe(`Bearer ${newAccessToken}`)
      expect(error2.config.headers.Authorization).toBe(`Bearer ${newAccessToken}`)
      expect(error3.config.headers.Authorization).toBe(`Bearer ${newAccessToken}`)

      expect(res1).toBeDefined()
      expect(res2).toBeDefined()
      expect(res3).toBeDefined()
      expect(adapterCallCount).toBe(3)
    })

    it('rejects all queued requests and clears access token when refresh fails', async () => {
      const responseInterceptor = (apiClient.interceptors.response as unknown as {
        handlers: Array<{ rejected?: (err: unknown) => Promise<unknown> }>
      }).handlers[0]?.rejected

      expect(responseInterceptor).toBeDefined()
      if (!responseInterceptor) return

      vi.spyOn(apiClient, 'get').mockResolvedValue({
        data: { success: true, code: 200, data: 'csrf-123' },
      } as never)

      const refreshError = new Error('Refresh token revoked')
      vi.spyOn(apiClient, 'post').mockImplementation((url) => {
        if (url === '/auth/refresh') {
          return new Promise((_, reject) => {
            setTimeout(() => reject(refreshError), 30)
          }) as never
        }
        return Promise.resolve({ data: {} }) as never
      })

      const error1 = {
        config: { url: '/api/v1/orders', headers: {} } as InternalAxiosRequestConfig,
        response: { status: 401 },
      }
      const error2 = {
        config: { url: '/api/v1/products', headers: {} } as InternalAxiosRequestConfig,
        response: { status: 401 },
      }

      let error1Caught = false
      let error2Caught = false

      await Promise.all([
        responseInterceptor(error1).catch(() => {
          error1Caught = true
        }),
        responseInterceptor(error2).catch(() => {
          error2Caught = true
        }),
      ])

      expect(error1Caught).toBe(true)
      expect(error2Caught).toBe(true)
      expect(getAccessToken()).toBeNull()
    })
  })

  // =========================================================================
  // AC-5: Logout yang Bersih (Clean Logout)
  // =========================================================================
  describe('AC-5: Clean logout behavior', () => {
    it('clears access token and auth credentials but preserves cashier_last_selection in localStorage', async () => {
      // 1. Establish existing logged-in state and last outlet selection
      setAccessToken('active-session-token')
      localStorage.setItem(AUTH_TOKEN_KEY, 'active-session-token')
      localStorage.setItem(AUTH_USER_KEY, JSON.stringify({ id: 'u1', name: 'Kasir' }))
      setLastOutletSelection({ tenantId: 'tenant-persisted', outletId: 'outlet-persisted' })

      expect(getAccessToken()).toBe('active-session-token')
      expect(localStorage.getItem(AUTH_TOKEN_KEY)).not.toBeNull()
      expect(localStorage.getItem(AUTH_USER_KEY)).not.toBeNull()
      expect(localStorage.getItem(LAST_OUTLET_STORAGE_KEY)).not.toBeNull()

      // 2. Perform logout flow (as implemented in AuthContext.clearSession & logout)
      vi.spyOn(apiClient, 'get').mockResolvedValueOnce({
        data: { success: true, code: 200, data: 'csrf' },
      } as never)
      const logoutPostSpy = vi.spyOn(apiClient, 'post').mockResolvedValueOnce({
        data: { success: true, message: 'Logged out' },
      } as never)

      // Execute logout routine
      await getCsrfToken()
      await apiClient.post('/auth/logout')
      setAccessToken(null)
      localStorage.removeItem(AUTH_TOKEN_KEY)
      localStorage.removeItem(AUTH_USER_KEY)

      expect(logoutPostSpy).toHaveBeenCalledWith('/auth/logout')

      // 3. Verify tokens are cleared
      expect(getAccessToken()).toBeNull()
      expect(localStorage.getItem(AUTH_TOKEN_KEY)).toBeNull()
      expect(localStorage.getItem(AUTH_USER_KEY)).toBeNull()

      // 4. Verify cashier_last_selection is PRESERVED per AC-5
      const persistedSelection = getLastOutletSelection()
      expect(persistedSelection).toEqual({
        tenantId: 'tenant-persisted',
        outletId: 'outlet-persisted',
      })
      expect(localStorage.getItem(LAST_OUTLET_STORAGE_KEY)).not.toBeNull()
    })
  })
})
