import { useQuery } from '@tanstack/react-query'
import { apiClient } from './client'
import { unwrapApiResponse } from './response'
import type { ApiResponse } from '@/types/common'
import type { AuthResponse } from '@/types/auth'
import { env } from '@/config/env'
import {
  mockOnboardingAdapter,
  type OnboardingIntent,
  type OnboardingStatusResponse,
  type BusinessProfilePayload,
  type ClaimInvitationResponse,
} from './mock/onboarding.mock'

export type { OnboardingIntent, OnboardingStatusResponse, BusinessProfilePayload, ClaimInvitationResponse }

export async function getOnboardingStatus(): Promise<OnboardingStatusResponse> {
  if (env.apiMode === 'mock') {
    return mockOnboardingAdapter.getStatus()
  }
  const response = await apiClient.get<ApiResponse<OnboardingStatusResponse>>('/onboarding/status')
  return unwrapApiResponse(response.data)
}

export async function chooseOnboardingIntent(intent: OnboardingIntent): Promise<OnboardingStatusResponse> {
  if (env.apiMode === 'mock') {
    return mockOnboardingAdapter.chooseIntent(intent)
  }
  const response = await apiClient.put<ApiResponse<OnboardingStatusResponse>>('/onboarding/intent', { intent })
  return unwrapApiResponse(response.data)
}

export const ONBOARDING_STATUS_KEY = ['onboarding-status'] as const

/** POST /api/v1/onboarding/cashier-invitations/claim (token akun, tanpa tenant). */
export async function claimCashierInvitation(code: string): Promise<ClaimInvitationResponse> {
  if (env.apiMode === 'mock') {
    return mockOnboardingAdapter.claimInvitation(code)
  }
  const response = await apiClient.post<ApiResponse<ClaimInvitationResponse>>(
    '/onboarding/cashier-invitations/claim',
    { code },
  )
  return unwrapApiResponse(response.data)
}

/** Caller menyimpan idempotencyKey per percobaan agar retry memakai kunci yang sama. */
export async function startFreeTier(
  businessTypeCode = 'FNB',
  idempotencyKey: string = crypto.randomUUID(),
): Promise<{ tenantId: string }> {
  if (env.apiMode === 'mock') {
    return mockOnboardingAdapter.startFreeTier(businessTypeCode)
  }
  const response = await apiClient.post<ApiResponse<{ tenantId: string }>>(
    '/onboarding/freetier',
    { businessTypeCode },
    {
      headers: {
        'Idempotency-Key': idempotencyKey,
      },
    }
  )
  return unwrapApiResponse(response.data)
}

export async function completeBusinessProfile(
  tenantId: string,
  payload: BusinessProfilePayload
): Promise<AuthResponse> {
  if (env.apiMode === 'mock') {
    return mockOnboardingAdapter.completeBusinessProfile(tenantId, payload)
  }
  const response = await apiClient.post<ApiResponse<AuthResponse>>(
    `/onboarding/${tenantId}/business-profile`,
    payload
  )
  return unwrapApiResponse(response.data)
}

/**
 * Single-request Query for onboarding status.
 * Configured with staleTime: Infinity, no refetch on window focus / mount / reconnect,
 * ensuring exactly 1 request is made.
 */
export function useOnboardingStatusQuery(enabled = true) {
  return useQuery({
    queryKey: ONBOARDING_STATUS_KEY,
    queryFn: getOnboardingStatus,
    staleTime: Infinity,
    gcTime: 1000 * 60 * 10,
    refetchOnWindowFocus: false,
    refetchOnMount: false,
    refetchOnReconnect: false,
    retry: false,
    enabled,
  })
}
