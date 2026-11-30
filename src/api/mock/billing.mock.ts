import type {
  BillingChangeType,
  BillingRequest,
  MockPaymentOutcome,
  PlatformInvoiceResponse,
  SubscriptionQuoteResponse,
} from '../billing.api'
import { mockPlanAdapter } from './plan.mock'

const PRICES = {
  PRO: { MONTHLY: 59000, YEARLY: 590000 },
  PREMIUM: { MONTHLY: 119000, YEARLY: 1190000 },
} as const
const ADDON_MONTHLY = 49000
const AI_TOPUP_PRICE = 29000
const RANK = { FREETIER: 0, PRO: 1, PREMIUM: 2 } as const

const invoices: PlatformInvoiceResponse[] = []
const byKey = new Map<string, { fingerprint: string; invoice: PlatformInvoiceResponse }>()

function currentPaidPlan() {
  const sub = mockPlanAdapter.getSubscription()
  const paid = !(sub.trial.active && !sub.activeUntil) && sub.planCode !== 'FREETIER'
  return { plan: paid ? sub.planCode : 'FREETIER', until: paid ? sub.activeUntil : undefined }
}

function addMonths(from: Date, months: number) {
  const d = new Date(from)
  d.setMonth(d.getMonth() + months)
  return d
}

/** Kedaluwarsa malas, seperti server: ISSUED yang lewat due_at menjadi EXPIRED saat dibaca. */
function applyExpiry(invoice: PlatformInvoiceResponse) {
  if (invoice.status === 'ISSUED' && new Date(invoice.dueAt).getTime() <= Date.now()) invoice.status = 'EXPIRED'
  return invoice
}

function find(invoiceId: string) {
  const invoice = invoices.find((item) => item.id === invoiceId)
  if (!invoice) throw new Error('Tagihan tidak ditemukan.')
  return applyExpiry(invoice)
}

function quote(request: BillingRequest): SubscriptionQuoteResponse {
  const current = currentPaidPlan()
  if (request.kind === 'AI_TOPUP') {
    if (current.plan !== 'PREMIUM') throw new Error('Top-up tersedia untuk paket Premium berbayar.')
    return {
      kind: 'AI_TOPUP',
      planCode: null,
      billingCycle: null,
      periodMonths: 0,
      extraOutlets: 0,
      changeType: 'AI_TOPUP',
      lines: [{ label: 'Top-up 200 pertanyaan AI', amount: AI_TOPUP_PRICE }],
      totalAmount: AI_TOPUP_PRICE,
      currencyCode: 'IDR',
      estimatedStartsAt: null,
      estimatedEndsAt: null,
      aiQuestions: 200,
    }
  }
  if (!request.planCode || !request.billingCycle) throw new Error('Paket dan siklus tagihan wajib diisi.')
  const extra = request.extraOutlets ?? 0
  if (extra < 0 || extra > 20) throw new Error('Outlet tambahan harus 0 sampai 20.')
  const months = request.billingCycle === 'YEARLY' ? 12 : 1
  const planPrice = PRICES[request.planCode][request.billingCycle]
  const lines: SubscriptionQuoteResponse['lines'] = [
    { label: `Paket ${request.planCode} (${request.billingCycle === 'YEARLY' ? 'tahunan' : 'bulanan'})`, amount: planPrice },
  ]
  if (extra > 0) lines.push({ label: `Outlet tambahan x${extra}`, amount: extra * ADDON_MONTHLY * months })

  let changeType: BillingChangeType = 'NEW'
  if (current.plan !== 'FREETIER') {
    const diff = RANK[request.planCode] - RANK[current.plan as keyof typeof RANK]
    changeType = diff === 0 ? 'RENEW' : diff > 0 ? 'UPGRADE' : 'DOWNGRADE'
  }
  const queued = changeType === 'RENEW' || changeType === 'DOWNGRADE'
  const startsAt = queued && current.until ? new Date(current.until) : new Date()
  return {
    kind: 'SUBSCRIPTION',
    planCode: request.planCode,
    billingCycle: request.billingCycle,
    periodMonths: months,
    extraOutlets: extra,
    changeType,
    lines,
    totalAmount: lines.reduce((sum, line) => sum + Number(line.amount), 0),
    currencyCode: 'IDR',
    estimatedStartsAt: startsAt.toISOString(),
    estimatedEndsAt: addMonths(startsAt, months).toISOString(),
    aiQuestions: 0,
  }
}

