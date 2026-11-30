import type { BadgeProps } from '@/components/common/Badge'
import type { InvoiceStatus } from '@/api/billing.api'
import type { PlatformPlan, PlatformTenantStatus } from '@/api/platform.api'

export const PAGE_SIZE = 20
export const AUDIT_PAGE_SIZE = 50
export const REASON_MIN = 3
export const REASON_MAX = 500

export const PLATFORM_PLANS: PlatformPlan[] = ['FREETIER', 'PRO', 'PREMIUM', 'TRIAL']
export const TENANT_STATUSES: PlatformTenantStatus[] = ['ACTIVE', 'PENDING_PROFILE', 'SUSPENDED']
export const INVOICE_STATUSES: InvoiceStatus[] = ['ISSUED', 'PAID', 'CANCELLED', 'EXPIRED']

type Variant = NonNullable<BadgeProps['variant']>

export const TENANT_STATUS_VARIANT: Record<PlatformTenantStatus, Variant> = {
  ACTIVE: 'success',
  PENDING_PROFILE: 'warning',
  SUSPENDED: 'danger',
}

export const INVOICE_STATUS_VARIANT: Record<InvoiceStatus, Variant> = {
  ISSUED: 'warning',
  PAID: 'success',
  CANCELLED: 'default',
  EXPIRED: 'danger',
}

/** Label dari kamus; nilai tak dikenal server ditampilkan apa adanya. */
export function labelOf(map: Record<string, string>, key: string): string {
  return map[key] ?? key
}

export function totalPages(total: number, size: number): number {
  return Math.max(1, Math.ceil(total / size))
}

export function reasonValid(reason: string): boolean {
  const length = reason.trim().length
  return length >= REASON_MIN && length <= REASON_MAX
}
