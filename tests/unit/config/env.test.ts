import { describe, expect, it } from 'vitest'
import { parseClientConfig } from '@/config/env'

describe('parseClientConfig', () => {
  it('uses a same-origin API and bounded query defaults', () => {
    expect(parseClientConfig({})).toMatchObject({
      apiUrl: '/api/v1',
      apiTimeoutMs: 15_000,
      withCredentials: true,
      queryStaleTimeMs: 30_000,
      queryGcTimeMs: 600_000,
      apiMode: 'remote',
      persistPublicCache: false,
    })
  })

  it('accepts absolute API origin and typed overrides', () => {
    expect(parseClientConfig({
      VITE_API_BASE_URL: 'https://api.example.test/api/v1/',
      VITE_API_TIMEOUT_MS: '8000',
      VITE_API_WITH_CREDENTIALS: 'false',
      VITE_QUERY_STALE_TIME_MS: '1000',
      VITE_QUERY_GC_TIME_MS: '3000',
      VITE_PERSIST_PUBLIC_CACHE: 'true',
    })).toMatchObject({
      apiUrl: 'https://api.example.test/api/v1',
      apiTimeoutMs: 8000,
      withCredentials: false,
      queryStaleTimeMs: 1000,
      queryGcTimeMs: 3000,
      persistPublicCache: true,
    })
  })

  it.each([
    { VITE_API_BASE_URL: 'javascript:alert(1)' },
    { VITE_API_TIMEOUT_MS: '0' },
    { VITE_API_TIMEOUT_MS: 'not-a-number' },
    { VITE_API_WITH_CREDENTIALS: 'maybe' },
    { VITE_QUERY_GC_TIME_MS: '-2' },
  ])('rejects invalid configuration %o', (input) => {
    expect(() => parseClientConfig(input)).toThrow()
  })
})
