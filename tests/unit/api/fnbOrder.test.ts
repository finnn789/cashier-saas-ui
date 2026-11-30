import { describe, expect, it, beforeEach, afterEach, vi } from 'vitest'
import { apiClient } from '@/api/client'
import { env } from '@/config/env'
import {
  ORDER_LIST_POLL_MS,
  useReplaceFnbOrderItemsMutation,
} from '@/api/fnbOrder.api'
import { mockFnbOrderAdapter } from '@/api/mock/fnbOrder.mock'
import { setLastOutletSelection } from '@/api/lastOutlet'
import type { FnbPosOrderRequest } from '@/types/fnbOrder'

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

const mockInvalidateQueries = vi.fn()

vi.mock('@/context/AuthContext', () => ({
  useAuth: () => ({ user: { outletId: 'outlet-test-01', name: 'Kasir Test' } }),
}))

vi.mock('@tanstack/react-query', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@tanstack/react-query')>()
  return {
    ...actual,
    useQueryClient: () => ({
      invalidateQueries: mockInvalidateQueries,
    }),
    useMutation: ({
      mutationFn,
      onSuccess,
    }: {
      mutationFn: (vars: unknown) => Promise<unknown>
      onSuccess?: (data: unknown, vars: unknown) => void
    }) => ({
      mutateAsync: async (vars: unknown) => {
        const result = await mutationFn(vars)
        if (onSuccess) {
          onSuccess(result, vars)
        }
        return result
      },
    }),
  }
})

