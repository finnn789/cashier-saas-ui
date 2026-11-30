import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiClient } from './client'
import { unwrapApiResponse } from './response'
import type { ApiResponse } from '@/types/common'
import { env } from '@/config/env'
import type { InvoiceStatus, PlatformInvoiceResponse } from './billing.api'
import { mockPlatformAdapter } from './mock/platform.mock'

// Endpoint /api/v1/platform/** (SUPERADMIN). Tidak ada tenant/outlet di request; peran dan akses dicek server.
export type PlatformPlan = 'FREETIER' | 'PRO' | 'PREMIUM' | 'TRIAL'
export type PlatformTenantStatus = 'ACTIVE' | 'PENDING_PROFILE' | 'SUSPENDED'

export interface PlatformOverview {
  tenantsTotal: number
  tenantsByPlan: Record<PlatformPlan, number>
  suspendedTenants: number
  issuedInvoices: number
  paidThisMonthCount: number
  paidThisMonthAmount: number | string
  expiringIn7Days: number
}

export interface PlatformTenantItem {
  id: string
  name: string
  ownerName: string
  ownerEmail: string
  phoneNumber?: string | null
  status: PlatformTenantStatus
  effectivePlan: PlatformPlan
  activeUntil?: string | null
  trialActive: boolean
  outletsActive: number
  outletsAllowed: number
  createdAt: string
}

export interface PlatformSubscriptionRow {
  id: string
  planCode: string
  status: 'PENDING' | 'ACTIVE' | 'CANCELLED'
  startsAt: string
  endsAt?: string | null
  extraOutlets: number
}

export interface PlatformTenantDetail extends PlatformTenantItem {
  subscriptions: PlatformSubscriptionRow[]
  invoices: PlatformInvoiceRow[]
  ai: { monthlyLimit: number; monthlyUsed: number; dailyUsed: number }
}

export type PlatformInvoiceRow = PlatformInvoiceResponse & { tenantId?: string; tenantName?: string }

export interface PlatformAuditItem {
  id: string
  tenantId: string
  tenantName: string
  actorName: string
  action: string
  entityType: string
  entityId: string
  reason?: string | null
  details?: string | null
  createdAt: string
}

export interface PlatformPage<T> {
  items: T[]
  page: number
  size: number
  total: number
}

export interface PlatformTenantsParams {
  q: string
  plan: '' | PlatformPlan
  status: '' | PlatformTenantStatus
  page: number
  size: number
}

export interface PlatformInvoicesParams {
  q: string
  status: '' | InvoiceStatus
  page: number
  size: number
}

export interface PlatformAuditParams {
  tenantId?: string
  page: number
  size: number
}

const platformKey = ['platform'] as const

/** Buang filter kosong agar tidak terkirim sebagai query string. */
function cleanParams<T extends object>(params: T) {
  return Object.fromEntries(Object.entries(params).filter(([, value]) => value !== '' && value !== undefined))
}

export function usePlatformOverviewQuery() {
  return useQuery<PlatformOverview>({
    queryKey: [...platformKey, 'overview'],
    queryFn: async () => {
      if (env.apiMode === 'mock') return mockPlatformAdapter.overview()
      const res = await apiClient.get<ApiResponse<PlatformOverview>>('/platform/overview')
      return unwrapApiResponse(res.data)
    },
    retry: false,
  })
}

export function usePlatformTenantsQuery(params: PlatformTenantsParams) {
  return useQuery<PlatformPage<PlatformTenantItem>>({
    queryKey: [...platformKey, 'tenants', params],
    queryFn: async () => {
      if (env.apiMode === 'mock') return mockPlatformAdapter.tenants(params)
      const res = await apiClient.get<ApiResponse<PlatformPage<PlatformTenantItem>>>('/platform/tenants', {
        params: cleanParams(params),
      })
      return unwrapApiResponse(res.data)
    },
    placeholderData: (previous) => previous,
    retry: false,
  })
}

export function usePlatformTenantQuery(tenantId: string) {
  return useQuery<PlatformTenantDetail>({
    queryKey: [...platformKey, 'tenant', tenantId],
    queryFn: async () => {
      if (env.apiMode === 'mock') return mockPlatformAdapter.tenant(tenantId)
      const res = await apiClient.get<ApiResponse<PlatformTenantDetail>>(`/platform/tenants/${tenantId}`)
      return unwrapApiResponse(res.data)
    },
    retry: false,
  })
}