export const mockBillingAdapter = {
  quote,
  list(): PlatformInvoiceResponse[] {
    return invoices.slice(0, 50).map((item) => ({ ...applyExpiry(item) }))
  },
  get: (invoiceId: string): PlatformInvoiceResponse => ({ ...find(invoiceId) }),
  checkout(request: BillingRequest, idempotencyKey: string): PlatformInvoiceResponse {
    const fingerprint = JSON.stringify(request)
    const replay = byKey.get(idempotencyKey)
    if (replay) {
      if (replay.fingerprint !== fingerprint) throw new Error('Idempotency-Key sudah dipakai untuk permintaan lain.')
      return { ...replay.invoice }
    }
    if (invoices.some((item) => applyExpiry(item).status === 'ISSUED')) {
      throw new Error('Masih ada tagihan yang belum dibayar.')
    }
    const q = quote(request)
    const now = new Date()
    const invoice: PlatformInvoiceResponse = {
      id: crypto.randomUUID(),
      invoiceNumber: `INV-${now.toISOString().slice(0, 10).replace(/-/g, '')}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
      kind: q.kind,
      status: 'ISSUED',
      planCode: q.planCode,
      billingCycle: q.billingCycle,
      periodMonths: q.periodMonths,
      extraOutlets: q.extraOutlets,
      aiQuestions: q.aiQuestions,
      amountDue: q.totalAmount,
      currencyCode: 'IDR',
      issuedAt: now.toISOString(),
      dueAt: new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString(),
      paidAt: null,
      cancelledAt: null,
      providerCode: 'MOCK',
      providerPaymentRef: null,
      mockPaymentEnabled: true,
      subscriptionStartsAt: null,
      subscriptionEndsAt: null,
    }
    invoices.unshift(invoice)
    byKey.set(idempotencyKey, { fingerprint, invoice })
    return { ...invoice }
  },
  mockPay(invoiceId: string, outcome: MockPaymentOutcome): PlatformInvoiceResponse {
    const invoice = find(invoiceId)
    if (invoice.status !== 'ISSUED') throw new Error('Tagihan tidak dapat dibayar.')
    if (outcome === 'SUCCEEDED') {
      const quoted = invoice.kind === 'SUBSCRIPTION' ? quote({
        kind: 'SUBSCRIPTION',
        planCode: invoice.planCode as 'PRO' | 'PREMIUM',
        billingCycle: invoice.billingCycle ?? 'MONTHLY',
        extraOutlets: invoice.extraOutlets,
      }) : null
      invoice.status = 'PAID'
      invoice.paidAt = new Date().toISOString()
      invoice.providerPaymentRef = `mock_${crypto.randomUUID()}`
      invoice.subscriptionStartsAt = quoted?.estimatedStartsAt ?? null
      invoice.subscriptionEndsAt = quoted?.estimatedEndsAt ?? null
    }
    return { ...invoice }
  },
  cancel(invoiceId: string): PlatformInvoiceResponse {
    const invoice = find(invoiceId)
    if (invoice.status !== 'ISSUED') throw new Error('Tagihan tidak dapat dibatalkan.')
    invoice.status = 'CANCELLED'
    invoice.cancelledAt = new Date().toISOString()
    return { ...invoice }
  },
  /** Tambahan ringkasan langganan: tagihan ISSUED yang masih berlaku. */
  summaryExtras() {
    const pending = invoices.find((item) => applyExpiry(item).status === 'ISSUED')
    return { pendingInvoiceId: pending?.id ?? null, mockPaymentEnabled: true }
  },
}
