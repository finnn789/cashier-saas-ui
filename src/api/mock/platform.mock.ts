import type { AuthResponse } from '@/types/auth'
import type {
  GrantPlanRequest,
  PlatformAuditItem,
  PlatformAuditParams,
  PlatformInvoiceRow,
  PlatformInvoicesParams,
  PlatformOverview,
  PlatformPage,
  PlatformPlan,
  PlatformSubscriptionRow,
  PlatformTenantDetail,
  PlatformTenantItem,
  PlatformTenantsParams,
} from '../platform.api'

const DAY = 24 * 60 * 60 * 1000
const AI_LIMIT: Record<PlatformPlan, number> = { FREETIER: 0, TRIAL: 0, PRO: 100, PREMIUM: 500 }
const RANK = { PRO: 1, PREMIUM: 2 } as const
const iso = (ms: number) => new Date(ms).toISOString()

interface MockTenant extends Omit<PlatformTenantItem, 'effectivePlan' | 'activeUntil' | 'trialActive' | 'outletsAllowed'> {
  trialUntil?: string
  bonus: number
  used: number
}

const tenants: MockTenant[] = [
  { id: 'tnt_kopi', name: 'Kopi Nusantara', ownerName: 'Budi Santoso', ownerEmail: 'budi.santoso@kedaimbo.id', phoneNumber: '081200000001', status: 'ACTIVE', outletsActive: 2, createdAt: iso(Date.now() - 90 * DAY), bonus: 0, used: 12 },
  { id: 'tnt_warung', name: 'Warung Bu Siti', ownerName: 'Siti Aminah', ownerEmail: 'siti@example.com', phoneNumber: '081200000002', status: 'ACTIVE', outletsActive: 1, createdAt: iso(Date.now() - 40 * DAY), trialUntil: iso(Date.now() + 5 * DAY), bonus: 0, used: 0 },
  { id: 'tnt_bakso', name: 'Bakso Pak Joko', ownerName: 'Joko Widodo', ownerEmail: 'joko@example.com', status: 'SUSPENDED', outletsActive: 1, createdAt: iso(Date.now() - 200 * DAY), bonus: 0, used: 0 },
  { id: 'tnt_baru', name: 'Es Teh Baru', ownerName: 'Dewi Lestari', ownerEmail: 'dewi@example.com', status: 'PENDING_PROFILE', outletsActive: 0, createdAt: iso(Date.now() - 2 * DAY), bonus: 0, used: 0 },
]

const subscriptions: Record<string, PlatformSubscriptionRow[]> = {
  tnt_kopi: [{ id: 'sub_kopi_1', planCode: 'PREMIUM', status: 'ACTIVE', startsAt: iso(Date.now() - 10 * DAY), endsAt: iso(Date.now() + 20 * DAY), extraOutlets: 1 }],
  tnt_warung: [],
  tnt_bakso: [{ id: 'sub_bakso_1', planCode: 'PRO', status: 'ACTIVE', startsAt: iso(Date.now() - 20 * DAY), endsAt: iso(Date.now() + 5 * DAY), extraOutlets: 0 }],
  tnt_baru: [],
}

const invoices: PlatformInvoiceRow[] = [
  {
    id: 'inv_1', invoiceNumber: 'INV-20260101-AAAA0001', kind: 'SUBSCRIPTION', status: 'ISSUED', planCode: 'PRO', billingCycle: 'MONTHLY',
    periodMonths: 1, extraOutlets: 0, aiQuestions: 0, amountDue: 59000, currencyCode: 'IDR', issuedAt: iso(Date.now() - DAY),
    dueAt: iso(Date.now() + DAY), providerCode: 'MANUAL_TRANSFER', mockPaymentEnabled: false, tenantId: 'tnt_warung', tenantName: 'Warung Bu Siti',
  },
]

const audit: PlatformAuditItem[] = []

const fail = (message: string): never => {
  throw new Error(message)
}

function findTenant(tenantId: string) {
  return tenants.find((item) => item.id === tenantId) ?? fail('Tenant tidak ditemukan.')
}

function activePaid(tenantId: string) {
  const now = Date.now()
  return (subscriptions[tenantId] ?? []).filter((sub) => sub.status === 'ACTIVE' && sub.endsAt && new Date(sub.endsAt).getTime() > now)
}

