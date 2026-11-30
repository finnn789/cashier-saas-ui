import { useMutation } from '@tanstack/react-query'
import type { ApiResponse } from '@/types/common'
import { apiClient } from './client'
import { env } from '@/config/env'
import { useAuth } from '@/context/AuthContext'
import { unwrapApiResponse } from './response'
import { getLastOutletSelection } from './lastOutlet'

/** Upload satu gambar; mengembalikan URL absolut. Path /cashier dipakai untuk owner dan kasir. */
export function useUploadImage() {
  const { user } = useAuth()

  return useMutation({
    mutationFn: async (file: Blob): Promise<string> => {
      if (env.apiMode === 'mock') return URL.createObjectURL(file)

      const outletId = user?.outletId || getLastOutletSelection()?.outletId
      if (!outletId) throw new Error('Outlet aktif belum dipilih')

      const body = new FormData()
      body.append('file', file, 'upload')
      const response = await apiClient.post<ApiResponse<{ url: string }>>(
        `/cashier/outlets/${outletId}/media/images`,
        body,
      )
      return unwrapApiResponse(response.data).url
    },
  })
}
