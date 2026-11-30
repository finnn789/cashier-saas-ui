import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query'
import type { CatalogCopyResult, MerchantOutlet, MerchantOutletList, OutletRequest } from '@/types/outlet'
import { categoryKeys, productKeys } from './product.api'
import { inventoryKeys } from './inventory.api'
import type { ApiResponse } from '@/types/common'
import { apiClient } from './client'
import { env } from '@/config/env'
import { unwrapApiResponse } from './response'
import { mockOutletAdapter } from './mock/outlet.mock'

// Endpoint /merchant/outlets bekerja di level tenant (hanya OWNER); outletId di path adalah outlet target, bukan outlet aktif.
export const merchantOutletKeys = {
  all: ['merchant-outlets'] as const,
}

function invalidateOutlets(queryClient: QueryClient) {
  queryClient.invalidateQueries({ queryKey: merchantOutletKeys.all })
  // Pemilih outlet (header) ikut disegarkan.
  queryClient.invalidateQueries({ queryKey: ['auth', 'outlets'] })
}

/** GET /api/v1/merchant/outlets */
export function useMerchantOutletsQuery() {
  return useQuery<MerchantOutletList>({
    queryKey: merchantOutletKeys.all,
    queryFn: async () => {
      if (env.apiMode === 'mock') {
        return mockOutletAdapter.list()
      }
      const res = await apiClient.get<ApiResponse<MerchantOutletList>>('/merchant/outlets')
      return unwrapApiResponse(res.data)
    },
  })
}

/** POST /api/v1/merchant/outlets */
export function useCreateOutletMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (request: OutletRequest): Promise<MerchantOutlet> => {
      if (env.apiMode === 'mock') {
        return mockOutletAdapter.create(request)
      }
      const res = await apiClient.post<ApiResponse<MerchantOutlet>>('/merchant/outlets', request)
      return unwrapApiResponse(res.data)
    },
    onSuccess: () => invalidateOutlets(queryClient),
  })
}

export interface UpdateOutletVariables {
  outletId: string
  request: OutletRequest
}

/** PUT /api/v1/merchant/outlets/{outletId} */
export function useUpdateOutletMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ outletId, request }: UpdateOutletVariables): Promise<MerchantOutlet> => {
      if (env.apiMode === 'mock') {
        return mockOutletAdapter.update(outletId, request)
      }
      const res = await apiClient.put<ApiResponse<MerchantOutlet>>(`/merchant/outlets/${outletId}`, request)
      return unwrapApiResponse(res.data)
    },
    onSuccess: () => invalidateOutlets(queryClient),
  })
}

/** POST /api/v1/merchant/outlets/{outletId}/deactivate */
export function useDeactivateOutletMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (outletId: string): Promise<void> => {
      if (env.apiMode === 'mock') {
        return mockOutletAdapter.deactivate(outletId)
      }
      await apiClient.post(`/merchant/outlets/${outletId}/deactivate`)
    },
    onSuccess: () => invalidateOutlets(queryClient),
  })
}

export interface CopyCatalogVariables {
  targetOutletId: string
  sourceOutletId: string
}

/** POST /api/v1/merchant/outlets/{targetOutletId}/catalog/copy */
export function useCopyCatalogMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ targetOutletId, sourceOutletId }: CopyCatalogVariables): Promise<CatalogCopyResult> => {
      if (env.apiMode === 'mock') {
        return mockOutletAdapter.copyCatalog(targetOutletId, sourceOutletId)
      }
      const res = await apiClient.post<ApiResponse<CatalogCopyResult>>(
        `/merchant/outlets/${targetOutletId}/catalog/copy`,
        { sourceOutletId },
      )
      return unwrapApiResponse(res.data)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: categoryKeys.all })
      queryClient.invalidateQueries({ queryKey: productKeys.all })
      queryClient.invalidateQueries({ queryKey: inventoryKeys.all })
    },
  })
}

/** POST /api/v1/merchant/outlets/{outletId}/reactivate */
export function useReactivateOutletMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (outletId: string): Promise<void> => {
      if (env.apiMode === 'mock') {
        return mockOutletAdapter.reactivate(outletId)
      }
      await apiClient.post(`/merchant/outlets/${outletId}/reactivate`)
    },
    onSuccess: () => invalidateOutlets(queryClient),
  })
}
