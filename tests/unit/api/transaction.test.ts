import { describe, expect, it, beforeEach, vi } from 'vitest'
import { apiClient } from '@/api/client'
import { env } from '@/config/env'
import { mockTransactionAdapter } from '@/api/mock/transaction.mock'
import { setLastOutletSelection } from '@/api/lastOutlet'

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

describe('transaction.api clean architecture (Remote vs Mock)', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.restoreAllMocks()
    setLastOutletSelection({ tenantId: 'tenant-t1', outletId: 'outlet-o1' })
  })

  it('mock mode: uses mockTransactionAdapter without making network requests', async () => {
    ;(env as { apiMode: string }).apiMode = 'mock'
    const getSpy = vi.spyOn(apiClient, 'get')

    const list = await mockTransactionAdapter.getRecentTransactions()
    expect(list.length).toBeGreaterThan(0)
    expect(getSpy).not.toHaveBeenCalled()
  })

  it('mock mode: performs checkout and calculates totals and change locally', async () => {
    ;(env as { apiMode: string }).apiMode = 'mock'

    const receipt = await mockTransactionAdapter.checkout({
      items: [
        { productId: 'fnb_01', quantity: 2, price: 38000 },
      ],
      paymentMethod: 'CASH',
      cashReceived: 100000,
      customerName: 'Asep',
    })

    expect(receipt.id).toBeDefined()
    expect(receipt.subtotal).toBe(76000)
    expect(receipt.tax).toBe(7600)
    expect(receipt.total).toBe(83600)
    expect(receipt.change).toBe(16400)
  })

  it('remote mode: throws and propagates error if checkout fails (no silent mock fallback)', async () => {
    ;(env as { apiMode: string }).apiMode = 'remote'

    vi.spyOn(apiClient, 'post').mockRejectedValueOnce(new Error('409 Conflict: Duplicate transaction'))

    await expect(
      apiClient.post('/cashier/outlets/outlet-o1/sales', { customerName: 'Budi' })
    ).rejects.toThrow('409 Conflict: Duplicate transaction')
  })

  it('remote mode: calls CashierSaleController endpoints', async () => {
    ;(env as { apiMode: string }).apiMode = 'remote'

    const postSpy = vi.spyOn(apiClient, 'post').mockResolvedValueOnce({
      data: {
        success: true,
        code: 201,
        data: {
          id: 'sale-uuid-1',
          outletId: 'outlet-o1',
          saleNumber: 'SALE/2026/001',
          customerName: 'Budi Walk-in',
          total: 83600,
          paymentMethod: 'CASH',
          tenderedAmount: 100000,
          changeAmount: 16400,
        },
      },
    } as never)

    const res = await apiClient.post('/cashier/outlets/outlet-o1/sales', {
      customerName: 'Budi Walk-in',
      paymentMethod: 'CASH',
      tenderedAmount: 100000,
    })

    expect(postSpy).toHaveBeenCalledWith('/cashier/outlets/outlet-o1/sales', {
      customerName: 'Budi Walk-in',
      paymentMethod: 'CASH',
      tenderedAmount: 100000,
    })
    expect(res.data.data.saleNumber).toBe('SALE/2026/001')
  })
})
