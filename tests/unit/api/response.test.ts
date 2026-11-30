import { describe, expect, it } from 'vitest'
import { unwrapApiResponse } from '@/api/response'
import type { ApiResponse } from '@/types/common'

describe('unwrapApiResponse', () => {
  it('returns only the payload from a successful backend envelope', () => {
    expect(unwrapApiResponse({ success: true, code: 200, data: { id: 'p1' } })).toEqual({ id: 'p1' })
  })

  it('rejects an error envelope instead of returning a success-shaped object', () => {
    expect(() => unwrapApiResponse({ success: false, code: 403, message: 'Forbidden', data: null }))
      .toThrow('Forbidden')
  })

  it('rejects unexpected payloads rather than inventing mock data', () => {
    expect(() => unwrapApiResponse({ items: [] } as unknown as ApiResponse<unknown>)).toThrow('Format respons API')
  })
})
