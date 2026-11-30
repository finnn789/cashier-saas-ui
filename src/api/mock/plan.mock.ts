import type { MembershipPlanResponse, MerchantSubscriptionResponse, PlanCode } from '@/types/plan'

const day = 24 * 60 * 60 * 1000
const inDays = (n: number) => new Date(Date.now() + n * day).toISOString()

const subscriptions: Record<'FREETIER' | 'PRO' | 'PREMIUM' | 'TRIAL', MerchantSubscriptionResponse> = {
  FREETIER: {
    planCode: 'FREETIER',
    trial: { active: false, eligible: true },
    outlets: { allowed: 1, active: 1, extra: 0 },
  },
  PRO: {
    planCode: 'PRO',
    activeUntil: inDays(29),
    trial: { active: false, eligible: false },
    outlets: { allowed: 3, active: 2, extra: 2 },
    outletAddOnMonthlyPrice: 49000,
  },
  PREMIUM: {
    planCode: 'PREMIUM',
    activeUntil: inDays(45),
    trial: { active: false, eligible: false },
    outlets: { allowed: 2, active: 2, extra: 1 },
    ai: { monthlyLimit: 300, monthlyUsed: 212, dailyCap: 40, dailyUsed: 7, resetsAt: inDays(12) },
    outletAddOnMonthlyPrice: 49000,
  },
  TRIAL: {
    planCode: 'PREMIUM',
    trial: { active: true, startedAt: inDays(-4), endsAt: inDays(10), eligible: false },
    outlets: { allowed: 1, active: 1, extra: 0 },
    ai: { monthlyLimit: 300, monthlyUsed: 12, dailyCap: 40, dailyUsed: 3, resetsAt: inDays(12) },
    outletAddOnMonthlyPrice: 49000,
  },
}

export const mockPlanAdapter = {
  /** Dev only: pilih skenario lewat ?mockPlan=FREETIER|PRO|PREMIUM|TRIAL (default PRO). */
  getSubscription(): MerchantSubscriptionResponse {
    const key = new URLSearchParams(window.location.search).get('mockPlan') as PlanCode | 'TRIAL' | null
    return subscriptions[key ?? 'PRO'] ?? subscriptions.PRO
  },
  getPlans(): MembershipPlanResponse[] {
    return [
      { code: 'FREETIER', name: 'Free Tier', available: true, monthlyPrice: 0, yearlyPrice: 0 },
      {
        code: 'PRO',
        name: 'Pro',
        available: true,
        monthlyPrice: 59000,
        yearlyPrice: 590000,
        outletAddOnMonthlyPrice: 49000,
      },
      {
        code: 'PREMIUM',
        name: 'Premium',
        available: true,
        monthlyPrice: 119000,
        yearlyPrice: 1190000,
        outletAddOnMonthlyPrice: 49000,
      },
    ]
  },
}
