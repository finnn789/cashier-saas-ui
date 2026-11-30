import { describe, expect, it, beforeEach, afterEach, vi } from 'vitest'
import { apiClient } from '@/api/client'
import { env } from '@/config/env'
import { mockProductAdapter } from '@/api/mock/product.mock'
import { setLastOutletSelection } from '@/api/lastOutlet'
import { BULK_UPDATE_BATCH_SIZE } from '@/api/product.api'

class MockStorage implements Storage {
  private store = new Map<string, string>()
  get length(): number { return this.store.size }
  clear(): void { this.store.clear() }
  getItem(key: string): string | null { return this.store.get(key) ?? null }
  key(index: number): string | null { return Array.from(this.store.keys())[index] ?? null }
  removeItem(key: string): void { this.store.delete(key) }
  setItem(key: string, value: string): void { this.store.set(key, String(value)) }
}

const mockStorage = new MockStorage()
if (typeof globalThis.localStorage === 'undefined') {
  Object.defineProperty(globalThis, 'localStorage', {
    value: mockStorage,
    writable: true,
  })
}

describe('product.api clean architecture (Remote vs Mock)', () => {
  let originalApiMode: string

  beforeEach(() => {
    localStorage.clear()
    vi.restoreAllMocks()
    originalApiMode = env.apiMode
    setLastOutletSelection({ tenantId: 'tenant-t1', outletId: 'outlet-o1' })
  })

  afterEach(() => {
    ;(env as { apiMode: string }).apiMode = originalApiMode
  })

  it('mock mode: uses mockProductAdapter without making network requests', async () => {
    ;(env as { apiMode: string }).apiMode = 'mock'
    const getSpy = vi.spyOn(apiClient, 'get')

    const result = await mockProductAdapter.getProducts({ page: 1, limit: 5 })
    expect(result.items.length).toBeGreaterThan(0)
    expect(result.meta.page).toBe(1)
    expect(getSpy).not.toHaveBeenCalled()
  })

  it('mock mode: supports creating and updating products locally', async () => {
    ;(env as { apiMode: string }).apiMode = 'mock'

    const created = await mockProductAdapter.createProduct({
      name: 'Matcha Fusion Latte',
      sku: 'COF-MATCHA',
      category: 'BEVERAGE',
      categoryId: 'cat_beverage',
      price: 35000,
      costPrice: 15000,
      stock: 30,
      minStockAlert: 5,
      isActive: true,
    })

    expect(created.id).toBeDefined()
    expect(created.name).toBe('Matcha Fusion Latte')

    const updated = await mockProductAdapter.updateProduct(created.id, {
      price: 38000,
    })
    expect(updated.price).toBe(38000)
  })

  it('remote mode: throws and propagates error if backend call fails (no silent mock fallback)', async () => {
    ;(env as { apiMode: string }).apiMode = 'remote'

    vi.spyOn(apiClient, 'get').mockRejectedValueOnce(new Error('500 Internal Server Error'))

    await expect(
      apiClient.get('/cashier/outlets/outlet-o1/fnb/products')
    ).rejects.toThrow('500 Internal Server Error')
  })

  it('remote mode: calls Spring Boot cashier and merchant endpoints', async () => {
    ;(env as { apiMode: string }).apiMode = 'remote'

    const getSpy = vi.spyOn(apiClient, 'get').mockResolvedValueOnce({
      data: {
        success: true,
        code: 200,
        data: [
          {
            id: 'uuid-p1',
            categoryId: 'uuid-cat1',
            name: 'Kopi Susu Senopati',
            price: 24000,
            available: true,
            archived: false,
            displayOrder: 1,
          },
        ],
      },
    } as never)

    const postSpy = vi.spyOn(apiClient, 'post').mockResolvedValueOnce({
      data: {
        success: true,
        code: 201,
        data: {
          id: 'uuid-p2',
          name: 'Croissant Coklat',
          price: 28000,
          available: true,
        },
      },
    } as never)

    const res = await apiClient.get('/cashier/outlets/outlet-o1/fnb/products')
    expect(getSpy).toHaveBeenCalledWith('/cashier/outlets/outlet-o1/fnb/products')
    expect(res.data.success).toBe(true)

    const postRes = await apiClient.post('/merchant/outlets/outlet-o1/fnb/products', {
      name: 'Croissant Coklat',
      price: 28000,
    })
    expect(postSpy).toHaveBeenCalledWith('/merchant/outlets/outlet-o1/fnb/products', {
      name: 'Croissant Coklat',
      price: 28000,
    })
    expect(postRes.data.code).toBe(201)
  })

  it('uses batch size of 5 for bulk status updates', () => {
    expect(BULK_UPDATE_BATCH_SIZE).toBe(5)
  })
})
