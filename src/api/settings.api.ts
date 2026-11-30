import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { BusinessSettings, BusinessSettingsRequest } from '@/types/settings'
import type { ApiResponse } from '@/types/common'
import { useAuth } from '@/context/AuthContext'
import { apiClient } from './client'
import { env } from '@/config/env'
import { getLastOutletSelection } from './lastOutlet'
import { unwrapApiResponse } from './response'
import { mockSettingsAdapter } from './mock/settings.mock'

const settingsKey = (outletId?: string) => ['merchant-business-settings', outletId || 'none'] as const

/** GET /api/v1/merchant/outlets/{outletId}/business-settings */
export function useBusinessSettingsQuery() {
  const { user } = useAuth()
  const outletId = user?.outletId || getLastOutletSelection()?.outletId

  return useQuery<BusinessSettings>({
    queryKey: settingsKey(outletId),
    enabled: Boolean(outletId),
    queryFn: async () => {
      if (env.apiMode === 'mock') return mockSettingsAdapter.get()
      const res = await apiClient.get<ApiResponse<BusinessSettings>>(`/merchant/outlets/${outletId}/business-settings`)
      return unwrapApiResponse(res.data)
    },
  })
}

/** PUT /api/v1/merchant/outlets/{outletId}/business-settings (ganti penuh) */
export function useUpdateBusinessSettingsMutation() {
  const { user } = useAuth()
  const outletId = user?.outletId || getLastOutletSelection()?.outletId
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (request: BusinessSettingsRequest): Promise<BusinessSettings> => {
      if (env.apiMode === 'mock') return mockSettingsAdapter.update(request)
      if (!outletId) throw new Error('Outlet belum dipilih')
      const res = await apiClient.put<ApiResponse<BusinessSettings>>(
        `/merchant/outlets/${outletId}/business-settings`,
        request,
      )
      return unwrapApiResponse(res.data)
    },
    onSuccess: (saved) => queryClient.setQueryData(settingsKey(outletId), saved),
  })
}
