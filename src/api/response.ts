import type { ApiResponse, FieldErrorDetail } from '@/types/common'

export class ApiErrorResponse extends Error {
  public readonly code?: number
  public readonly status?: number
  public readonly validationErrors?: FieldErrorDetail[]
  public readonly timestamp?: string

  constructor(
    message: string,
    options?: {
      code?: number
      status?: number
      validationErrors?: FieldErrorDetail[]
      timestamp?: string
    },
  ) {
    super(message)
    this.name = 'ApiErrorResponse'
    this.code = options?.code
    this.status = options?.status
    this.validationErrors = options?.validationErrors
    this.timestamp = options?.timestamp
  }
}

export class ApiConflictError extends ApiErrorResponse {
  constructor(
    message = 'Terjadi konflik data pada server (409).',
    options?: { code?: number; status?: number; validationErrors?: FieldErrorDetail[]; timestamp?: string },
  ) {
    super(message, options)
    this.name = 'ApiConflictError'
  }
}

/**
 * Generic 409 conflict error (e.g. DB unique violations or @Version mismatch).
 * Note: Backend stock movements use pessimistic locking (requests wait, no 409);
 * recipe updates have no conflict check (last write wins).
 */
export const OptimisticLockConflictError = ApiConflictError

export interface OutletOverAllowanceData {
  reason: string
  usableOutletIds: string[]
}

export class OutletOverAllowanceError extends ApiErrorResponse {
  public readonly reason: string
  public readonly usableOutletIds: string[]

  constructor(
    data: OutletOverAllowanceData,
    message = 'Batas outlet telah terlampaui.',
    options?: { code?: number; status?: number; timestamp?: string },
  ) {
    super(message, { ...options, status: 402 })
    this.name = 'OutletOverAllowanceError'
    this.reason = data?.reason || 'OUTLET_OVER_ALLOWANCE'
    this.usableOutletIds = Array.isArray(data?.usableOutletIds) ? data.usableOutletIds : []
  }
}

export class RateLimitError extends ApiErrorResponse {
  public readonly retryAfterSeconds: number

  constructor(
    retryAfterSeconds = 60,
    message = `Terlalu banyak permintaan. Silakan tunggu ${retryAfterSeconds} detik sebelum mencoba kembali.`,
    options?: { code?: number; status?: number; validationErrors?: FieldErrorDetail[]; timestamp?: string },
  ) {
    super(message, options)
    this.name = 'RateLimitError'
    this.retryAfterSeconds = retryAfterSeconds
  }
}

export function isApiErrorResponse(error: unknown): error is ApiErrorResponse {
  return error instanceof ApiErrorResponse
}

export function extractValidationErrors(error: unknown): Record<string, string> {
  const map: Record<string, string> = {}
  if (isApiErrorResponse(error) && Array.isArray(error.validationErrors)) {
    for (const item of error.validationErrors) {
      if (item.field && item.message) {
        map[item.field] = item.message
      }
    }
  }
  return map
}

export function unwrapApiResponse<T>(body: ApiResponse<T>): T {
  if (!body || typeof body !== 'object' || typeof body.success !== 'boolean') {
    throw new ApiErrorResponse('Format respons API tidak valid')
  }
  if (!body.success) {
    throw new ApiErrorResponse(body.message || 'Request tidak valid.', {
      code: body.code,
      validationErrors: body.validationErrors,
      timestamp: body.timestamp,
    })
  }
  return (body.data !== undefined ? body.data : null) as T
}
