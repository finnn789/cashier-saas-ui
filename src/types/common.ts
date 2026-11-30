export interface FieldErrorDetail {
  field: string
  message: string
}

export interface ApiResponse<T> {
  success: boolean
  code: number
  /** Backend omits `data` when null or void; consumers treat missing data as null. */
  data?: T
  message?: string
  validationErrors?: FieldErrorDetail[]
  /** Backend LocalDateTime string without offset (e.g. 2026-11-23T10:15:30.123). Do not use for domain logic. */
  timestamp?: string
}

export interface PaginatedMeta {
  page: number
  limit: number
  totalItems: number
  totalPages: number
  hasNextPage: boolean
  hasPrevPage: boolean
}

export interface PaginatedResponse<T> {
  items: T[]
  meta: PaginatedMeta
}

export interface ApiError {
  message: string
  statusCode?: number
  errors?: Record<string, string[]>
}

export interface BaseQueryParams {
  page?: number
  limit?: number
  search?: string
  sortBy?: string
  sortOrder?: 'asc' | 'desc'
}
