export type PlanCode = 'FREETIER' | 'PRO' | 'PREMIUM'

/** GET /api/v1/merchant/subscription (OWNER, tingkat tenant). Instant = ISO string. */
export interface MerchantSubscriptionResponse {
  planCode: PlanCode
  activeUntil?: string
  trial: { active: boolean; startedAt?: string; endsAt?: string; eligible: boolean }
  outlets: { allowed: number; active: number; extra: number }
  /** Hanya ada saat paket efektif PREMIUM. */
  ai?: { monthlyLimit: number; monthlyUsed: number; dailyCap: number; dailyUsed: number; resetsAt: string }
  outletAddOnMonthlyPrice?: number | string
}

/** Item dari GET /api/v1/public/plans. BigDecimal backend bisa berupa number atau string. */
export interface MembershipPlanResponse {
  code: PlanCode
  name: string
  available: boolean
  monthlyPrice: number | string
  yearlyPrice: number | string
  outletAddOnMonthlyPrice?: number | string
}
