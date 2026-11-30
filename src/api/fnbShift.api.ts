import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type {
  FnbCloseShiftRequest,
  FnbOpeningSuggestionResponse,
  FnbOpenShiftRequest,
  FnbShiftExpense,
  FnbShiftExpenseRequest,
  FnbShiftResponse,
} from '@/types/fnbShift'
import type { ApiResponse } from '@/types/common'
import { apiClient } from './client'
import { env } from '@/config/env'
import { useAuth } from '@/context/AuthContext'
import { isApiErrorResponse, unwrapApiResponse } from './response'
import { getLastOutletSelection } from './lastOutlet'
import { mockFnbOrderAdapter } from './mock/fnbOrder.mock'

export const fnbShiftKeys = {
  all: ['fnb-shift'] as const,
  current: (outletId?: string) => [...fnbShiftKeys.all, 'current', outletId || 'none'] as const,
  suggestion: (outletId?: string) => [...fnbShiftKeys.all, 'suggestion', outletId || 'none'] as const,
}

/**
 * Query: Current open shift of the outlet; null when none is open.
 * GET /api/v1/cashier/outlets/{outletId}/fnb/shifts/current (404 = no open shift)
 */
export function useCurrentShiftQuery() {
  const { user } = useAuth()
  const outletId = user?.outletId || getLastOutletSelection()?.outletId

  return useQuery<FnbShiftResponse | null>({
    queryKey: fnbShiftKeys.current(outletId),
    queryFn: async () => {
      if (env.apiMode === 'mock') {
        return mockFnbOrderAdapter.getCurrentShift()
      }

      if (!outletId) return null

      try {
        const res = await apiClient.get<ApiResponse<FnbShiftResponse>>(
          `/cashier/outlets/${outletId}/fnb/shifts/current`,
        )
        return unwrapApiResponse(res.data)
      } catch (e) {
        if (isApiErrorResponse(e) && e.status === 404) return null
        throw e
      }
    },
    enabled: Boolean(outletId) || env.apiMode === 'mock',
  })
}

/**
 * Query: Suggested opening cash (closing cash of the previous shift)
 * GET /api/v1/cashier/outlets/{outletId}/fnb/shifts/opening-suggestion
 */
export function useOpeningSuggestionQuery() {
  const { user } = useAuth()
  const outletId = user?.outletId || getLastOutletSelection()?.outletId

  return useQuery<FnbOpeningSuggestionResponse>({
    queryKey: fnbShiftKeys.suggestion(outletId),
    queryFn: async () => {
      if (env.apiMode === 'mock') {
        return mockFnbOrderAdapter.getOpeningSuggestion()
      }

      if (!outletId) throw new Error('Outlet aktif belum dipilih')

      const res = await apiClient.get<ApiResponse<FnbOpeningSuggestionResponse>>(
        `/cashier/outlets/${outletId}/fnb/shifts/opening-suggestion`,
      )
      return unwrapApiResponse(res.data)
    },
    enabled: Boolean(outletId) || env.apiMode === 'mock',
    // The suggestion changes whenever a shift closes; never reuse a cached one.
    staleTime: 0,
  })
}

/**
 * Mutation: Open a shift
 * POST /api/v1/cashier/outlets/{outletId}/fnb/shifts
 */
export function useOpenShiftMutation() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const outletId = user?.outletId || getLastOutletSelection()?.outletId

  return useMutation({
    mutationFn: async (request: FnbOpenShiftRequest): Promise<FnbShiftResponse> => {
      if (env.apiMode === 'mock') {
        return mockFnbOrderAdapter.openShift(request)
      }

      if (!outletId) {
        throw new Error('Outlet aktif belum dipilih')
      }

      const res = await apiClient.post<ApiResponse<FnbShiftResponse>>(
        `/cashier/outlets/${outletId}/fnb/shifts`,
        request,
      )
      return unwrapApiResponse(res.data)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: fnbShiftKeys.all })
    },
  })
}

export interface RecordShiftExpenseVariables {
  request: FnbShiftExpenseRequest
  idempotencyKey: string
}

/**
 * Mutation: Record a petty-cash expense on the current shift
 * POST /api/v1/cashier/outlets/{outletId}/fnb/shifts/current/expenses
 * Headers: Idempotency-Key
 */
export function useRecordShiftExpenseMutation() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const outletId = user?.outletId || getLastOutletSelection()?.outletId

  return useMutation({
    mutationFn: async ({ request, idempotencyKey }: RecordShiftExpenseVariables): Promise<FnbShiftExpense> => {
      if (env.apiMode === 'mock') {
        return mockFnbOrderAdapter.recordShiftExpense(request)
      }

      if (!outletId) {
        throw new Error('Outlet aktif belum dipilih')
      }

      const res = await apiClient.post<ApiResponse<FnbShiftExpense>>(
        `/cashier/outlets/${outletId}/fnb/shifts/current/expenses`,
        request,
        { headers: { 'Idempotency-Key': idempotencyKey } },
      )
      return unwrapApiResponse(res.data)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: fnbShiftKeys.all })
    },
  })
}

/**
 * Mutation: Close the current shift
 * POST /api/v1/cashier/outlets/{outletId}/fnb/shifts/current/close
 */
export function useCloseShiftMutation() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const outletId = user?.outletId || getLastOutletSelection()?.outletId

  return useMutation({
    mutationFn: async (request: FnbCloseShiftRequest): Promise<FnbShiftResponse> => {
      if (env.apiMode === 'mock') {
        return mockFnbOrderAdapter.closeShift(request)
      }

      if (!outletId) {
        throw new Error('Outlet aktif belum dipilih')
      }

      const res = await apiClient.post<ApiResponse<FnbShiftResponse>>(
        `/cashier/outlets/${outletId}/fnb/shifts/current/close`,
        request,
      )
      return unwrapApiResponse(res.data)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: fnbShiftKeys.all })
    },
  })
}
