import { describe, expect, it, beforeEach, vi } from 'vitest'
import {
  LAST_OUTLET_STORAGE_KEY,
  getLastOutletSelection,
  setLastOutletSelection,
  clearLastOutletSelection,
  type LastOutletSelection,
} from '@/api/lastOutlet'

class MockStorage implements Storage {
  private store = new Map<string, string>()

  get length(): number {
    return this.store.size
  }

  clear(): void {
    this.store.clear()
  }

  getItem(key: string): string | null {
    return this.store.get(key) ?? null
  }

  key(index: number): string | null {
    return Array.from(this.store.keys())[index] ?? null
  }

  removeItem(key: string): void {
    this.store.delete(key)
  }

  setItem(key: string, value: string): void {
    this.store.set(key, String(value))
  }
}

const mockStorage = new MockStorage()

// Ensure localStorage and Storage prototype exist in global scope (Node.js test environment)
if (typeof globalThis.localStorage === 'undefined') {
  Object.defineProperty(globalThis, 'localStorage', {
    value: mockStorage,
    writable: true,
  })
}
if (typeof globalThis.Storage === 'undefined') {
  ;(globalThis as unknown as { Storage: unknown }).Storage = MockStorage
}

describe('lastOutlet utility', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.restoreAllMocks()
    vi.spyOn(console, 'warn').mockImplementation(() => {})
  })

  it('saves and retrieves the last outlet selection matching { tenantId, outletId } format', () => {
    const selection: LastOutletSelection = {
      tenantId: 'tenant-uuid-101',
      outletId: 'outlet-uuid-202',
    }

    setLastOutletSelection(selection)

    const rawStored = localStorage.getItem(LAST_OUTLET_STORAGE_KEY)
    expect(rawStored).toBe(JSON.stringify(selection))

    const retrieved = getLastOutletSelection()
    expect(retrieved).toEqual({
      tenantId: 'tenant-uuid-101',
      outletId: 'outlet-uuid-202',
    })
  })

  it('clears the last outlet selection from localStorage', () => {
    setLastOutletSelection({
      tenantId: 'tenant-1',
      outletId: 'outlet-1',
    })
    expect(localStorage.getItem(LAST_OUTLET_STORAGE_KEY)).not.toBeNull()

    clearLastOutletSelection()

    expect(localStorage.getItem(LAST_OUTLET_STORAGE_KEY)).toBeNull()
    expect(getLastOutletSelection()).toBeNull()
  })

  it('returns null without throwing when localStorage contains invalid JSON (AC-2 resilience)', () => {
    localStorage.setItem(LAST_OUTLET_STORAGE_KEY, '{ malformed: json, syntax-error')

    expect(() => {
      const result = getLastOutletSelection()
      expect(result).toBeNull()
    }).not.toThrow()
  })

  it('returns null when localStorage item is missing or empty', () => {
    expect(getLastOutletSelection()).toBeNull()

    localStorage.setItem(LAST_OUTLET_STORAGE_KEY, '')
    expect(getLastOutletSelection()).toBeNull()
  })

  it('returns null when stored object has missing or invalid property types', () => {
    // Missing outletId
    localStorage.setItem(LAST_OUTLET_STORAGE_KEY, JSON.stringify({ tenantId: 't1' }))
    expect(getLastOutletSelection()).toBeNull()

    // Missing tenantId
    localStorage.setItem(LAST_OUTLET_STORAGE_KEY, JSON.stringify({ outletId: 'o1' }))
    expect(getLastOutletSelection()).toBeNull()

    // Empty strings
    localStorage.setItem(LAST_OUTLET_STORAGE_KEY, JSON.stringify({ tenantId: '', outletId: 'o1' }))
    expect(getLastOutletSelection()).toBeNull()

    localStorage.setItem(LAST_OUTLET_STORAGE_KEY, JSON.stringify({ tenantId: '   ', outletId: 'o1' }))
    expect(getLastOutletSelection()).toBeNull()

    // Non-string types
    localStorage.setItem(LAST_OUTLET_STORAGE_KEY, JSON.stringify({ tenantId: 1234, outletId: true }))
    expect(getLastOutletSelection()).toBeNull()
  })

  it('handles exceptions from localStorage.getItem gracefully without throwing', () => {
    vi.spyOn(localStorage, 'getItem').mockImplementationOnce(() => {
      throw new Error('SecurityError: The operation is insecure.')
    })

    expect(() => {
      const result = getLastOutletSelection()
      expect(result).toBeNull()
    }).not.toThrow()
  })

  it('handles exceptions from localStorage.setItem gracefully without throwing', () => {
    vi.spyOn(localStorage, 'setItem').mockImplementationOnce(() => {
      throw new Error('QuotaExceededError')
    })

    expect(() => {
      setLastOutletSelection({ tenantId: 't1', outletId: 'o1' })
    }).not.toThrow()
  })

  it('handles exceptions from localStorage.removeItem gracefully without throwing', () => {
    vi.spyOn(localStorage, 'removeItem').mockImplementationOnce(() => {
      throw new Error('Storage access denied')
    })

    expect(() => {
      clearLastOutletSelection()
    }).not.toThrow()
  })

  it('does not store empty or invalid selection payloads', () => {
    // @ts-expect-error testing runtime guard against null
    setLastOutletSelection(null)
    expect(localStorage.getItem(LAST_OUTLET_STORAGE_KEY)).toBeNull()

    // @ts-expect-error testing runtime guard against incomplete object
    setLastOutletSelection({ tenantId: '' })
    expect(localStorage.getItem(LAST_OUTLET_STORAGE_KEY)).toBeNull()
  })
})
