import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type {
  FnbCancelOrderRequest,
  FnbCancellationResponse,
  FnbOrderFilterParams,
  FnbOrderPageResponse,
  FnbPaymentLabel,
  FnbPaymentRequest,
  FnbPaymentResponse,
  FnbPosOrderRequest,
  FnbReceiptResponse,
  FnbStaffOrderResponse,
  FnbMockPaymentResolutionRequest,
  FnbDiscountRequest,
  FnbDiscountResponse,
  FnbRefundRequest,
  FnbRefundResponse,
} from '@/types/fnbOrder'
import type { ApiResponse } from '@/types/common'
import { apiClient } from './client'
import { env } from '@/config/env'
import { useAuth } from '@/context/AuthContext'
import { unwrapApiResponse } from './response'
import { getLastOutletSelection } from './lastOutlet'
import { mockFnbOrderAdapter } from './mock/fnbOrder.mock'
import { fnbShiftKeys } from './fnbShift.api'

export { mockFnbOrderAdapter }

export const ORDER_LIST_POLL_MS = 15000

/**
 * Generate compliant idempotency key (1 to 128 characters, matching [A-Za-z0-9_-]{1,128})
 * DB unique key per tenant: permanent, no 24h TTL, no Redis. Reusing returns original result;
 * a new attempt requires a new key.
 */
export function generateIdempotencyKey(prefix?: string): string {
  const uuid =
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID().replace(/-/g, '')
      : Math.random().toString(36).substring(2, 18)
  const key = prefix ? `${prefix}_${uuid}` : uuid
  return key.replace(/[^A-Za-z0-9_-]/g, '').substring(0, 64)
}

/**
 * TanStack Query Keys Factory for F&B Staff Orders
 */
export const fnbOrderKeys = {
  all: ['fnb-orders'] as const,
  lists: () => [...fnbOrderKeys.all, 'list'] as const,
  list: (outletId?: string, params?: FnbOrderFilterParams) =>
    [...fnbOrderKeys.lists(), outletId || 'none', params || {}] as const,
  details: () => [...fnbOrderKeys.all, 'detail'] as const,
  detail: (orderId: string, outletId?: string) =>
    [...fnbOrderKeys.details(), outletId || 'none', orderId] as const,
  receipts: () => [...fnbOrderKeys.all, 'receipt'] as const,
  receipt: (orderId: string, outletId?: string) =>
    [...fnbOrderKeys.receipts(), outletId || 'none', orderId] as const,
  paymentLabels: (outletId?: string) => [...fnbOrderKeys.all, 'payment-labels', outletId || 'none'] as const,
}

/**
 * Query: Active non-cash payment labels of the outlet
 * GET /api/v1/cashier/outlets/{outletId}/fnb/payment-labels
 */
export function usePaymentLabelsQuery() {
  const { user } = useAuth()
  const outletId = user?.outletId || getLastOutletSelection()?.outletId

  return useQuery<FnbPaymentLabel[]>({
    queryKey: fnbOrderKeys.paymentLabels(outletId),
    queryFn: async () => {
      if (env.apiMode === 'mock') {
        return mockFnbOrderAdapter.listPaymentLabels()
      }

      if (!outletId) return []

      const res = await apiClient.get<ApiResponse<FnbPaymentLabel[]>>(
        `/cashier/outlets/${outletId}/fnb/payment-labels`,
      )
      const labels = unwrapApiResponse(res.data)
      return Array.isArray(labels) ? labels : []
    },
    enabled: Boolean(outletId) || env.apiMode === 'mock',
  })
}

/**
 * Query: List Orders (Collection 15: List Orders)
 * GET /api/v1/cashier/outlets/{outletId}/fnb/orders?page=0&size=20
 */
