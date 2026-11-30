import type { CheckoutPayload, TransactionReceipt } from '@/types/pos'
import type { Product } from '@/types/product'

const TRANSACTIONS_STORAGE_KEY = 'cashier_saas_transactions_mock'
const PRODUCTS_STORAGE_KEY = 'cashier_saas_products_mock'

const DEFAULT_INITIAL_TRANSACTIONS: TransactionReceipt[] = [
  {
    id: 'trx-1025',
    invoiceNumber: 'INV/20261008/KMB/1025',
    items: [
      {
        product: {
          id: 'prd_01',
          name: 'Kopi Susu Gula Aren',
          price: 20000,
          category: 'BEVERAGE',
          sku: 'COF-AREN',
          stock: 50,
          costPrice: 8000,
          minStockAlert: 10,
          isActive: true,
          createdAt: '',
          updatedAt: '',
        },
        quantity: 2,
      },
      {
        product: {
          id: 'prd_04',
          name: 'Butter Croissant Premium',
          price: 24000,
          category: 'SNACK',
          sku: 'FOD-CRS',
          stock: 12,
          costPrice: 11000,
          minStockAlert: 5,
          isActive: true,
          createdAt: '',
          updatedAt: '',
        },
        quantity: 1,
      },
    ],
    paymentMethod: 'QRIS',
    subtotal: 64000,
    tax: 6400,
    total: 70400,
    createdAt: new Date(Date.now() - 15 * 60000).toISOString(),
    cashierName: 'Barista #1',
  },
  {
    id: 'trx-1024',
    invoiceNumber: 'INV/20261008/KMB/1024',
    items: [
      {
        product: {
          id: 'prd_02',
          name: 'Caramel Macchiato Ice',
          price: 32000,
          category: 'BEVERAGE',
          sku: 'COF-CAR',
          stock: 40,
          costPrice: 14000,
          minStockAlert: 10,
          isActive: true,
          createdAt: '',
          updatedAt: '',
        },
        quantity: 1,
      },
    ],
    paymentMethod: 'QRIS',
    subtotal: 32000,
    tax: 3200,
    total: 35200,
    createdAt: new Date(Date.now() - 32 * 60000).toISOString(),
    cashierName: 'Barista #1',
  },
  {
    id: 'trx-1023',
    invoiceNumber: 'INV/20261008/KMB/1023',
    items: [
      {
        product: {
          id: 'prd_03',
          name: 'Cappuccino Hot (Oat Milk)',
          price: 35000,
          category: 'BEVERAGE',
          sku: 'COF-CAP',
          stock: 35,
          costPrice: 16000,
          minStockAlert: 10,
          isActive: true,
          createdAt: '',
          updatedAt: '',
        },
        quantity: 2,
      },
    ],
    paymentMethod: 'CASH',
    subtotal: 70000,
    tax: 7000,
    total: 77000,
    cashReceived: 100000,
    change: 23000,
    createdAt: new Date(Date.now() - 55 * 60000).toISOString(),
    cashierName: 'Barista #1',
  },
  {
    id: 'trx-1022',
    invoiceNumber: 'INV/20261008/KMB/1022',
    items: [
      {
        product: {
          id: 'prd_01',
          name: 'Espresso Single Shot',
          price: 18000,
          category: 'BEVERAGE',
          sku: 'COF-ESP',
          stock: 60,
          costPrice: 7000,
          minStockAlert: 10,
          isActive: true,
          createdAt: '',
          updatedAt: '',
        },
        quantity: 1,
      },
    ],
    paymentMethod: 'DEBIT',
    subtotal: 18000,
    tax: 1800,
    total: 19800,
    createdAt: new Date(Date.now() - 78 * 60000).toISOString(),
    cashierName: 'Barista #1',
  },
]

function getStoredTransactions(): TransactionReceipt[] {
  try {
    const raw = localStorage.getItem(TRANSACTIONS_STORAGE_KEY)
    if (!raw) {
      localStorage.setItem(TRANSACTIONS_STORAGE_KEY, JSON.stringify(DEFAULT_INITIAL_TRANSACTIONS))
      return DEFAULT_INITIAL_TRANSACTIONS
    }
    return JSON.parse(raw)
  } catch {
    return DEFAULT_INITIAL_TRANSACTIONS
  }
}

export const mockTransactionAdapter = {
  async getRecentTransactions(): Promise<TransactionReceipt[]> {
    await new Promise((resolve) => setTimeout(resolve, 50))
    return getStoredTransactions()
  },

  async checkout(payload: CheckoutPayload): Promise<TransactionReceipt> {
    await new Promise((resolve) => setTimeout(resolve, 50))

    const productsRaw = localStorage.getItem(PRODUCTS_STORAGE_KEY)
    const products: Product[] = productsRaw ? JSON.parse(productsRaw) : []

    const receiptItems = payload.items.map((item) => {
      const matched = products.find((p) => p.id === item.productId)
      if (matched) {
        matched.stock = Math.max(0, matched.stock - item.quantity)
      }
      return {
        product: matched || {
          id: item.productId,
          sku: 'N/A',
          name: 'Item',
          category: 'FOOD' as const,
          price: item.price,
          costPrice: 0,
          stock: 0,
          minStockAlert: 0,
          isActive: true,
          createdAt: '',
          updatedAt: '',
        },
        quantity: item.quantity,
        notes: item.notes,
      }
    })

    localStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(products))

    const subtotal = payload.items.reduce((sum, item) => sum + item.price * item.quantity, 0)
    const tax = Math.round(subtotal * 0.1)
    const total = subtotal + tax

    const receipt: TransactionReceipt = {
      id: 'trx_' + Math.random().toString(36).substring(2, 9),
      invoiceNumber: `INV-${new Date().getFullYear()}${String(new Date().getMonth() + 1).padStart(2, '0')}-${Math.floor(1000 + Math.random() * 9000)}`,
      items: receiptItems,
      paymentMethod: payload.paymentMethod,
      subtotal,
      tax,
      total,
      cashReceived: payload.cashReceived,
      change: payload.cashReceived ? Math.max(0, payload.cashReceived - total) : 0,
      createdAt: new Date().toISOString(),
      cashierName: payload.customerName || 'Kasir Toko',
    }

    const existingTrx = getStoredTransactions()
    localStorage.setItem(TRANSACTIONS_STORAGE_KEY, JSON.stringify([receipt, ...existingTrx]))

    return receipt
  },
}