export function usePlatformInvoicesQuery(params: PlatformInvoicesParams) {
  return useQuery<PlatformPage<PlatformInvoiceRow>>({
    queryKey: [...platformKey, 'invoices', params],
    queryFn: async () => {
      if (env.apiMode === 'mock') return mockPlatformAdapter.invoices(params)
      const res = await apiClient.get<ApiResponse<PlatformPage<PlatformInvoiceRow>>>('/platform/invoices', {
        params: cleanParams(params),
      })
      return unwrapApiResponse(res.data)
    },
    placeholderData: (previous) => previous,
    retry: false,
  })
}

export function usePlatformAuditQuery(params: PlatformAuditParams) {
  return useQuery<PlatformPage<PlatformAuditItem>>({
    queryKey: [...platformKey, 'audit', params],
    queryFn: async () => {
      if (env.apiMode === 'mock') return mockPlatformAdapter.audit(params)
      const res = await apiClient.get<ApiResponse<PlatformPage<PlatformAuditItem>>>('/platform/audit', {
        params: cleanParams(params),
      })
      return unwrapApiResponse(res.data)
    },
    placeholderData: (previous) => previous,
    retry: false,
  })
}

export interface GrantPlanRequest {
  planCode: 'PRO' | 'PREMIUM'
  months: number
  extraOutlets: number
  reason: string
}

/** Setiap tulis platform mengubah overview, tenant, tagihan, dan audit sekaligus. */
function usePlatformWrite<V, R>(call: (variables: V) => Promise<R>, mock: (variables: V) => R) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (variables: V): Promise<R> => (env.apiMode === 'mock' ? mock(variables) : call(variables)),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: platformKey }),
  })
}

async function post<R>(path: string, body: object): Promise<R> {
  const res = await apiClient.post<ApiResponse<R>>(`/platform${path}`, body)
  return unwrapApiResponse(res.data)
}

export function usePlatformGrantPlanMutation() {
  return usePlatformWrite<{ tenantId: string; request: GrantPlanRequest }, PlatformTenantDetail>(
    ({ tenantId, request }) => post(`/tenants/${tenantId}/subscriptions`, request),
    ({ tenantId, request }) => mockPlatformAdapter.grantPlan(tenantId, request),
  )
}

export function usePlatformEndPlanMutation() {
  return usePlatformWrite<{ tenantId: string; subscriptionId: string; reason: string }, PlatformTenantDetail>(
    ({ tenantId, subscriptionId, reason }) => post(`/tenants/${tenantId}/subscriptions/${subscriptionId}/end`, { reason }),
    ({ tenantId, subscriptionId, reason }) => mockPlatformAdapter.endPlan(tenantId, subscriptionId, reason),
  )
}

export function usePlatformAiTopupMutation() {
  return usePlatformWrite<{ tenantId: string; questions: number; reason: string }, PlatformTenantDetail>(
    ({ tenantId, questions, reason }) => post(`/tenants/${tenantId}/ai-topup`, { questions, reason }),
    ({ tenantId, questions, reason }) => mockPlatformAdapter.aiTopup(tenantId, questions, reason),
  )
}

export function usePlatformSuspendMutation() {
  return usePlatformWrite<{ tenantId: string; reason: string }, PlatformTenantDetail>(
    ({ tenantId, reason }) => post(`/tenants/${tenantId}/suspend`, { reason }),
    ({ tenantId, reason }) => mockPlatformAdapter.setSuspended(tenantId, true, reason),
  )
}

export function usePlatformReactivateMutation() {
  return usePlatformWrite<{ tenantId: string; reason: string }, PlatformTenantDetail>(
    ({ tenantId, reason }) => post(`/tenants/${tenantId}/reactivate`, { reason }),
    ({ tenantId, reason }) => mockPlatformAdapter.setSuspended(tenantId, false, reason),
  )
}

export function usePlatformMarkPaidMutation() {
  return usePlatformWrite<{ invoiceId: string; transferReference: string; reason: string }, PlatformInvoiceRow>(
    ({ invoiceId, transferReference, reason }) => post(`/invoices/${invoiceId}/mark-paid`, { transferReference, reason }),
    ({ invoiceId, transferReference, reason }) => mockPlatformAdapter.markPaid(invoiceId, transferReference, reason),
  )
}

export function usePlatformCancelInvoiceMutation() {
  return usePlatformWrite<{ invoiceId: string; reason: string }, PlatformInvoiceRow>(
    ({ invoiceId, reason }) => post(`/invoices/${invoiceId}/cancel`, { reason }),
    ({ invoiceId, reason }) => mockPlatformAdapter.cancelInvoice(invoiceId, reason),
  )
}