export function useFnbStaffOrdersQuery(
  params: FnbOrderFilterParams = {},
  options?: { poll?: boolean },
) {
  const { user } = useAuth()
  const outletId = user?.outletId || getLastOutletSelection()?.outletId

  return useQuery<FnbOrderPageResponse>({
    queryKey: fnbOrderKeys.list(outletId, params),
    queryFn: async () => {
      if (env.apiMode === 'mock') {
        return mockFnbOrderAdapter.listOrders(params)
      }

      if (!outletId) {
        return { orders: [], page: 0, size: 20, hasNext: false }
      }

      const queryParams = new URLSearchParams()
      if (params.page !== undefined) queryParams.set('page', String(params.page))
      if (params.size !== undefined) queryParams.set('size', String(params.size))
      if (params.status) queryParams.set('status', params.status)
      if (params.paymentStatus) queryParams.set('paymentStatus', params.paymentStatus)
      if (params.serviceType) queryParams.set('serviceType', params.serviceType)
      if (params.source) queryParams.set('source', params.source)
      if (params.search) queryParams.set('search', params.search)

      const queryStr = queryParams.toString()
      const url = `/cashier/outlets/${outletId}/fnb/orders${queryStr ? `?${queryStr}` : ''}`
      const res = await apiClient.get<ApiResponse<FnbOrderPageResponse>>(url)
      const data = unwrapApiResponse(res.data)

      if (data && Array.isArray(data.orders)) {
        return data
      }

      // If backend returns array directly
      if (Array.isArray(data)) {
        return {
          orders: data as FnbStaffOrderResponse[],
          page: 0,
          size: data.length,
          hasNext: false,
        }
      }

      return { orders: [], page: 0, size: 20, hasNext: false }
    },
    enabled: Boolean(outletId) || env.apiMode === 'mock',
    refetchInterval: options?.poll ? ORDER_LIST_POLL_MS : undefined,
    refetchOnWindowFocus: options?.poll ? true : undefined,
  })
}

/**
 * Query: Get Order Detail (Collection 15: Get Order Detail)
 * GET /api/v1/cashier/outlets/{outletId}/fnb/orders/{orderId}
 */
export function useFnbOrderDetailQuery(orderId?: string) {
  const { user } = useAuth()
  const outletId = user?.outletId || getLastOutletSelection()?.outletId

  return useQuery<FnbStaffOrderResponse>({
    queryKey: fnbOrderKeys.detail(orderId || '', outletId),
    queryFn: async () => {
      if (env.apiMode === 'mock') {
        return mockFnbOrderAdapter.getOrderDetail(orderId || '')
      }

      if (!outletId || !orderId) {
        throw new Error('Outlet atau Order ID tidak valid')
      }

      const res = await apiClient.get<ApiResponse<FnbStaffOrderResponse>>(
        `/cashier/outlets/${outletId}/fnb/orders/${orderId}`,
      )
      return unwrapApiResponse(res.data)
    },
    enabled: Boolean(outletId && orderId),
  })
}

export interface CreateFnbOrderVariables {
  payload: FnbPosOrderRequest
  idempotencyKey: string
}

/**
 * Mutation: Checkout POS Order (Collection 15: Checkout POS Order)
 * POST /api/v1/cashier/outlets/{outletId}/fnb/orders
 * Headers: Idempotency-Key
 */
export function useCreateFnbOrderMutation() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const outletId = user?.outletId || getLastOutletSelection()?.outletId

  return useMutation({
    mutationFn: async (
      variables: CreateFnbOrderVariables | (FnbPosOrderRequest & { idempotencyKey: string }),
    ): Promise<FnbStaffOrderResponse> => {
      const payload: FnbPosOrderRequest =
        'payload' in variables ? variables.payload : variables
      const idempotencyKey = variables.idempotencyKey

      if (env.apiMode === 'mock') {
        return mockFnbOrderAdapter.createOrder(payload)
      }

      if (!outletId) {
        throw new Error('Outlet aktif belum dipilih')
      }

      const headers: Record<string, string> = {}
      if (idempotencyKey) {
        headers['Idempotency-Key'] = idempotencyKey
      }

      const res = await apiClient.post<ApiResponse<FnbStaffOrderResponse>>(
        `/cashier/outlets/${outletId}/fnb/orders`,
        payload,
        {
          headers,
        },
      )
      return unwrapApiResponse(res.data)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: fnbOrderKeys.lists() })
      queryClient.invalidateQueries({ queryKey: ['inventory'] })
    },
  })
}

export interface ReplaceFnbOrderItemsVariables {
  orderId: string
  payload: FnbPosOrderRequest
}

/**
 * Mutation: Replace Items in Existing Open F&B Order
 * PUT /api/v1/cashier/outlets/{outletId}/fnb/orders/{orderId}/items
 */
