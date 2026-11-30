export interface PurchaseLineRequest {
  inventoryItemId: string
  quantity: number
  unitCost: number
}

export interface PurchaseRequest {
  idempotencyKey: string // 1..128 chars
  supplierName?: string // max 120
  purchasedOn: string // YYYY-MM-DD, not in the future
  note?: string // max 500
  lines: PurchaseLineRequest[] // 1..50, no duplicate items
}

export interface PurchaseLineResponse {
  inventoryItemId: string
  name: string
  unit: string
  quantity: number
  unitCost: number
  lineTotal: number
  movementId: string
}

export interface PurchaseResponse {
  purchaseId: string
  supplierName?: string
  purchasedOn: string
  note?: string
  total: number
  createdAt: string
  actorName?: string
  lines: PurchaseLineResponse[]
  /** POST only; absent on GET and replay. */
  marginWarnings?: string[]
}

export interface PurchaseSummary {
  purchaseId: string
  supplierName?: string
  purchasedOn: string
  total: number
  lineCount: number
  createdAt: string
  actorName?: string
}

/** Client-side PREVIEW of a line total (HALF_UP to 2 dp); the saved total always comes from the server. */
export function previewLineTotal(quantity: number, unitCost: number): number {
  return Math.round(quantity * unitCost * 100) / 100
}
