import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiClient } from './client'
import { unwrapApiResponse } from './response'
import type { ApiResponse } from '@/types/common'
import { env } from '@/config/env'
import { useAuth } from '@/context/AuthContext'
import { getLastOutletSelection } from './lastOutlet'
import { mockBillingAdapter } from './mock/billing.mock'

// Tipe billing hidup di sini karena src/types/plan.ts di luar path yang dicadangkan TASK-105 (lihat laporan).
export type BillingKind = 'SUBSCRIPTION' | 'AI_TOPUP'
export type BillingCycle = 'MONTHLY' | 'YEARLY'
export type BillingChangeType = 'NEW' | 'RENEW' | 'UPGRADE' | 'DOWNGRADE' | 'AI_TOPUP'
export type InvoiceStatus = 'ISSUED' | 'PAID' | 'CANCELLED' | 'EXPIRED'

/** Body POST /quote dan /checkout di /api/v1/merchant/subscription (OWNER). */
export interface BillingRequest {
  kind: BillingKind
  planCode?: 'PRO' | 'PREMIUM'
  billingCycle?: BillingCycle
  extraOutlets?: number
}

export interface SubscriptionQuoteResponse {
  kind: BillingKind
  planCode?: string | null
  billingCycle?: BillingCycle | null
  periodMonths: number
  extraOutlets: number
  changeType: BillingChangeType
  lines: { label: string; amount: number | string }[]
  totalAmount: number | string
  currencyCode: string
  estimatedStartsAt?: string | null
  estimatedEndsAt?: string | null
  aiQuestions: number
}

export interface PlatformInvoiceResponse {
  id: string
  invoiceNumber: string
  kind: BillingKind
  status: InvoiceStatus
  planCode?: string | null
  billingCycle?: BillingCycle | null
  periodMonths: number
  extraOutlets: number
  aiQuestions: number
  amountDue: number | string
  currencyCode: string
  issuedAt: string
  dueAt: string
  paidAt?: string | null
  cancelledAt?: string | null
  providerCode: 'MOCK' | 'MANUAL_TRANSFER' | 'MIDTRANS'
  providerPaymentRef?: string | null
  /** Hanya terisi bila percobaan bayar terakhir MIDTRANS dan punya URL Snap. */
  paymentUrl?: string | null
  mockPaymentEnabled: boolean
  subscriptionStartsAt?: string | null
  subscriptionEndsAt?: string | null
}

export type MockPaymentOutcome = 'SUCCEEDED' | 'FAILED'

const billingKeys = {
  invoices: ['billing-invoices'] as const,
  invoice: (id: string) => ['billing-invoices', id] as const,
}

/** Pola yang sama dengan useSubscriptionQuery: di mode real tunggu outlet terpilih. */
function useBillingEnabled(extra = true) {
  const { user } = useAuth()
  const outletId = user?.outletId || getLastOutletSelection()?.outletId
  return extra && (env.apiMode === 'mock' || !!outletId)
}

/** POST /quote: hitung rincian tagihan (harga selalu dari server). */
export function useQuoteQuery(request: BillingRequest, open: boolean) {
  const enabled = useBillingEnabled(open)
  return useQuery<SubscriptionQuoteResponse>({
    queryKey: ['billing-quote', request],
    queryFn: async () => {
      if (env.apiMode === 'mock') return mockBillingAdapter.quote(request)
      const res = await apiClient.post<ApiResponse<SubscriptionQuoteResponse>>('/merchant/subscription/quote', request)
      return unwrapApiResponse(res.data)
    },
    enabled,
    retry: false,
  })
}

/** GET /invoices (terbaru dulu, maks 50). */
export function useInvoicesQuery() {
  const enabled = useBillingEnabled()
  return useQuery<PlatformInvoiceResponse[]>({
    queryKey: billingKeys.invoices,
    queryFn: async () => {
      if (env.apiMode === 'mock') return mockBillingAdapter.list()
      const res = await apiClient.get<ApiResponse<PlatformInvoiceResponse[]>>('/merchant/subscription/invoices')
      return unwrapApiResponse(res.data)
    },
    enabled,
    retry: false,
  })
}

const POLL_INTERVAL_MS = 5_000
const POLL_MAX_MS = 2 * 60_000