export function useReplaceFnbOrderItemsMutation() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const outletId = user?.outletId || getLastOutletSelection()?.outletId

  return useMutation({
    mutationFn: async ({
      orderId,
      payload,
    }: ReplaceFnbOrderItemsVariables): Promise<FnbStaffOrderResponse> => {
      if (env.apiMode === 'mock') {
        return mockFnbOrderAdapter.replaceOrderItems(orderId, payload)
      }

      if (!outletId) {
        throw new Error('Outlet aktif belum dipilih')
      }

      const res = await apiClient.put<ApiResponse<FnbStaffOrderResponse>>(
        `/cashier/outlets/${outletId}/fnb/orders/${orderId}/items`,
        payload,
      )
      return unwrapApiResponse(res.data)
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: fnbOrderKeys.lists() })
      queryClient.invalidateQueries({ queryKey: fnbOrderKeys.detail(variables.orderId, outletId) })
    },
  })
}

/**
 * Mutation: Pay F&B Order
 * POST /api/v1/cashier/outlets/{outletId}/fnb/orders/{orderId}/payments
 */
export function usePayFnbOrderMutation() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const outletId = user?.outletId || getLastOutletSelection()?.outletId

  return useMutation({
    mutationFn: async ({
      orderId,
      request,
    }: {
      orderId: string
      request: FnbPaymentRequest
    }): Promise<FnbPaymentResponse> => {
      if (env.apiMode === 'mock') {
        return mockFnbOrderAdapter.payOrder(orderId, request)
      }

      if (!outletId) {
        throw new Error('Outlet aktif belum dipilih')
      }

      const res = await apiClient.post<ApiResponse<FnbPaymentResponse>>(
        `/cashier/outlets/${outletId}/fnb/orders/${orderId}/payments`,
        request,
      )
      return unwrapApiResponse(res.data)
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: fnbOrderKeys.lists() })
      queryClient.invalidateQueries({ queryKey: fnbOrderKeys.detail(variables.orderId, outletId) })
      queryClient.invalidateQueries({ queryKey: fnbOrderKeys.receipt(variables.orderId, outletId) })
      queryClient.invalidateQueries({ queryKey: fnbShiftKeys.all })
      queryClient.invalidateQueries({ queryKey: ['inventory'] })
    },
  })
}

/**
 * Fetch Order Receipt
 * GET /api/v1/cashier/outlets/{outletId}/fnb/orders/{orderId}/receipt
 */
export async function getFnbReceipt(outletId: string, orderId: string): Promise<FnbReceiptResponse> {
  if (env.apiMode === 'mock') {
    return mockFnbOrderAdapter.getReceipt(orderId)
  }

  if (!outletId || !orderId) {
    throw new Error('Outlet atau Order ID tidak valid')
  }

  const res = await apiClient.get<ApiResponse<FnbReceiptResponse>>(
    `/cashier/outlets/${outletId}/fnb/orders/${orderId}/receipt`,
  )
  return unwrapApiResponse(res.data)
}

/**
 * Query: Get Order Receipt
 * GET /api/v1/cashier/outlets/{outletId}/fnb/orders/{orderId}/receipt
 */
export function useFnbReceiptQuery(orderId?: string) {
  const { user } = useAuth()
  const outletId = user?.outletId || getLastOutletSelection()?.outletId

  return useQuery<FnbReceiptResponse>({
    queryKey: fnbOrderKeys.receipt(orderId || '', outletId),
    queryFn: () => getFnbReceipt(outletId!, orderId!),
    enabled: Boolean(outletId && orderId),
  })
}

/**
 * Mutation: Cancel F&B Order
 * POST /api/v1/cashier/outlets/{outletId}/fnb/orders/{orderId}/cancel
 */
export function useCancelFnbOrderMutation() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const outletId = user?.outletId || getLastOutletSelection()?.outletId

  return useMutation({
    mutationFn: async ({
      orderId,
      reason = 'Dibatalkan oleh kasir di modal pembayaran',
    }: {
      orderId: string
      reason?: string
    }): Promise<FnbCancellationResponse> => {
      if (env.apiMode === 'mock') {
        return mockFnbOrderAdapter.cancelOrder(orderId, reason)
      }

      if (!outletId) {
        throw new Error('Outlet aktif belum dipilih')
      }

      const body: FnbCancelOrderRequest = { reason }
      const res = await apiClient.post<ApiResponse<FnbCancellationResponse>>(
        `/cashier/outlets/${outletId}/fnb/orders/${orderId}/cancel`,
        body,
      )
      return unwrapApiResponse(res.data)
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: fnbOrderKeys.lists() })
      queryClient.invalidateQueries({ queryKey: fnbOrderKeys.detail(variables.orderId, outletId) })
    },
  })
}

