import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { CartItem, CheckoutPayload, PaymentMethod, TransactionReceipt } from '@/types/pos'
import { apiClient } from './client'
import { productKeys } from './product.api'
import { env } from '@/config/env'
import { useAuth } from '@/context/AuthContext'
import type { ApiResponse } from '@/types/common'
import { unwrapApiResponse } from './response'
import { getLastOutletSelection } from './lastOutlet'
import { mockTransactionAdapter } from './mock/transaction.mock'

export { mockTransactionAdapter }

function mapCashierSaleToReceipt(sale: Record<string, unknown>): TransactionReceipt {
  const id = String(sale.id || '')
  const invoiceNumber = String(sale.saleNumber || sale.invoiceNumber || `INV-${id.substring(0, 8)}`)
  const total = Number(sale.total) || 0
  const subtotal = sale.subtotal !== undefined ? Number(sale.subtotal) : total
  const tax = sale.tax !== undefined ? Number(sale.tax) : 0
  const paymentMethod = (sale.paymentMethod as PaymentMethod) || 'CASH'
  const cashierName = String(sale.cashierName || sale.customerName || 'Kasir Toko')
  const createdAt = typeof sale.paidAt === 'string'
    ? sale.paidAt
    : (typeof sale.createdAt === 'string' ? sale.createdAt : new Date().toISOString())

  const rawItems = Array.isArray(sale.items) ? (sale.items as Record<string, unknown>[]) : []
  const items: CartItem[] = rawItems.map((item) => {
    if (item.product) {
      return item as unknown as CartItem
    }
    const catalogItemId = String(item.catalogItemId || item.productId || id)
    const itemPrice = Number(item.unitPrice || item.price || 0)
    const itemQty = Number(item.quantity || 1)
    return {
      id: catalogItemId,
      product: {
        id: catalogItemId,
        sku: typeof item.sku === 'string' ? item.sku : 'N/A',
        name: typeof item.name === 'string' ? item.name : 'Item Kasir',
        category: 'FOOD',
        price: itemPrice,
        costPrice: 0,
        stock: 99,
        minStockAlert: 0,
        isActive: true,
        createdAt: '',
        updatedAt: '',
      },
      quantity: itemQty,
      unitPrice: itemPrice,
      notes: typeof item.notes === 'string' ? item.notes : undefined,
    }
  })

  return {
    id,
    invoiceNumber,
    items,
    paymentMethod,
    subtotal,
    tax,
    total,
    cashReceived:
      sale.tenderedAmount !== undefined ? Number(sale.tenderedAmount) : (sale.cashReceived as number | undefined),
    change:
      sale.changeAmount !== undefined ? Number(sale.changeAmount) : (sale.change as number | undefined),
    createdAt,
    cashierName,
  }
}

export const transactionKeys = {
  all: ['transactions'] as const,
  recent: (scope: string = '') => [...transactionKeys.all, scope, 'recent'] as const,
}

export function useRecentTransactionsQuery() {
  const { user } = useAuth()
  const outletId = user?.outletId || getLastOutletSelection()?.outletId
  const scope = `${user?.storeId || 'account'}/${outletId || 'none'}`

  return useQuery<TransactionReceipt[]>({
    queryKey: transactionKeys.recent(scope),
    queryFn: async () => {
      if (env.apiMode === 'mock') {
        return mockTransactionAdapter.getRecentTransactions()
      }

      if (!outletId) {
        return []
      }

      const res = await apiClient.get<ApiResponse<unknown>>(`/cashier/outlets/${outletId}/sales`)
      const rawData = unwrapApiResponse(res.data)
      const list = Array.isArray(rawData) ? (rawData as Record<string, unknown>[]) : []
      return list.map(mapCashierSaleToReceipt)
    },
  })
}

export function useCheckoutMutation() {
  const { user } = useAuth()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (payload: CheckoutPayload): Promise<TransactionReceipt> => {
      if (env.apiMode === 'mock') {
        return mockTransactionAdapter.checkout(payload)
      }

      const outletId = user?.outletId || getLastOutletSelection()?.outletId
      if (!outletId) {
        throw new Error('Outlet aktif belum dipilih')
      }

      const calculatedTotal = payload.items.reduce((sum, item) => sum + item.price * item.quantity, 0)
      const saleRequest = {
        customerName: payload.customerName?.trim() || 'Pelanggan Kasir',
        items: payload.items.map((item) => ({
          catalogItemId: item.productId,
          quantity: item.quantity,
        })),
        paymentMethod: payload.paymentMethod === 'CASH' ? 'CASH' : 'NON_CASH',
        tenderedAmount: payload.cashReceived ?? calculatedTotal,
        paymentReference: payload.paymentMethod !== 'CASH' ? payload.paymentMethod : undefined,
      }

      const res = await apiClient.post<ApiResponse<Record<string, unknown>>>(
        `/cashier/outlets/${outletId}/sales`,
        saleRequest,
        {
          headers: {
            'Idempotency-Key': crypto.randomUUID(),
          },
        },
      )
      const data = unwrapApiResponse(res.data)
      return mapCashierSaleToReceipt(data)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: transactionKeys.all })
      queryClient.invalidateQueries({ queryKey: productKeys.lists() })
    },
  })
}
