export type FnbServiceType = 'DINE_IN' | 'TAKEAWAY'

export type FnbOrderStatus =
  | 'OPEN'
  | 'COMPLETED'
  | 'CANCELLED'

export type FnbPaymentStatus = 'UNPAID' | 'PAID' | 'REFUNDED'

export type FnbOrderSource = 'POS' | 'QR'

/**
 * Backend PaymentMethod enum.
 * Only CASH and MANUAL_NON_CASH exist on backend.
 * QRIS, Transfer, Debit, etc. are payment labels (send labelId, display methodLabel).
 */
export type FnbBackendPaymentMethod = 'CASH' | 'MANUAL_NON_CASH'

export interface FnbPosOrderItem {
  productId: string
  quantity: number // 1..100
  note?: string // max 500
  optionIds: string[] // required (may be empty), max 100
}

export interface FnbPosOrderRequest {
  serviceType: FnbServiceType
  customerLabel?: string // optional max 80
  orderNote?: string // optional max 500
  items: FnbPosOrderItem[] // 1..50
}

export interface FnbStaffOrderOptionResponse {
  optionId: string
  name: string
  priceAdjustment: number
  /** @deprecated Backend field is `name`. Kept for safe UI transition. */
  optionName?: string
  /** @deprecated Backend field is `priceAdjustment`. Kept for safe UI transition. */
  extraPrice?: number
}

export interface FnbStaffOrderItemResponse {
  itemId: string
  /** Absent only for legacy rows whose product link is gone. */
  productId?: string
  productName: string
  unitPrice: number
  quantity: number
  lineTotal: number
  note?: string
  options?: FnbStaffOrderOptionResponse[]
}

export interface FnbStaffOrderResponse {
  orderId: string
  /** Format: 'POS-' + 20 hex chars. Do not parse. */
  orderNumber: string
  source: FnbOrderSource | string
  serviceType: FnbServiceType
  customerLabel?: string
  orderNote?: string
  status: FnbOrderStatus
  paymentStatus: FnbPaymentStatus
  /** Instant UTC timestamp (ISO-8601 with Z) */
  createdAt: string
  subtotal: number
  taxRate: number
  taxAmount: number
  serviceChargeRate: number
  serviceChargeAmount: number
  discountAmount: number
  total: number
  items: FnbStaffOrderItemResponse[]
  cashierName?: string
  methodLabel?: string
  receiptNumber?: string
  paymentMethodName?: string
  referenceId?: string
}

export interface FnbOrderPageResponse {
  orders: FnbStaffOrderResponse[]
  page: number
  size: number
  hasNext: boolean
}

export interface FnbOrderFilterParams {
  page?: number
  size?: number
  status?: FnbOrderStatus
  paymentStatus?: FnbPaymentStatus
  serviceType?: string
  source?: FnbOrderSource | string
  search?: string
}

export interface FnbPaymentRequest {
  method: FnbBackendPaymentMethod
  amountTendered: number // >= 0, 2 decimals
  idempotencyKey: string // 1..128 chars, permanent DB unique key per tenant
  labelId?: string // required if method === 'MANUAL_NON_CASH'
}

/** Active non-cash payment label of the outlet (QRIS, Transfer, ...). */
export interface FnbPaymentLabel {
  id: string
  name: string
  active: boolean
  displayOrder: number
}

export interface FnbPaymentResponse {
  orderId: string
  method: FnbBackendPaymentMethod | string
  methodLabel?: string
  amountPaid: number
  changeAmount: number
  /** Format: 'INV-yyyyMMdd-NNNN'. Do not parse. */
  receiptNumber: string
  /** Instant UTC timestamp (ISO-8601 with Z) */
  paidAt: string
  stockWarnings?: string[]
}

export interface FnbRefundRequest {
  reason: string // max 500
}

export interface FnbRefundResponse {
  orderId: string
  orderNumber: string
  paymentStatus: FnbPaymentStatus
  amount: number
  method: FnbBackendPaymentMethod | string
  reason: string
  refundedAt: string
  refundedBy: string
  stockWarnings?: string[]
}

export interface FnbReceiptItemResponse {
  productName: string
  quantity: number
  unitPrice: number
  totalPrice: number
  note?: string
}

export interface FnbReceiptResponse {
  receiptNumber: string
  orderNumber: string
  merchantName: string
  outletName: string
  outletAddress?: string
  outletPhone?: string
  currency: string
  timeZone: string
  paidAt: string
  items: FnbReceiptItemResponse[]
  subtotal: number
  discountAmount: number
  taxAmount: number
  serviceChargeAmount: number
  total: number
  method: string
  tendered: number
  changeAmount: number
  receivedBy: string
  simulatedPayment?: boolean
  provider?: string
  providerReference?: string
  html?: string
}

export interface FnbCancelOrderRequest {
  reason: string
}

export interface FnbCancellationResponse {
  orderId: string
  orderNumber: string
  status: FnbOrderStatus
  paymentStatus: FnbPaymentStatus
  reason?: string
}

export interface FnbMockPaymentResolutionRequest {
  outcome: 'SUCCEEDED' | 'FAILED'
}

export type FnbDiscountType = 'NOMINAL' | 'PERCENTAGE'

export interface FnbDiscountRequest {
  type: FnbDiscountType
  value: number
  reason: string
}

export interface FnbDiscountResponse {
  orderId: string
  type: FnbDiscountType
  value: number
  amount: number
  total: number
  reason: string
}