/** GET /invoices/{id}. Tagihan Midtrans yang masih ISSUED di-poll tiap 5 detik maksimal 2 menit sejak hook dipasang. */
export function useInvoiceQuery(invoiceId: string | null) {
  const enabled = useBillingEnabled(!!invoiceId)
  const queryClient = useQueryClient()
  const [startedAt] = useState(() => Date.now())
  return useQuery<PlatformInvoiceResponse>({
    queryKey: billingKeys.invoice(invoiceId ?? 'none'),
    queryFn: async () => {
      if (env.apiMode === 'mock') return mockBillingAdapter.get(invoiceId as string)
      const res = await apiClient.get<ApiResponse<PlatformInvoiceResponse>>(
        `/merchant/subscription/invoices/${invoiceId}`,
      )
      const invoice = unwrapApiResponse(res.data)
      // Webhook bisa melunasi tagihan di luar aplikasi; segarkan paket dan riwayat saat status berubah.
      if (invoice.providerCode === 'MIDTRANS' && invoice.status !== 'ISSUED') {
        queryClient.invalidateQueries({ queryKey: ['merchant-subscription'] })
        queryClient.invalidateQueries({ queryKey: billingKeys.invoices })
      }
      return invoice
    },
    enabled,
    retry: false,
    refetchInterval: (query) => {
      const invoice = query.state.data
      const polling =
        invoice?.status === 'ISSUED' &&
        invoice.providerCode === 'MIDTRANS' &&
        Date.now() - startedAt < POLL_MAX_MS
      return polling ? POLL_INTERVAL_MS : false
    },
  })
}

function useInvalidateBilling() {
  const queryClient = useQueryClient()
  return () => {
    queryClient.invalidateQueries({ queryKey: ['merchant-subscription'] })
    queryClient.invalidateQueries({ queryKey: billingKeys.invoices })
    queryClient.invalidateQueries({ queryKey: ['public-plans'] })
  }
}

export interface CheckoutVariables {
  request: BillingRequest
  /** Dibuat sekali per maksud pengguna (panel terbuka) dan dipakai ulang saat retry. */
  idempotencyKey: string
}

/** POST /checkout, header Idempotency-Key wajib. */
export function useSubscriptionCheckoutMutation() {
  const invalidate = useInvalidateBilling()
  return useMutation({
    mutationFn: async ({ request, idempotencyKey }: CheckoutVariables): Promise<PlatformInvoiceResponse> => {
      if (env.apiMode === 'mock') return mockBillingAdapter.checkout(request, idempotencyKey)
      const res = await apiClient.post<ApiResponse<PlatformInvoiceResponse>>('/merchant/subscription/checkout', request, {
        headers: { 'Idempotency-Key': idempotencyKey },
      })
      return unwrapApiResponse(res.data)
    },
    onSuccess: invalidate,
  })
}

/** POST /invoices/{id}/mock-pay (404 saat mock dimatikan di server). */
export function useMockPayMutation() {
  const invalidate = useInvalidateBilling()
  return useMutation({
    mutationFn: async ({
      invoiceId,
      outcome,
    }: {
      invoiceId: string
      outcome: MockPaymentOutcome
    }): Promise<PlatformInvoiceResponse> => {
      if (env.apiMode === 'mock') return mockBillingAdapter.mockPay(invoiceId, outcome)
      const res = await apiClient.post<ApiResponse<PlatformInvoiceResponse>>(
        `/merchant/subscription/invoices/${invoiceId}/mock-pay`,
        { outcome },
      )
      return unwrapApiResponse(res.data)
    },
    onSuccess: invalidate,
  })
}

/** POST /invoices/{id}/pay: percobaan bayar baru (URL Snap baru) untuk tagihan ISSUED Midtrans. */
export function usePayInvoiceMutation() {
  const invalidate = useInvalidateBilling()
  return useMutation({
    mutationFn: async ({ invoiceId }: { invoiceId: string }): Promise<PlatformInvoiceResponse> => {
      if (env.apiMode === 'mock') return mockBillingAdapter.get(invoiceId)
      const res = await apiClient.post<ApiResponse<PlatformInvoiceResponse>>(
        `/merchant/subscription/invoices/${invoiceId}/pay`,
      )
      return unwrapApiResponse(res.data)
    },
    onSuccess: invalidate,
  })
}

/** POST /invoices/{id}/cancel. */
export function useCancelInvoiceMutation() {
  const invalidate = useInvalidateBilling()
  return useMutation({
    mutationFn: async ({
      invoiceId,
      reason,
    }: {
      invoiceId: string
      reason?: string
    }): Promise<PlatformInvoiceResponse> => {
      if (env.apiMode === 'mock') return mockBillingAdapter.cancel(invoiceId)
      const res = await apiClient.post<ApiResponse<PlatformInvoiceResponse>>(
        `/merchant/subscription/invoices/${invoiceId}/cancel`,
        { reason: reason || undefined },
      )
      return unwrapApiResponse(res.data)
    },
    onSuccess: invalidate,
  })
}
