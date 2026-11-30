import { describe, expect, it } from 'vitest'
import { isPersistableQuery } from '@/api/queryClient'

describe('isPersistableQuery', () => {
  it('persists only explicitly public, successful queries', () => {
    expect(isPersistableQuery({ meta: { persist: 'public' }, state: { status: 'success' } })).toBe(true)
    expect(isPersistableQuery({ meta: { persist: 'public' }, state: { status: 'error' } })).toBe(false)
    expect(isPersistableQuery({ meta: {}, state: { status: 'success' } })).toBe(false)
    expect(isPersistableQuery({ meta: { persist: 'private' }, state: { status: 'success' } })).toBe(false)
  })
})
