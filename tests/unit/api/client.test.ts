import { describe, expect, it, vi, beforeEach } from 'vitest'
import axios, { type InternalAxiosRequestConfig } from 'axios'
import { apiClient, getCsrfToken, refreshAuthSession, getRateLimitedUntil, isNetworkError } from '@/api/client'
import { ApiErrorResponse } from '@/api/response'
import { env } from '@/config/env'
import { getAccessToken } from '@/api/session'

describe('global API client', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('applies the validated URL, timeout and cookie policy', () => {
    expect(apiClient.defaults.baseURL).toBe(env.apiUrl)
    expect(apiClient.defaults.timeout).toBe(env.apiTimeoutMs)
    expect(apiClient.defaults.withCredentials).toBe(env.withCredentials)
  })

  it('fetches CSRF token and sets X-XSRF-TOKEN header', async () => {
    const originalApiMode = env.apiMode
    try {
      ;(env as { apiMode: string }).apiMode = 'remote'
      const getSpy = vi.spyOn(apiClient, 'get').mockResolvedValueOnce({
        data: {
          success: true,
          code: 200,
          data: 'test-csrf-token-123',
        },
      } as never)

      const token = await getCsrfToken()
      expect(token).toBe('test-csrf-token-123')
      expect(getSpy).toHaveBeenCalledWith('/auth/csrf')
      expect(apiClient.defaults.headers.common['X-XSRF-TOKEN']).toBe('test-csrf-token-123')
    } finally {
      ;(env as { apiMode: string }).apiMode = originalApiMode
    }
  })

  it('refreshes auth session and updates access token', async () => {
    const originalApiMode = env.apiMode
    try {
      ;(env as { apiMode: string }).apiMode = 'remote'
      vi.spyOn(apiClient, 'get').mockResolvedValueOnce({
        data: { success: true, code: 200, data: 'csrf-token' },
      } as never)

      const postSpy = vi.spyOn(apiClient, 'post').mockResolvedValueOnce({
        data: {
          success: true,
          code: 200,
          data: {
            accessToken: 'header.eyJzdWIiOiJ1MSIsImVtYWlsIjoidTFAdGVzdC5jb20ifQ.sig',
            tokenType: 'Bearer',
            expiresAt: '2026-10-07T20:00:00Z',
            nextStep: 'SELECT_MERCHANT_OUTLET',
          },
        },
      } as never)

      const session = await refreshAuthSession()
      expect(session.accessToken).toBe('header.eyJzdWIiOiJ1MSIsImVtYWlsIjoidTFAdGVzdC5jb20ifQ.sig')
      expect(postSpy).toHaveBeenCalledWith('/auth/refresh')
      expect(getAccessToken()).toBe('header.eyJzdWIiOiJ1MSIsImVtYWlsIjoidTFAdGVzdC5jb20ifQ.sig')
    } finally {
      ;(env as { apiMode: string }).apiMode = originalApiMode
    }
  })

  it('handles 429 Too Many Requests by setting rateLimitedUntil and dispatching event', async () => {
    let eventDetail: { retryAfterSeconds: number; rateLimitedUntil: number } | null = null
    const originalWindow = (globalThis as unknown as { window?: unknown }).window
    const fakeWindow = {
      dispatchEvent: vi.fn((e: Event) => {
        eventDetail = (e as CustomEvent<{ retryAfterSeconds: number; rateLimitedUntil: number }>).detail
        return true
      }),
    }
    ;(globalThis as unknown as { window: unknown }).window = fakeWindow

    const originalAdapter = apiClient.defaults.adapter
    apiClient.defaults.adapter = async () => {
      const err = new axios.AxiosError('Request failed with status code 429')
      err.response = {
        status: 429,
        statusText: 'Too Many Requests',
        headers: { 'retry-after': '45' },
        config: {} as InternalAxiosRequestConfig,
        data: {
          success: false,
          code: 429,
          message: 'Terlalu banyak permintaan. Coba lagi dalam 45 detik.',
        },
      }
      return Promise.reject(err)
    }

    try {
      await expect(apiClient.get('/test-429')).rejects.toThrow('Terlalu banyak permintaan')
      expect(getRateLimitedUntil()).toBeGreaterThan(Date.now())
      expect(eventDetail).toEqual(
        expect.objectContaining({
          retryAfterSeconds: 45,
        }),
      )
    } finally {
      apiClient.defaults.adapter = originalAdapter
      ;(globalThis as unknown as { window: unknown }).window = originalWindow
    }
  })

  it('isNetworkError detects only the disconnected-network error from the interceptor', async () => {
    const originalAdapter = apiClient.defaults.adapter
    apiClient.defaults.adapter = async (config) => {
      throw Object.assign(new axios.AxiosError('Network Error', 'ERR_NETWORK', config), { response: undefined })
    }
    try {
      const err = await apiClient.get('/offline-test').catch((e: unknown) => e)
      expect(isNetworkError(err)).toBe(true)
    } finally {
      apiClient.defaults.adapter = originalAdapter
    }
    expect(isNetworkError(new ApiErrorResponse('Lainnya', { status: 500 }))).toBe(false)
    expect(isNetworkError(new Error('x'))).toBe(false)
  })
})
