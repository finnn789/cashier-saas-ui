import type { FnbPosOrderRequest, FnbServiceType, FnbStaffOrderResponse } from '@/types/fnbOrder'
import type { Product } from '@/types/product'

export interface CartLine {
  lineId: string
  productId: string
  name: string
  /** Product price plus selected option extras. */
  unitPrice: number
  quantity: number
  optionIds: string[]
  optionNames: string[]
  note: string
}

export type NewCartLine = Omit<CartLine, 'lineId' | 'quantity' | 'note'>

/** Backend limits: 1..100 per line, 1..50 lines per order. */
export const MAX_QUANTITY = 100
export const MAX_ORDER_LINES = 50

const sameOptions = (a: string[], b: string[]) =>
  a.length === b.length && [...a].sort().join('|') === [...b].sort().join('|')

/** Same product + same options merges into one line; otherwise a new line. */
export function addToCart(lines: CartLine[], item: NewCartLine, lineId: string): CartLine[] {
  const hit = lines.find((l) => l.productId === item.productId && sameOptions(l.optionIds, item.optionIds))
  if (hit) return lines.map((l) => (l === hit ? { ...l, quantity: Math.min(MAX_QUANTITY, l.quantity + 1) } : l))
  return [...lines, { ...item, lineId, quantity: 1, note: '' }]
}

/** Quantity <= 0 removes the line; quantity never exceeds MAX_QUANTITY. */
export function changeQuantity(lines: CartLine[], lineId: string, delta: number): CartLine[] {
  return lines
    .map((l) => (l.lineId === lineId ? { ...l, quantity: Math.min(MAX_QUANTITY, l.quantity + delta) } : l))
    .filter((l) => l.quantity > 0)
}

export const cartSubtotal = (lines: CartLine[]) => lines.reduce((s, l) => s + l.unitPrice * l.quantity, 0)

export const cartCount = (lines: CartLine[]) => lines.reduce((s, l) => s + l.quantity, 0)

/**
 * Maps a held order back to cart lines. Products are matched by id in the loaded catalog; a line whose
 * product link is gone, is missing or unavailable (or has an option without id) is returned in `blocked`
 * by name so the caller can show it instead of dropping it.
 */
export function orderToCartLines(
  order: FnbStaffOrderResponse,
  products: Product[],
  newLineId: () => string,
): { lines: CartLine[]; blocked: string[] } {
  const lines: CartLine[] = []
  const blocked: string[] = []
  for (const item of order.items) {
    const product = item.productId ? products.find((p) => p.id === item.productId) : undefined
    const options = item.options ?? []
    if (!product || !product.isActive || options.some((o) => !o.optionId)) {
      blocked.push(item.productName)
      continue
    }
    lines.push({
      lineId: newLineId(),
      productId: product.id,
      name: product.name,
      unitPrice: product.price + options.reduce((s, o) => s + o.priceAdjustment, 0),
      quantity: item.quantity,
      optionIds: options.map((o) => o.optionId),
      optionNames: options.map((o) => o.name),
      note: item.note ?? '',
    })
  }
  return { lines, blocked }
}

/** Change due; never negative. */
export const calcChange = (total: number, tendered: number) => Math.max(0, tendered - total)

export function toOrderRequest(
  lines: CartLine[],
  serviceType: FnbServiceType,
  customerLabel?: string,
  orderNote?: string,
): FnbPosOrderRequest {
  const trimmedLabel = customerLabel?.trim()
  const trimmedNote = orderNote?.trim()
  return {
    serviceType,
    ...(trimmedLabel ? { customerLabel: trimmedLabel.slice(0, 80) } : {}),
    ...(trimmedNote ? { orderNote: trimmedNote.slice(0, 500) } : {}),
    items: lines.map((l) => ({
      productId: l.productId,
      quantity: Math.min(MAX_QUANTITY, Math.max(1, l.quantity)),
      optionIds: (l.optionIds || []).slice(0, 100),
      ...(l.note?.trim() ? { note: l.note.trim().slice(0, 500) } : {}),
    })),
  }
}

/** Exact amount plus round-ups to the next 50k/100k that cover the total. */
export function quickCashAmounts(total: number): number[] {
  const up = (step: number) => Math.ceil(total / step) * step
  return [...new Set([total, up(50000), up(100000)])]
}
