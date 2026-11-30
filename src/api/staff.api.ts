import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { CashierInvitation, StaffMember, StaffPasswordReset } from '@/types/staff'
import type { ApiResponse } from '@/types/common'
import { useAuth } from '@/context/AuthContext'
import { apiClient } from './client'
import { env } from '@/config/env'
import { getLastOutletSelection } from './lastOutlet'
import { unwrapApiResponse } from './response'
import { mockStaffAdapter } from './mock/staff.mock'

// Semua endpoint staff hanya OWNER dan butuh paket PRO (402 untuk Free).
export const staffKeys = {
  all: ['merchant-staff'] as const,
  list: (outletId?: string) => [...staffKeys.all, outletId || 'none'] as const,
}

function useStaffOutletId() {
  const { user } = useAuth()
  return user?.outletId || getLastOutletSelection()?.outletId
}

function requireOutlet(outletId?: string): string {
  if (!outletId) throw new Error('Outlet belum dipilih')
  return outletId
}

/** GET /api/v1/merchant/outlets/{outletId}/staff */
export function useStaffQuery() {
  const outletId = useStaffOutletId()

  return useQuery<StaffMember[]>({
    queryKey: staffKeys.list(outletId),
    enabled: Boolean(outletId),
    retry: false,
    queryFn: async () => {
      if (env.apiMode === 'mock') return mockStaffAdapter.list()
      const res = await apiClient.get<ApiResponse<StaffMember[]>>(`/merchant/outlets/${outletId}/staff`)
      return unwrapApiResponse(res.data)
    },
  })
}

/** POST .../staff/{userId}/deactivate atau /reactivate */
export function useSetStaffActiveMutation() {
  const outletId = useStaffOutletId()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ userId, active }: { userId: string; active: boolean }): Promise<StaffMember> => {
      if (env.apiMode === 'mock') {
        return active ? mockStaffAdapter.reactivate(userId) : mockStaffAdapter.deactivate(userId)
      }
      const res = await apiClient.post<ApiResponse<StaffMember>>(
        `/merchant/outlets/${requireOutlet(outletId)}/staff/${userId}/${active ? 'reactivate' : 'deactivate'}`,
      )
      return unwrapApiResponse(res.data)
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: staffKeys.all }),
  })
}

/** POST .../staff/{userId}/password-reset; kata sandi sementara hanya tampil sekali. */
export function useResetStaffPasswordMutation() {
  const outletId = useStaffOutletId()

  return useMutation({
    mutationFn: async (userId: string): Promise<StaffPasswordReset> => {
      if (env.apiMode === 'mock') return mockStaffAdapter.resetPassword(userId)
      const res = await apiClient.post<ApiResponse<StaffPasswordReset>>(
        `/merchant/outlets/${requireOutlet(outletId)}/staff/${userId}/password-reset`,
      )
      return unwrapApiResponse(res.data)
    },
  })
}

/** POST .../cashier-invitations; tidak ada email terkirim, pemilik menyalin kodenya. */
export function useCreateInvitationMutation() {
  const outletId = useStaffOutletId()

  return useMutation({
    mutationFn: async (email: string): Promise<CashierInvitation> => {
      if (env.apiMode === 'mock') return mockStaffAdapter.invite(email)
      const res = await apiClient.post<ApiResponse<CashierInvitation>>(
        `/merchant/outlets/${requireOutlet(outletId)}/cashier-invitations`,
        { email },
      )
      return unwrapApiResponse(res.data)
    },
  })
}
