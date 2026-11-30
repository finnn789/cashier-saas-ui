import { useQuery } from '@tanstack/react-query'
import { apiClient } from './client'
import { unwrapApiResponse } from './response'
import type { ApiResponse } from '@/types/common'
import type { MembershipPlanResponse, MerchantSubscriptionResponse } from '@/types/plan'
import { env } from '@/config/env'
import { useAuth } from '@/context/AuthContext'
import { getLastOutletSelection } from './lastOutlet'
import { mockPlanAdapter } from './mock/plan.mock'
import { mockBillingAdapter } from './mock/billing.mock'

export type { MembershipPlanResponse }

/** Tambahan TASK-105 pada GET /merchant/subscription (tipe dasar di types/plan.ts, di luar path TASK-105). */
export type SubscriptionSummary = MerchantSubscriptionResponse & {
  pendingInvoiceId?: string | null
  mockPaymentEnabled?: boolean
}

export async function getPublicPlans(): Promise<MembershipPlanResponse[]> {
  if (env.apiMode === 'mock') {
    return mockPlanAdapter.getPlans()
  }
  const response = await apiClient.get<ApiResponse<MembershipPlanResponse[]>>('/public/plans')
  return unwrapApiResponse(response.data)
}

/** GET /api/v1/merchant/subscription (OWNER, tingkat tenant; tenant dari JWT). */
export function useSubscriptionQuery() {
  const { user } = useAuth()
  const outletId = user?.outletId || getLastOutletSelection()?.outletId

  return useQuery<SubscriptionSummary>({
    queryKey: ['merchant-subscription', outletId || 'none'],
    queryFn: async () => {
      if (env.apiMode === 'mock') return { ...mockPlanAdapter.getSubscription(), ...mockBillingAdapter.summaryExtras() }
      const response = await apiClient.get<ApiResponse<SubscriptionSummary>>('/merchant/subscription')
      return unwrapApiResponse(response.data)
    },
    enabled: env.apiMode === 'mock' || !!outletId,
    retry: false,
  })
}

export function usePlansQuery() {
  return useQuery({
    queryKey: ['public-plans'],
    queryFn: getPublicPlans,
    staleTime: 1000 * 60 * 10,
    refetchOnWindowFocus: false,
    retry: false,
  })
}
