import { QueryClient } from '@tanstack/react-query'
import { env } from '@/config/env'

/**
 * Central TanStack Query Client configuration
 * Handles global caching, retries, and window focus refetches
 */
export function isPersistableQuery(query: { meta?: Record<string, unknown>; state: { status: string } }): boolean {
  return query.meta?.persist === 'public' && query.state.status === 'success'
}

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: env.queryStaleTimeMs,
      gcTime: env.queryGcTimeMs,
      refetchOnWindowFocus: false,
      retry: (failureCount, error: unknown) => {
        const status =
          (error as { status?: number })?.status ||
          (error as { response?: { status?: number } })?.response?.status

        // 429 Too Many Requests: tunggu Retry-After baru coba lagi (maks 1x retry)
        if (status === 429) {
          return failureCount < 1
        }
        // Jangan mengulang error 4xx lainnya (400, 401, 403, 404, 409, 422)
        if (status && status >= 400 && status < 500) {
          return false
        }
        return failureCount < 2
      },
      retryDelay: (attemptIndex, error: unknown) => {
        const status =
          (error as { status?: number })?.status ||
          (error as { response?: { status?: number } })?.response?.status

        if (status === 429) {
          const retryAfter =
            (error as { retryAfterSeconds?: number })?.retryAfterSeconds ||
            (error as { response?: { headers?: Record<string, string> } })?.response?.headers?.['retry-after']
          if (retryAfter) {
            return (parseInt(String(retryAfter), 10) || 5) * 1000
          }
        }
        return Math.min(1000 * 2 ** attemptIndex, 30000)
      },
    },
    mutations: {
      retry: 0,
    },
  },
})
