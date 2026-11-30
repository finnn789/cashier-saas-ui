import { useQuery, useMutation, keepPreviousData } from '@tanstack/react-query'
import type {
  FnbSalesReportFilter,
  FnbSalesReportResponse,
  FnbSalesCsvResponse,
  FnbConsolidatedSalesFilter,
  FnbConsolidatedSalesResponse,
  FnbStockCountListItem,
  FnbLeakageReportResponse,
  FnbConsolidatedLeakageFilter,
  FnbConsolidatedLeakageResponse,
  FnbMenuMarginReportResponse,
} from '@/types/report'
import type { ApiResponse } from '@/types/common'
import { apiClient } from './client'
import { env } from '@/config/env'
import { useAuth } from '@/context/AuthContext'
import { unwrapApiResponse } from './response'
import { getLastOutletSelection } from './lastOutlet'
import { mockReportAdapter } from './mock/report.mock'

export const salesReportKeys = {
  all: ['sales-report'] as const,
  filtered: (outletId?: string, filter?: FnbSalesReportFilter) =>
    [...salesReportKeys.all, outletId || 'none', filter || {}] as const,
}

export const reportKeys = {
  all: ['reports'] as const,
  consolidatedSales: (filter: FnbConsolidatedSalesFilter) => [...reportKeys.all, 'consolidated-sales', filter] as const,
  stockCounts: (outletId: string | undefined, page: number, size: number) =>
    [...reportKeys.all, 'stock-counts', outletId || 'none', page, size] as const,
  leakage: (outletId: string | undefined, stockCountId?: string) =>
    [...reportKeys.all, 'leakage', outletId || 'none', stockCountId || 'latest'] as const,
  consolidatedLeakage: (filter: FnbConsolidatedLeakageFilter) =>
    [...reportKeys.all, 'consolidated-leakage', filter] as const,
  menuMargins: (outletId: string | undefined, belowTargetOnly: boolean) =>
    [...reportKeys.all, 'menu-margins', outletId || 'none', belowTargetOnly] as const,
}

/** Builds "?a=1&b=2" from the defined, non-empty values (filter keys equal the query names). */
function toQuery(params: object): string {
  const query = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') query.set(key, String(value))
  }
  const str = query.toString()
  return str ? `?${str}` : ''
}

/**
 * Query: Fetch F&B Sales Report (Merchant Owner Only)
 * GET /api/v1/merchant/outlets/{outletId}/fnb/reports/sales
 * Omitted startDate/endDate default to today in the outlet time zone (server side).
 */
export function useFnbSalesReportQuery(filter: FnbSalesReportFilter = {}) {
  const { user } = useAuth()
  const outletId = user?.outletId || getLastOutletSelection()?.outletId

  return useQuery<FnbSalesReportResponse>({
    queryKey: salesReportKeys.filtered(outletId, filter),
    queryFn: async () => {
      if (env.apiMode === 'mock') return mockReportAdapter.getSales(filter)
      if (!outletId) throw new Error('Outlet belum dipilih')

      const res = await apiClient.get<ApiResponse<FnbSalesReportResponse>>(
        `/merchant/outlets/${outletId}/fnb/reports/sales${toQuery(filter)}`,
      )
      return unwrapApiResponse(res.data)
    },
    enabled: env.apiMode === 'mock' || Boolean(outletId),
    placeholderData: keepPreviousData,
  })
}

/**
 * Mutation / Helper: Export & Download Sales Report as CSV (Pro only)
 * GET /api/v1/merchant/outlets/{outletId}/fnb/reports/sales/csv
 */
export function useDownloadSalesCsvMutation() {
  const { user } = useAuth()
  const outletId = user?.outletId || getLastOutletSelection()?.outletId

  return useMutation({
    mutationFn: async (filter: FnbSalesReportFilter = {}): Promise<FnbSalesCsvResponse> => {
      let data: FnbSalesCsvResponse
      if (env.apiMode === 'mock') {
        data = await mockReportAdapter.downloadCsv()
      } else {
        if (!outletId) throw new Error('Outlet aktif belum dipilih')
        // The CSV endpoint takes only the filter fields, never paging.
        const { startDate, endDate, orderStatus, paymentMethod } = filter
        const res = await apiClient.get<ApiResponse<FnbSalesCsvResponse>>(
          `/merchant/outlets/${outletId}/fnb/reports/sales/csv${toQuery({ startDate, endDate, orderStatus, paymentMethod })}`,
        )
        data = unwrapApiResponse(res.data)
      }

      // Trigger automatic browser download
      if (typeof window !== 'undefined' && data.content) {
        const blob = new Blob([data.content], { type: data.contentType || 'text/csv;charset=utf-8;' })
        const downloadUrl = window.URL.createObjectURL(blob)
        const link = document.createElement('a')
        link.href = downloadUrl
        link.download = data.filename || `sales-report-${Date.now()}.csv`
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
        window.URL.revokeObjectURL(downloadUrl)
      }

      return data
    },
  })
}

