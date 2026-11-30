import type { AuthResponse } from '@/types/auth'

export type OnboardingIntent = 'OWNER' | 'CASHIER_ONLY'

export interface OnboardingStatusResponse {
  accountStatus?: string
  intent?: OnboardingIntent | null
  pendingTenantId?: string | null
  nextStep?: 'CHOOSE_INTENT' | 'START_FREETIER' | 'COMPLETE_BUSINESS_PROFILE' | 'CLAIM_INVITATION' | 'SELECT_MERCHANT_OUTLET' | string
}

export interface BusinessProfilePayload {
  businessName: string
  outletName: string
  address: string
  phoneNumber?: string
  timeZone: string
}

export interface ClaimInvitationResponse {
  tenantId: string
  outletId: string
  role: string
}

export const mockOnboardingAdapter = {
  claimInvitation(_code: string): ClaimInvitationResponse {
    return { tenantId: 'mock-tenant-id', outletId: 'outlet_demo', role: 'CASHIER' }
  },

  getStatus(): OnboardingStatusResponse {
    return {
      accountStatus: 'PENDING_PROFILE',
      intent: 'OWNER',
      nextStep: 'CHOOSE_INTENT',
    }
  },

  chooseIntent(intent: OnboardingIntent): OnboardingStatusResponse {
    return {
      accountStatus: 'PENDING_PROFILE',
      intent,
      nextStep: 'START_FREETIER',
    }
  },

  startFreeTier(_businessTypeCode = 'FNB'): { tenantId: string } {
    return { tenantId: 'mock-tenant-id' }
  },

  completeBusinessProfile(tenantId: string, _payload: BusinessProfilePayload): AuthResponse {
    return {
      accessToken: 'mock-merchant-token',
      tokenType: 'Bearer',
      expiresAt: new Date(Date.now() + 86400000).toISOString(),
      tenantId,
      role: 'OWNERMERCHANT',
    }
  },
}
