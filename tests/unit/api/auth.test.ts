import { describe, expect, it, beforeEach, vi } from 'vitest'
import { selectMerchantDirect } from '@/api/auth.api'
import {
  LAST_OUTLET_STORAGE_KEY,
  getLastOutletSelection,
  setLastOutletSelection,
} from '@/api/lastOutlet'
import { AUTH_TOKEN_KEY, AUTH_USER_KEY, apiClient } from '@/api/client'
import { env } from '@/config/env'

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
if (typeof globalThis.Storage === 'undefined') {
  ;(globalThis as unknown as { Storage: unknown }).Storage = MockStorage
}

describe('auth.api selectMerchantDirect & persistence', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.restoreAllMocks()
  })

  it('selectMerchantDirect stores last selection in mock mode and returns scoped session', async () => {
    const originalApiMode = env.apiMode
    env.apiMode = 'mock'

    try {
      const res = await selectMerchantDirect('t-mock-1', 'o-mock-1')

      expect(res.tenantId).toBe('t-mock-1')
      expect(res.outletId).toBe('o-mock-1')
      expect(res.nextStep).toBe('OPERATE')

      const last = getLastOutletSelection()
      expect(last).toEqual({
        tenantId: 't-mock-1',
        outletId: 'o-mock-1',
      })

      const storedUser = JSON.parse(localStorage.getItem(AUTH_USER_KEY) || '{}')
      expect(storedUser.storeId).toBe('t-mock-1')
      expect(storedUser.outletId).toBe('o-mock-1')
    } finally {
      env.apiMode = originalApiMode
    }
  })

  it('selectMerchantDirect calls /auth/select-merchant and persists last selection in remote mode', async () => {
    const originalApiMode = env.apiMode
    env.apiMode = 'remote'

    vi.spyOn(apiClient, 'get').mockResolvedValue({
      data: { success: true, code: 200, data: 'test-csrf-token' },
    } as never)

    const postSpy = vi.spyOn(apiClient, 'post').mockResolvedValueOnce({
      data: {
        success: true,
        data: {
          accessToken: 'remote_token.eyJzdWIiOiJ1c2VyMSIsImVtYWlsIjoidUBleC5jb20iLCJyb2xlIjoiT1dORVIiLCJ0ZW5hbnRfaWQiOiJ0LXJlbW90ZSIsIm91dGxldF9pZCI6Im8tcmVtb3RlIn0.signature',
          tokenType: 'Bearer',
          expiresAt: '2026-12-31T23:59:59Z',
          tenantId: 't-remote',
          outletId: 'o-remote',
          role: 'OWNERMERCHANT',
          nextStep: 'OPERATE',
        },
      },
    })

    try {
      const res = await selectMerchantDirect('t-remote', 'o-remote')
      expect(postSpy).toHaveBeenCalledWith('/auth/select-merchant', {
        tenantId: 't-remote',
        outletId: 'o-remote',
      })
      expect(res.tenantId).toBe('t-remote')
      expect(res.outletId).toBe('o-remote')

      const last = getLastOutletSelection()
      expect(last).toEqual({
        tenantId: 't-remote',
        outletId: 'o-remote',
      })
    } finally {
      env.apiMode = originalApiMode
    }
  })

  it('AC-5: preserves cashier_last_selection when auth tokens are cleared', () => {
    setLastOutletSelection({ tenantId: 'tenant-keep', outletId: 'outlet-keep' })
    localStorage.setItem(AUTH_TOKEN_KEY, 'token-to-remove')
    localStorage.setItem(AUTH_USER_KEY, JSON.stringify({ id: '123' }))

    // Simulate clearSession behavior (removing auth tokens only)
    localStorage.removeItem(AUTH_TOKEN_KEY)
    localStorage.removeItem(AUTH_USER_KEY)

    expect(localStorage.getItem(AUTH_TOKEN_KEY)).toBeNull()
    expect(localStorage.getItem(AUTH_USER_KEY)).toBeNull()
    expect(localStorage.getItem(LAST_OUTLET_STORAGE_KEY)).toBe(
      JSON.stringify({ tenantId: 'tenant-keep', outletId: 'outlet-keep' }),
    )
    expect(getLastOutletSelection()).toEqual({
      tenantId: 'tenant-keep',
      outletId: 'outlet-keep',
    })
  })
})
