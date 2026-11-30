import type { Product } from './product'
export * from './fnbOrder'

export interface CartItemModifier {
  size?: 'regular' | 'large'
  sugarLevel?: number
  iceLevel?: 'normal' | 'less' | 'none'
  addons?: {
    id: string
    name: string
    price: number
  }[]
  extraPrice?: number
  specialNotes?: string
  optionIds?: string[]
}

export interface CartItem {
  id?: string
  product: Product
  quantity: number
  notes?: string
  modifiers?: CartItemModifier
  unitPrice?: number
}

export type PaymentMethod = 'CASH' | 'QRIS' | 'DEBIT' | 'CREDIT_CARD'

export interface TransactionSummary {
  subtotal: number
  tax: number
  discount: number
  total: number
}

export interface CheckoutPayload {
  items: {
    productId: string
    quantity: number
    price: number
    notes?: string
    optionIds?: string[]
  }[]
  paymentMethod: PaymentMethod
  cashReceived?: number
  customerName?: string
  serviceType?: 'DINE_IN' | 'TAKEAWAY'
}

export interface TransactionReceipt {
  id: string
  invoiceNumber: string
  orderNumber?: string
  receiptNumber?: string
  orderId?: string
  items: CartItem[]
  paymentMethod: PaymentMethod
  subtotal: number
  tax: number
  serviceCharge?: number
  discount?: number
  total: number
  cashReceived?: number
  change?: number
  createdAt: string
  cashierName: string
  receiptHtml?: string
  stockWarnings?: string[]
}

