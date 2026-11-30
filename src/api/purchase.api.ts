import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { PurchaseRequest, PurchaseResponse, PurchaseSummary } from '@/types/purchase'
import type { ApiResponse } from '@/types/common'
import { apiClient } from './client'
import { env } from '@/config/env'
import { useAuth } from '@/context/AuthContext'
import { unwrapApiResponse } from './response'
import { getLastOutletSelection } from './lastOutlet'
import { inventoryKeys } from './inventory.api'
import { mockPurchaseAdapter } from './mock/purchase.mock'

export const PURCHASE_PAGE_SIZE = 20

export const purchaseKeys = {
  all: ['purchases'] as const,
  list: (outletId?: string) => [...purchaseKeys.all, 'list', outletId || 'none'] as const,
  detail: (id: string, outletId?: string) => [...purchaseKeys.all, 'detail', outletId || 'none', id] as const,
}

const basePath = (outletId: string) => `/cashier/outlets/${outletId}/fnb/inventory/purchases`

export function usePurchasesQuery() {
  const { user } = useAuth()
  const outletId = user?.outletId || getLastOutletSelection()?.outletId

  return useInfiniteQuery<PurchaseSummary[], Error>({
    queryKey: purchaseKeys.list(outletId),
    initialPageParam: 0,
    queryFn: async ({ pageParam }) => {
      const page = pageParam as number
      if (env.apiMode === 'mock') {
        return mockPurchaseAdapter.list(page, PURCHASE_PAGE_SIZE)
      }

      if (!outletId) return []

      const res = await apiClient.get<ApiResponse<PurchaseSummary[]>>(
        `${basePath(outletId)}?page=${page}&size=${PURCHASE_PAGE_SIZE}`,
      )
      const data = unwrapApiResponse(res.data)
      return Array.isArray(data) ? data : []
    },
    getNextPageParam: (lastPage, pages) => (lastPage.length === PURCHASE_PAGE_SIZE ? pages.length : undefined),
  })
}

export function usePurchaseQuery(purchaseId: string | null) {
  const { user } = useAuth()
  const outletId = user?.outletId || getLastOutletSelection()?.outletId

  return useQuery<PurchaseResponse, Error>({
    queryKey: purchaseKeys.detail(purchaseId || '', outletId),
    queryFn: async () => {
      if (env.apiMode === 'mock') {
        return mockPurchaseAdapter.get(purchaseId!)
      }

      if (!outletId) throw new Error('Outlet belum dipilih')

      const res = await apiClient.get<ApiResponse<PurchaseResponse>>(`${basePath(outletId)}/${purchaseId}`)
      return unwrapApiResponse(res.data)
    },
    enabled: Boolean(purchaseId),
  })
}

// The caller generates the idempotency key once per form open and passes it on every retry.
export function useCreatePurchaseMutation() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const outletId = user?.outletId || getLastOutletSelection()?.outletId

  return useMutation({
    mutationFn: async (payload: PurchaseRequest): Promise<PurchaseResponse> => {
      if (env.apiMode === 'mock') {
        return mockPurchaseAdapter.create(payload)
      }

      if (!outletId) throw new Error('Outlet belum dipilih')

      const res = await apiClient.post<ApiResponse<PurchaseResponse>>(basePath(outletId), payload)
      return unwrapApiResponse(res.data)
    },
    onSuccess: () => {
      // Stock and average cost changed.
      queryClient.invalidateQueries({ queryKey: inventoryKeys.all })
      queryClient.invalidateQueries({ queryKey: purchaseKeys.all })
    },
  })
}