/**
 * Query: Consolidated sales of all outlets (Owner only)
 * GET /api/v1/merchant/reports/sales
 */
export function useConsolidatedSalesReportQuery(filter: FnbConsolidatedSalesFilter = {}) {
  return useQuery<FnbConsolidatedSalesResponse>({
    queryKey: reportKeys.consolidatedSales(filter),
    queryFn: async () => {
      if (env.apiMode === 'mock') return mockReportAdapter.getConsolidatedSales()

      const res = await apiClient.get<ApiResponse<FnbConsolidatedSalesResponse>>(
        `/merchant/reports/sales${toQuery(filter)}`,
      )
      return unwrapApiResponse(res.data)
    },
  })
}

/**
 * Query: Stock count history of the active outlet, newest first (Pro only; size 1..50)
 * GET /api/v1/merchant/outlets/{outletId}/fnb/inventory/stock-counts
 * Plain list without hasNext: another page may exist when length === size.
 */
export function useStockCountsQuery(page = 0, size = 20) {
  const { user } = useAuth()
  const outletId = user?.outletId || getLastOutletSelection()?.outletId

  return useQuery<FnbStockCountListItem[]>({
    queryKey: reportKeys.stockCounts(outletId, page, size),
    queryFn: async () => {
      if (env.apiMode === 'mock') return mockReportAdapter.getStockCounts()
      if (!outletId) throw new Error('Outlet belum dipilih')

      const res = await apiClient.get<ApiResponse<FnbStockCountListItem[]>>(
        `/merchant/outlets/${outletId}/fnb/inventory/stock-counts${toQuery({ page, size })}`,
      )
      const data = unwrapApiResponse(res.data)
      return Array.isArray(data) ? data : []
    },
    enabled: env.apiMode === 'mock' || Boolean(outletId),
  })
}

/**
 * Query: Leakage report of one stock count; no id = the latest one, 404 when none exists (Pro only)
 * GET /api/v1/merchant/outlets/{outletId}/fnb/reports/leakage
 */
export function useLeakageReportQuery(stockCountId?: string) {
  const { user } = useAuth()
  const outletId = user?.outletId || getLastOutletSelection()?.outletId

  return useQuery<FnbLeakageReportResponse>({
    queryKey: reportKeys.leakage(outletId, stockCountId),
    queryFn: async () => {
      if (env.apiMode === 'mock') return mockReportAdapter.getLeakage()
      if (!outletId) throw new Error('Outlet belum dipilih')

      const res = await apiClient.get<ApiResponse<FnbLeakageReportResponse>>(
        `/merchant/outlets/${outletId}/fnb/reports/leakage${toQuery({ stockCountId })}`,
      )
      return unwrapApiResponse(res.data)
    },
    enabled: env.apiMode === 'mock' || Boolean(outletId),
  })
}

/**
 * Query: Leakage summary of all outlets in a date range; defaults to the last 30 days (Pro only)
 * GET /api/v1/merchant/reports/leakage
 */
export function useConsolidatedLeakageQuery(filter: FnbConsolidatedLeakageFilter = {}) {
  return useQuery<FnbConsolidatedLeakageResponse>({
    queryKey: reportKeys.consolidatedLeakage(filter),
    queryFn: async () => {
      if (env.apiMode === 'mock') return mockReportAdapter.getConsolidatedLeakage()

      const res = await apiClient.get<ApiResponse<FnbConsolidatedLeakageResponse>>(
        `/merchant/reports/leakage${toQuery(filter)}`,
      )
      return unwrapApiResponse(res.data)
    },
  })
}

/**
 * Query: Menu margin report of the active outlet (Pro only)
 * GET /api/v1/merchant/outlets/{outletId}/fnb/reports/menu-margins
 */
export function useMenuMarginsQuery(belowTargetOnly = false) {
  const { user } = useAuth()
  const outletId = user?.outletId || getLastOutletSelection()?.outletId

  return useQuery<FnbMenuMarginReportResponse>({
    queryKey: reportKeys.menuMargins(outletId, belowTargetOnly),
    queryFn: async () => {
      if (env.apiMode === 'mock') return mockReportAdapter.getMenuMargins(belowTargetOnly)
      if (!outletId) throw new Error('Outlet belum dipilih')

      const res = await apiClient.get<ApiResponse<FnbMenuMarginReportResponse>>(
        `/merchant/outlets/${outletId}/fnb/reports/menu-margins${toQuery({ belowTargetOnly })}`,
      )
      return unwrapApiResponse(res.data)
    },
    enabled: env.apiMode === 'mock' || Boolean(outletId),
  })
}