function toItem(tenant: MockTenant): PlatformTenantItem {
  const paid = activePaid(tenant.id).sort((a, b) => RANK[b.planCode as 'PRO'] - RANK[a.planCode as 'PRO'])
  const trialActive = !!tenant.trialUntil && new Date(tenant.trialUntil).getTime() > Date.now()
  const effectivePlan: PlatformPlan = paid.length ? (paid[0].planCode as PlatformPlan) : trialActive ? 'TRIAL' : 'FREETIER'
  return {
    id: tenant.id,
    name: tenant.name,
    ownerName: tenant.ownerName,
    ownerEmail: tenant.ownerEmail,
    phoneNumber: tenant.phoneNumber,
    status: tenant.status,
    outletsActive: tenant.outletsActive,
    createdAt: tenant.createdAt,
    effectivePlan,
    activeUntil: paid[0]?.endsAt ?? (trialActive ? tenant.trialUntil : null),
    trialActive,
    outletsAllowed: 1 + (paid[0]?.extraOutlets ?? 0) + (effectivePlan === 'PREMIUM' ? 2 : effectivePlan === 'PRO' ? 1 : 0),
  }
}

function detail(tenantId: string): PlatformTenantDetail {
  const tenant = findTenant(tenantId)
  const item = toItem(tenant)
  return {
    ...item,
    subscriptions: [...(subscriptions[tenantId] ?? [])].reverse(),
    invoices: invoices.filter((inv) => inv.tenantId === tenantId).slice(0, 20),
    ai: { monthlyLimit: AI_LIMIT[item.effectivePlan] + tenant.bonus, monthlyUsed: tenant.used, dailyUsed: 0 },
  }
}

function record(tenantId: string, action: string, entityType: string, entityId: string, reason: string) {
  const tenant = findTenant(tenantId)
  audit.unshift({
    id: crypto.randomUUID(), tenantId, tenantName: tenant.name, actorName: 'Superadmin Demo', action, entityType, entityId, reason,
    details: null, createdAt: new Date().toISOString(),
  })
}

function paginate<T>(rows: T[], page: number, size: number): PlatformPage<T> {
  return { items: rows.slice(page * size, page * size + size), page, size, total: rows.length }
}

const matches = (q: string, ...fields: (string | undefined)[]) =>
  !q || fields.some((field) => field?.toLowerCase().includes(q.trim().toLowerCase()))

function findInvoice(invoiceId: string) {
  return invoices.find((item) => item.id === invoiceId) ?? fail('Tagihan tidak ditemukan.')
}

