import { describe, expect, it } from 'vitest'
import {
  addToCart,
  calcChange,
  cartCount,
  cartSubtotal,
  changeQuantity,
  quickCashAmounts,
  toOrderRequest,
  type NewCartLine,
} from '@/pages/pos/cart'

const latte: NewCartLine = { productId: 'p1', name: 'Latte', unitPrice: 28000, optionIds: ['o1'], optionNames: ['Oat'] }

describe('POS cart math', () => {
  it('merges identical product+options and separates different options', () => {
    let lines = addToCart([], latte, 'a')
    lines = addToCart(lines, latte, 'b')
    lines = addToCart(lines, { ...latte, optionIds: [], unitPrice: 25000 }, 'c')
    expect(lines).toHaveLength(2)
    expect(cartCount(lines)).toBe(3)
    expect(cartSubtotal(lines)).toBe(28000 * 2 + 25000)
  })

  it('removes a line when quantity reaches zero', () => {
    const lines = changeQuantity(addToCart([], latte, 'a'), 'a', -1)
    expect(lines).toEqual([])
  })

  it('calculates change and never goes negative', () => {
    expect(calcChange(87000, 100000)).toBe(13000)
    expect(calcChange(87000, 50000)).toBe(0)
  })

  it('builds the order request with trimmed notes only', () => {
    const lines = [{ ...addToCart([], latte, 'a')[0], note: '  less ice ' }]
    const req = toOrderRequest(lines, 'DINE_IN', 'Budi')
    expect(req).toEqual({
      serviceType: 'DINE_IN',
      customerLabel: 'Budi',
      items: [{ productId: 'p1', quantity: 1, optionIds: ['o1'], note: 'less ice' }],
    })
  })
})

describe('quickCashAmounts', () => {
  it('suggests exact, 50k and 100k round-ups without duplicates', () => {
    expect(quickCashAmounts(87000)).toEqual([87000, 100000])
    expect(quickCashAmounts(100000)).toEqual([100000])
    expect(quickCashAmounts(20000)).toEqual([20000, 50000, 100000])
  })
})
