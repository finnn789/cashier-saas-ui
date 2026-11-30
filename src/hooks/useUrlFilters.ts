import { useMemo, useCallback } from 'react'
import { useSearchParams } from 'react-router-dom'

export interface UrlFilterDefaults {
  page?: number
  limit?: number
  search?: string
  sortBy?: string
  sortOrder?: 'asc' | 'desc'
  [key: string]: any
}

/**
 * Custom Hook: useUrlFilters
 *
 * Implements architectural rule: "URL params → filter, halaman, pencarian"
 * Synchronizes table pagination, search input, and filter controls with browser query string.
 * This guarantees shareable links, browser history support, and clean URL-driven architecture.
 */
export function useUrlFilters<T extends Record<string, any>>(defaults: T & UrlFilterDefaults) {
  const [searchParams, setSearchParams] = useSearchParams()

  // Parse current URL params or fallback to defaults
  const filters = useMemo(() => {
    const result = { ...defaults } as Record<string, any>

    searchParams.forEach((value, key) => {
      if (key === 'page' || key === 'limit') {
        const num = parseInt(value, 10)
        result[key] = isNaN(num) ? defaults[key] : num
      } else {
        result[key] = value
      }
    })

    return result as T & UrlFilterDefaults
  }, [searchParams, defaults])

  // Update a single filter or multiple filters, keeping or resetting pagination
  const setFilters = useCallback(
    (newParams: Partial<T & UrlFilterDefaults>, options?: { resetPage?: boolean }) => {
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev)

        Object.entries(newParams).forEach(([key, value]) => {
          if (value === undefined || value === null || value === '' || value === 'ALL') {
            next.delete(key)
          } else {
            next.set(key, String(value))
          }
        })

        // If a filter like search or category changed, reset page to 1
        if (options?.resetPage !== false && !('page' in newParams)) {
          next.set('page', '1')
        }

        return next
      }, { replace: true })
    },
    [setSearchParams],
  )

  const setPage = useCallback(
    (page: number) => {
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev)
        next.set('page', String(page))
        return next
      }, { replace: true })
    },
    [setSearchParams],
  )

  const setSearch = useCallback(
    (search: string) => {
      setFilters({ search } as any, { resetPage: true })
    },
    [setFilters],
  )

  const resetFilters = useCallback(() => {
    setSearchParams(new URLSearchParams(), { replace: true })
  }, [setSearchParams])

  return {
    filters,
    setFilters,
    setPage,
    setSearch,
    resetFilters,
  }
}