export const mockPlatformAdapter = {
  /** Sesi PLATFORM palsu untuk mode demo. */
  session(): AuthResponse {
    return {
      accessToken: 'mock_platform_token_' + Date.now(),
      tokenType: 'Bearer',
      expiresAt: iso(Date.now() + DAY),
      role: 'SUPERADMIN',
      tenantId: null,
      outletId: null,
      nextStep: 'PLATFORM',
    }
  },

  overview(): PlatformOverview {
    const items = tenants.map(toItem)
    const count = (plan: PlatformPlan) => items.filter((item) => item.effectivePlan === plan).length
    const paid = invoices.filter((inv) => inv.status === 'PAID')
    return {
      tenantsTotal: items.length,
      tenantsByPlan: { FREETIER: count('FREETIER'), PRO: count('PRO'), PREMIUM: count('PREMIUM'), TRIAL: count('TRIAL') },
      suspendedTenants: items.filter((item) => item.status === 'SUSPENDED').length,
      issuedInvoices: invoices.filter((inv) => inv.status === 'ISSUED').length,
      paidThisMonthCount: paid.length,
      paidThisMonthAmount: paid.reduce((sum, inv) => sum + Number(inv.amountDue), 0),
      expiringIn7Days: items.filter((item) => item.activeUntil && new Date(item.activeUntil).getTime() < Date.now() + 7 * DAY).length,
    }
  },

  tenants({ q, plan, status, page, size }: PlatformTenantsParams): PlatformPage<PlatformTenantItem> {
    const rows = tenants
      .map(toItem)
      .filter((item) => matches(q, item.name, item.ownerEmail) && (!plan || item.effectivePlan === plan) && (!status || item.status === status))
    return paginate(rows, page, size)
  },

  tenant: detail,

  grantPlan(tenantId: string, request: GrantPlanRequest): PlatformTenantDetail {
    findTenant(tenantId)
    const list = (subscriptions[tenantId] ??= [])
    const latestEnd = Math.max(Date.now(), ...activePaid(tenantId).map((sub) => new Date(sub.endsAt as string).getTime()))
    const startsAt = new Date(latestEnd)
    const endsAt = new Date(startsAt)
    endsAt.setMonth(endsAt.getMonth() + request.months)
    const row: PlatformSubscriptionRow = {
      id: crypto.randomUUID(), planCode: request.planCode, status: 'ACTIVE', startsAt: startsAt.toISOString(), endsAt: endsAt.toISOString(), extraOutlets: request.extraOutlets,
    }
    list.push(row)
    record(tenantId, 'PLATFORM_PLAN_GRANTED', 'SUBSCRIPTION', row.id, request.reason)
    return detail(tenantId)
  },

  endPlan(tenantId: string, subscriptionId: string, reason: string): PlatformTenantDetail {
    findTenant(tenantId)
    const row = (subscriptions[tenantId] ?? []).find((sub) => sub.id === subscriptionId) ?? fail('Langganan tidak ditemukan.')
    if (row.planCode === 'FREETIER') fail('Paket Free tidak dapat diakhiri.')
    row.endsAt = new Date().toISOString()
    record(tenantId, 'PLATFORM_PLAN_ENDED', 'SUBSCRIPTION', row.id, reason)
    return detail(tenantId)
  },

  aiTopup(tenantId: string, questions: number, reason: string): PlatformTenantDetail {
    findTenant(tenantId).bonus += questions
    record(tenantId, 'PLATFORM_AI_TOPUP_GRANTED', 'TENANT', tenantId, reason)
    return detail(tenantId)
  },

  setSuspended(tenantId: string, suspended: boolean, reason: string): PlatformTenantDetail {
    const tenant = findTenant(tenantId)
    if (suspended && tenant.status !== 'ACTIVE') fail('Hanya tenant aktif yang dapat ditangguhkan.')
    if (!suspended && tenant.status !== 'SUSPENDED') fail('Tenant tidak sedang ditangguhkan.')
    tenant.status = suspended ? 'SUSPENDED' : 'ACTIVE'
    record(tenantId, suspended ? 'PLATFORM_TENANT_SUSPENDED' : 'PLATFORM_TENANT_REACTIVATED', 'TENANT', tenantId, reason)
    return detail(tenantId)
  },

  invoices({ q, status, page, size }: PlatformInvoicesParams): PlatformPage<PlatformInvoiceRow> {
    const rows = invoices.filter((inv) => matches(q, inv.invoiceNumber, inv.tenantName) && (!status || inv.status === status))
    return paginate(rows, page, size)
  },

  markPaid(invoiceId: string, transferReference: string, reason: string): PlatformInvoiceRow {
    const invoice = findInvoice(invoiceId)
    if (invoice.status !== 'ISSUED') fail('Tagihan tidak dapat ditandai lunas.')
    invoice.status = 'PAID'
    invoice.paidAt = new Date().toISOString()
    invoice.providerPaymentRef = transferReference
    record(invoice.tenantId as string, 'PLATFORM_INVOICE_PAID', 'PLATFORM_INVOICE', invoice.id, reason)
    return { ...invoice }
  },

  cancelInvoice(invoiceId: string, reason: string): PlatformInvoiceRow {
    const invoice = findInvoice(invoiceId)
    if (invoice.status !== 'ISSUED') fail('Tagihan tidak dapat dibatalkan.')
    invoice.status = 'CANCELLED'
    invoice.cancelledAt = new Date().toISOString()
    record(invoice.tenantId as string, 'PLATFORM_INVOICE_CANCELLED', 'PLATFORM_INVOICE', invoice.id, reason)
    return { ...invoice }
  },

  audit({ tenantId, page, size }: PlatformAuditParams): PlatformPage<PlatformAuditItem> {
    return paginate(audit.filter((row) => !tenantId || row.tenantId === tenantId), page, size)
  },
}
