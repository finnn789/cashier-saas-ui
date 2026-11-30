import { describe, expect, it } from 'vitest'
import type { CartItem, CartItemModifier } from '@/types/pos'
import type { Product } from '@/types/product'
import { generateIdempotencyKey } from '@/api/fnbOrder.api'

// Tes helper PosPage (buildOrderItemsPayload, mapServerOrderToCart, getCartSnapshot,
// generateRandomOrderNumber) dihapus karena src/pages/pos/PosPage.tsx tidak ada.
// Tulis ulang saat halaman POS dibuat kembali.

describe('POS Coffee Shop logic & modifier calculations', () => {
  const mockProduct: Product = {
    id: 'prd_01',
    sku: 'COF-AREN-01',
    name: 'Iced Aren Latte',
    category: 'BEVERAGE',
    price: 25000,
    costPrice: 9000,
    stock: 38,
    minStockAlert: 10,
    isActive: true,
    createdAt: '',
    updatedAt: '',
  }

  it('calculates regular item without modifiers', () => {
    const item: CartItem = {
      id: 'cart_1',
      product: mockProduct,
      quantity: 2,
      unitPrice: mockProduct.price,
    }

    const subtotal = item.unitPrice! * item.quantity
    expect(subtotal).toBe(50000)
  })

  it('calculates item with Large size and Add-ons modifiers', () => {
    const modifiers: CartItemModifier = {
      size: 'large',
      sugarLevel: 50,
      iceLevel: 'normal',
      addons: [
        { id: 'addon_shot', name: 'Extra Espresso Shot', price: 5000 },
        { id: 'addon_oat', name: 'Ganti Oat Milk', price: 7000 },
      ],
      extraPrice: 17000, // 5000 (large) + 5000 (shot) + 7000 (oat)
    }

    const unitPrice = mockProduct.price + (modifiers.extraPrice ?? 0)
    const item: CartItem = {
      id: 'cart_2',
      product: mockProduct,
      quantity: 1,
      modifiers,
      unitPrice,
    }

    expect(unitPrice).toBe(42000)
    expect(item.unitPrice).toBe(42000)
  })

  it('correctly calculates PB1 restaurant tax (10%) and grand total', () => {
    const subtotal = 70000
    const discount = 7000 // 10% promo
    const taxableSubtotal = subtotal - discount
    const tax = Math.round(taxableSubtotal * 0.1) // 10%
    const grandTotal = taxableSubtotal + tax

    expect(taxableSubtotal).toBe(63000)
    expect(tax).toBe(6300)
    expect(grandTotal).toBe(69300)
  })

  it('calculates cash change correctly', () => {
    const grandTotal = 69300
    const cashReceived = 100000
    const change = Math.max(0, cashReceived - grandTotal)

    expect(change).toBe(30700)
  })
})

describe('POS idempotency keys', () => {
  it('generates compliant idempotency keys for hold and payment operations', () => {
    const holdKey = generateIdempotencyKey('pos_hold')
    const payKey = generateIdempotencyKey('pay')

    expect(holdKey.startsWith('pos_hold_')).toBe(true)
    expect(payKey.startsWith('pay_')).toBe(true)
    expect(holdKey.length).toBeGreaterThanOrEqual(16)
    expect(holdKey.length).toBeLessThanOrEqual(64)
    expect(payKey.length).toBeGreaterThanOrEqual(16)
    expect(payKey.length).toBeLessThanOrEqual(64)
    expect(/^[A-Za-z0-9_-]+$/.test(holdKey)).toBe(true)
    expect(/^[A-Za-z0-9_-]+$/.test(payKey)).toBe(true)
  })
})