describe('fnbOrder API & Mock Adapter (WP-A Architecture)', () => {
  let originalApiMode: string

  beforeEach(() => {
    localStorage.clear()
    vi.clearAllMocks()
    originalApiMode = env.apiMode
    setLastOutletSelection({ tenantId: 'tenant-demo', outletId: 'outlet-test-01' })
    mockFnbOrderAdapter.openShift({ openingCash: 100000 })
  })

  afterEach(() => {
    ;(env as { apiMode: string }).apiMode = originalApiMode
  })

  describe('Constant & Configuration', () => {
    it('exports ORDER_LIST_POLL_MS set to 15000 (15s)', () => {
      expect(ORDER_LIST_POLL_MS).toBe(15000)
    })
  })

  describe('createOrder without table assignment', () => {
    it('creates a new order with status OPEN and without dining table properties', () => {
      const payload: FnbPosOrderRequest = {
        serviceType: 'TAKEAWAY',
        customerLabel: 'Budi Santoso',
        items: [
          { productId: 'fnb_01', quantity: 2, optionIds: [] },
        ],
      }

      const order = mockFnbOrderAdapter.createOrder(payload)

      expect(order.orderId).toBeDefined()
      expect(order.orderNumber).toMatch(/^POS-\d+$/)
      expect(order.status).toBe('OPEN')
      expect(order.paymentStatus).toBe('UNPAID')
      expect(order.customerLabel).toBe('Budi Santoso')
      expect(order.serviceType).toBe('TAKEAWAY')
      // Must NOT contain dining table keys
      const disallowedKeys = ['table' + 'Id', 'table' + 'Name']
      for (const k of disallowedKeys) {
        expect((order as unknown as Record<string, unknown>)[k]).toBeUndefined()
      }
      expect(order.items.length).toBe(1)
      expect(order.items[0].quantity).toBe(2)
      expect(order.subtotal).toBeGreaterThan(0)
      expect(order.total).toBe(order.subtotal + order.taxAmount)
    })
  })

  describe('replaceOrderItems via mockFnbOrderAdapter', () => {
    it('successfully replaces items on an OPEN & UNPAID order and recalculates totals', () => {
      // Create initial order with 1 item
      const initial = mockFnbOrderAdapter.createOrder({
        serviceType: 'DINE_IN',
        customerLabel: 'Meja 10',
        items: [{ productId: 'fnb_01', quantity: 1, optionIds: [] }],
      })
      const initialTotal = initial.total

      // Replace with 3 items of a different product
      const replacementPayload: FnbPosOrderRequest = {
        serviceType: 'DINE_IN',
        customerLabel: 'Meja 10 (Revisi)',
        items: [
          { productId: 'fnb_02', quantity: 3, note: 'Ekstra pedas', optionIds: [] },
        ],
      }

      const updated = mockFnbOrderAdapter.replaceOrderItems(initial.orderId, replacementPayload)

      expect(updated.orderId).toBe(initial.orderId)
      expect(updated.status).toBe('OPEN')
      expect(updated.paymentStatus).toBe('UNPAID')
      expect(updated.customerLabel).toBe('Meja 10 (Revisi)')
      expect(updated.items.length).toBe(1)
      expect(updated.items[0].quantity).toBe(3)
      expect(updated.items[0].note).toBe('Ekstra pedas')
      expect(updated.total).not.toBe(initialTotal)

      // Detail retrieval should return the updated order
      const fetched = mockFnbOrderAdapter.getOrderDetail(initial.orderId)
      expect(fetched.items[0].quantity).toBe(3)
      expect(fetched.customerLabel).toBe('Meja 10 (Revisi)')
    })

    it('throws error when attempting to replace items on a non-existent order', () => {
      expect(() => {
        mockFnbOrderAdapter.replaceOrderItems('non-existent-order', {
          serviceType: 'DINE_IN',
          customerLabel: 'Ghost',
          items: [{ productId: 'fnb_01', quantity: 1, optionIds: [] }],
        })
      }).toThrow('Pesanan F&B tidak ditemukan')
    })

    it('throws error when replacing items on an already COMPLETED order', () => {
      const order = mockFnbOrderAdapter.createOrder({
        serviceType: 'DINE_IN',
        customerLabel: 'Kak Rendi',
        items: [{ productId: 'fnb_01', quantity: 1, optionIds: [] }],
      })

      // Pay the order
      mockFnbOrderAdapter.payOrder(order.orderId, {
        method: 'CASH',
        amountTendered: order.total,
        idempotencyKey: 'idemp-1234567890123456',
      })

      expect(() => {
        mockFnbOrderAdapter.replaceOrderItems(order.orderId, {
          serviceType: 'DINE_IN',
          customerLabel: 'Kak Rendi',
          items: [{ productId: 'fnb_01', quantity: 2, optionIds: [] }],
        })
      }).toThrow('Hanya pesanan berstatus OPEN dan UNPAID yang dapat diubah itemnya')
    })

    it('throws error when replacing items on a CANCELLED order', () => {
      const order = mockFnbOrderAdapter.createOrder({
        serviceType: 'TAKEAWAY',
        customerLabel: 'Kak Sarah',
        items: [{ productId: 'fnb_01', quantity: 1, optionIds: [] }],
      })

      mockFnbOrderAdapter.cancelOrder(order.orderId, 'Pelanggan tidak jadi beli')

      expect(() => {
        mockFnbOrderAdapter.replaceOrderItems(order.orderId, {
          serviceType: 'TAKEAWAY',
          customerLabel: 'Kak Sarah',
          items: [{ productId: 'fnb_01', quantity: 2, optionIds: [] }],
        })
      }).toThrow('Hanya pesanan berstatus OPEN dan UNPAID yang dapat diubah itemnya')
    })
  })

  describe('useReplaceFnbOrderItemsMutation Hook', () => {
    it('executes replaceOrderItems in mock mode and triggers query invalidation', async () => {
      ;(env as { apiMode: string }).apiMode = 'mock'

      const created = mockFnbOrderAdapter.createOrder({
        serviceType: 'DINE_IN',
        customerLabel: 'Tamu A',
        items: [{ productId: 'fnb_01', quantity: 1, optionIds: [] }],
      })

      const mutation = useReplaceFnbOrderItemsMutation()
      const result = await mutation.mutateAsync({
        orderId: created.orderId,
        payload: {
          serviceType: 'DINE_IN',
          customerLabel: 'Tamu A Revisi',
          items: [{ productId: 'fnb_01', quantity: 4, optionIds: [] }],
        },
      })

      expect(result.orderId).toBe(created.orderId)
      expect(result.items[0].quantity).toBe(4)
      expect(result.customerLabel).toBe('Tamu A Revisi')

      // Ensure queries were invalidated
      expect(mockInvalidateQueries).toHaveBeenCalledWith({
        queryKey: ['fnb-orders', 'list'],
      })
      expect(mockInvalidateQueries).toHaveBeenCalledWith({
        queryKey: ['fnb-orders', 'detail', 'outlet-test-01', created.orderId],
      })
    })

    it('executes PUT request in remote mode with unwrapApiResponse', async () => {
      ;(env as { apiMode: string }).apiMode = 'remote'

      const putSpy = vi.spyOn(apiClient, 'put').mockResolvedValueOnce({
        data: {
          success: true,
          code: 200,
          data: {
            orderId: 'fnb-rem-1',
            orderNumber: 'POS-9999',
            source: 'POS',
            serviceType: 'DINE_IN',
            customerLabel: 'Remote Guest',
            status: 'OPEN',
            paymentStatus: 'UNPAID',
            createdAt: new Date().toISOString(),
            subtotal: 50000,
            taxRate: 0.1,
            taxAmount: 5000,
            serviceChargeRate: 0,
            serviceChargeAmount: 0,
            discountAmount: 0,
            total: 55000,
            items: [],
          },
        },
      } as never)

      const payload: FnbPosOrderRequest = {
        serviceType: 'DINE_IN',
        customerLabel: 'Remote Guest',
        items: [{ productId: 'prod_99', quantity: 2, optionIds: [] }],
      }

      const mutation = useReplaceFnbOrderItemsMutation()
      const res = await mutation.mutateAsync({
        orderId: 'fnb-rem-1',
        payload,
      })

      expect(putSpy).toHaveBeenCalledWith(
        '/cashier/outlets/outlet-test-01/fnb/orders/fnb-rem-1/items',
        payload,
      )
      expect(res.orderId).toBe('fnb-rem-1')
      expect(res.status).toBe('OPEN')
    })
  })

  describe('payOrder', () => {
    it('sets order status to COMPLETED and paymentStatus to PAID with correct change', () => {
      const order = mockFnbOrderAdapter.createOrder({
        serviceType: 'DINE_IN',
        customerLabel: 'Kak Dimas',
        items: [{ productId: 'fnb_01', quantity: 2, optionIds: [] }],
      })

      const tendered = order.total + 20000
      const payment = mockFnbOrderAdapter.payOrder(order.orderId, {
        method: 'CASH',
        amountTendered: tendered,
        idempotencyKey: 'idemp-pay-1234567890123',
      })

      expect(payment.orderId).toBe(order.orderId)
      expect(payment.method).toBe('CASH')
      expect(payment.amountPaid).toBe(tendered)
      expect(payment.changeAmount).toBe(20000)
      expect(payment.receiptNumber).toMatch(/^R-\d+$/)
      expect(payment.paidAt).toBeDefined()

      // Verify persisted status
      const updated = mockFnbOrderAdapter.getOrderDetail(order.orderId)
      expect(updated.status).toBe('COMPLETED')
      expect(updated.paymentStatus).toBe('PAID')
    })

    it('throws error when paying non-existent order', () => {
      expect(() => {
        mockFnbOrderAdapter.payOrder('non-existent-order', {
          method: 'CASH',
          amountTendered: 50000,
          idempotencyKey: 'idemp-1234567890123456',
        })
      }).toThrow('Pesanan F&B tidak ditemukan untuk pembayaran')
    })
  })

  describe('cancelOrder', () => {
    it('sets order status to CANCELLED with reason', () => {
      const order = mockFnbOrderAdapter.createOrder({
        serviceType: 'DINE_IN',
        customerLabel: 'Ibu Ratna',
        items: [{ productId: 'fnb_01', quantity: 1, optionIds: [] }],
      })

      const cancellation = mockFnbOrderAdapter.cancelOrder(
        order.orderId,
        'Pelanggan salah pesan menu',
      )

      expect(cancellation.orderId).toBe(order.orderId)
      expect(cancellation.status).toBe('CANCELLED')
      expect(cancellation.reason).toBe('Pelanggan salah pesan menu')

      // Verify persisted status
      const updated = mockFnbOrderAdapter.getOrderDetail(order.orderId)
      expect(updated.status).toBe('CANCELLED')
    })

    it('throws error when cancelling non-existent order', () => {
      expect(() => {
        mockFnbOrderAdapter.cancelOrder('non-existent-order', 'Batal')
      }).toThrow('Pesanan F&B tidak ditemukan untuk dibatalkan')
    })
  })
})