/**
 * Mutation: Resolve Mock Payment Gateway Outcome
 * POST /api/v1/cashier/outlets/{outletId}/fnb/orders/{orderId}/mock-payments/{attemptId}/resolve
 */
export function useResolveMockPaymentMutation() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const outletId = user?.outletId || getLastOutletSelection()?.outletId

  return useMutation({
    mutationFn: async ({
      orderId,
      attemptId,
      outcome,
    }: {
      orderId: string
      attemptId: string
      outcome: 'SUCCEEDED' | 'FAILED'
    }): Promise<FnbPaymentResponse> => {
      if (!outletId) throw new Error('Outlet aktif belum dipilih')

      const body: FnbMockPaymentResolutionRequest = { outcome }
      const res = await apiClient.post<ApiResponse<FnbPaymentResponse>>(
        `/cashier/outlets/${outletId}/fnb/orders/${orderId}/mock-payments/${attemptId}/resolve`,
        body,
      )
      return unwrapApiResponse(res.data)
    },
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: fnbOrderKeys.lists() })
      queryClient.invalidateQueries({ queryKey: fnbOrderKeys.detail(vars.orderId, outletId) })
    },
  })
}

/**
 * Mutation: Apply Discount to Order (Merchant Owner Only)
 * POST /api/v1/merchant/outlets/{outletId}/fnb/orders/{orderId}/discount
 */
export function useGrantDiscountMutation() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const outletId = user?.outletId || getLastOutletSelection()?.outletId

  return useMutation({
    mutationFn: async ({
      orderId,
      request,
    }: {
      orderId: string
      request: FnbDiscountRequest
    }): Promise<FnbDiscountResponse> => {
      if (env.apiMode === 'mock') {
        return mockFnbOrderAdapter.grantDiscount(orderId, request)
      }

      if (!outletId) throw new Error('Outlet aktif belum dipilih')

      const res = await apiClient.post<ApiResponse<FnbDiscountResponse>>(
        `/cashier/outlets/${outletId}/fnb/orders/${orderId}/discount`,
        request,
      )
      return unwrapApiResponse(res.data)
    },
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: fnbOrderKeys.lists() })
      queryClient.invalidateQueries({ queryKey: fnbOrderKeys.detail(vars.orderId, outletId) })
    },
  })
}

export interface RefundFnbOrderVariables {
  orderId: string
  request: FnbRefundRequest
  idempotencyKey?: string
}

/**
 * Mutation: Refund F&B Order (Merchant Owner Only)
 * POST /api/v1/merchant/outlets/{outletId}/fnb/orders/{orderId}/refund
 * Headers: Idempotency-Key
 */
export function useRefundFnbOrderMutation() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const outletId = user?.outletId || getLastOutletSelection()?.outletId

  return useMutation({
    mutationFn: async ({
      orderId,
      request,
      idempotencyKey,
    }: RefundFnbOrderVariables): Promise<FnbRefundResponse> => {
      if (env.apiMode === 'mock') {
        return mockFnbOrderAdapter.refundOrder(orderId, request)
      }

      if (!outletId) {
        throw new Error('Outlet aktif belum dipilih')
      }

      const headers: Record<string, string> = {}
      if (idempotencyKey) {
        headers['Idempotency-Key'] = idempotencyKey
      }

      const res = await apiClient.post<ApiResponse<FnbRefundResponse>>(
        `/merchant/outlets/${outletId}/fnb/orders/${orderId}/refund`,
        request,
        { headers },
      )
      return unwrapApiResponse(res.data)
    },
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: fnbOrderKeys.lists() })
      queryClient.invalidateQueries({ queryKey: fnbOrderKeys.detail(vars.orderId, outletId) })
      queryClient.invalidateQueries({ queryKey: ['inventory'] })
      queryClient.invalidateQueries({ queryKey: ['sales-report'] })
    },
  })
}
