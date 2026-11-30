import type {
  FnbPosOrderRequest,
  FnbStaffOrderResponse,
  FnbOrderPageResponse,
  FnbPaymentRequest,
  FnbPaymentResponse,
  FnbReceiptResponse,
  FnbCancellationResponse,
  FnbRefundRequest,
  FnbRefundResponse,
  FnbPaymentLabel,
  FnbDiscountRequest,
  FnbDiscountResponse,
} from '@/types/fnbOrder'
import type {
  FnbCloseShiftRequest,
  FnbOpeningSuggestionResponse,
  FnbOpenShiftRequest,
  FnbShiftExpense,
  FnbShiftExpenseRequest,
  FnbShiftResponse,
} from '@/types/fnbShift'
import { INITIAL_MOCK_PRODUCTS } from '../mockData'

const FNB_ORDERS_STORAGE_KEY = 'cashier_saas_fnb_orders_mock'
const FNB_SHIFT_STORAGE_KEY = 'cashier_saas_fnb_shift_mock'

const MOCK_PAYMENT_LABELS: FnbPaymentLabel[] = [
  { id: 'label-qris', name: 'QRIS', active: true, displayOrder: 1 },
  { id: 'label-transfer', name: 'Transfer BCA', active: true, displayOrder: 2 },
  { id: 'label-debit', name: 'Debit EDC', active: true, displayOrder: 3 },
]

const INITIAL_MOCK_ORDERS: FnbStaffOrderResponse[] = [
  {
    orderId: 'fnb-ord-788640',
    orderNumber: 'POS-788640',
    source: 'POS',
    serviceType: 'DINE_IN',
    customerLabel: 'Kak Dimas',
    status: 'COMPLETED',
    paymentStatus: 'PAID',
    createdAt: new Date(Date.now() - 15 * 60000).toISOString(),
    subtotal: 60000,
    taxRate: 0,
    taxAmount: 0,
    serviceChargeRate: 0,
    serviceChargeAmount: 0,
    discountAmount: 0,
    total: 60000,
    paymentMethodName: 'POS Kasir • Mandiri QR',
    cashierName: 'Arif Prasetyo',
    referenceId: 'POS-788640D6169C46A59603',
    items: [
      {
        itemId: 'item-201',
        productName: 'Ayam Bakar',
        unitPrice: 35000,
        quantity: 1,
        lineTotal: 35000,
        note: 'Bumbu Kecap Pedas Manis',
      },
      {
        itemId: 'item-202',
        productName: 'Nasi Goreng Pedas Manis',
        unitPrice: 25000,
        quantity: 1,
        lineTotal: 25000,
        note: 'Level 2 + Telur Ceplok',
      },
    ],
  },
  {
    orderId: 'fnb-ord-788639',
    orderNumber: 'POS-788639',
    source: 'QR',
    serviceType: 'DINE_IN',
    customerLabel: 'Mbak Rini',
    status: 'COMPLETED',
    paymentStatus: 'PAID',
    createdAt: new Date(Date.now() - 35 * 60000).toISOString(),
    subtotal: 85000,
    taxRate: 0,
    taxAmount: 0,
    serviceChargeRate: 0,
    serviceChargeAmount: 0,
    discountAmount: 0,
    total: 85000,
    paymentMethodName: 'QRIS Meja Dinamis',
    cashierName: 'Self QR Order',
    referenceId: 'POS-788639A18B92348C1092',
    items: [
      {
        itemId: 'item-203',
        productName: 'Bebek Goreng Kremes',
        unitPrice: 55000,
        quantity: 1,
        lineTotal: 55000,
        note: 'Sambal bawang ekstra',
      },
      {
        itemId: 'item-204',
        productName: 'Es Teh Manis',
        unitPrice: 15000,
        quantity: 2,
        lineTotal: 30000,
        note: 'Gula terpisah',
      },
    ],
  },
  {
    orderId: 'fnb-ord-788638',
    orderNumber: 'POS-788638',
    source: 'POS',
    serviceType: 'TAKEAWAY',
    customerLabel: 'Bpk. Hendra',
    status: 'COMPLETED',
    paymentStatus: 'PAID',
    createdAt: new Date(Date.now() - 60 * 60000).toISOString(),
    subtotal: 38000,
    taxRate: 0,
    taxAmount: 0,
    serviceChargeRate: 0,
    serviceChargeAmount: 0,
    discountAmount: 0,
    total: 38000,
    paymentMethodName: 'Tunai Kasir (Uang Pas)',
    cashierName: 'Arif Prasetyo',
    referenceId: 'POS-788638B49C8231904721',
    items: [
      {
        itemId: 'item-205',
        productName: 'Nasi Bakar Cumi Spesial',
        unitPrice: 38000,
        quantity: 1,
        lineTotal: 38000,
        note: 'Bungkus daun pisang rapi',
      },
    ],
  },
  {
    orderId: 'fnb-ord-788637',
    orderNumber: 'POS-788637',
    source: 'POS',
    serviceType: 'DINE_IN',
    customerLabel: 'Kak Sarah',
    status: 'COMPLETED',
    paymentStatus: 'PAID',
    createdAt: new Date(Date.now() - 95 * 60000).toISOString(),
    subtotal: 45000,
    taxRate: 0,
    taxAmount: 0,
    serviceChargeRate: 0,
    serviceChargeAmount: 0,
    discountAmount: 0,
    total: 45000,
    paymentMethodName: 'POS Kasir • QRIS BCA',
    cashierName: 'Arif Prasetyo',
    referenceId: 'POS-788637C82D1948301928',
    items: [
      {
        itemId: 'item-206',
        productName: 'Kopi Susu Aren',
        unitPrice: 25000,
        quantity: 1,
        lineTotal: 25000,
        note: 'Less sugar',
      },
      {
        itemId: 'item-207',
        productName: 'Roti Bakar Keju',
        unitPrice: 20000,
        quantity: 1,
        lineTotal: 20000,
        note: 'Butter ekstra',
      },
    ],
  },
  {
    orderId: 'fnb-ord-788636',
    orderNumber: 'POS-788636',
    source: 'ONLINE',
    serviceType: 'TAKEAWAY',
    customerLabel: 'Mas Bagus (Kurir)',
    status: 'COMPLETED',
    paymentStatus: 'PAID',
    createdAt: new Date(Date.now() - 140 * 60000).toISOString(),
    subtotal: 112000,
    taxRate: 0,
    taxAmount: 0,
    serviceChargeRate: 0,
    serviceChargeAmount: 0,
    discountAmount: 0,
    total: 112000,
    paymentMethodName: 'Merchant Settled Auto',
    cashierName: 'Online Gateway',
    referenceId: 'POS-788636E8291048192847',
    items: [
      {
        itemId: 'item-208',
        productName: 'Ayam Goreng Lengkuas',
        unitPrice: 46000,
        quantity: 2,
        lineTotal: 92000,
        note: 'Paket Komplit',
      },
      {
        itemId: 'item-209',
        productName: 'Nasi Putih Pulen',
        unitPrice: 10000,
        quantity: 2,
        lineTotal: 20000,
      },
    ],
  },
  {
    orderId: 'fnb-ord-788635',
    orderNumber: 'POS-788635',
    source: 'POS',
    serviceType: 'DINE_IN',
    customerLabel: 'Bpk. Agus',
    status: 'CANCELLED',
    paymentStatus: 'REFUNDED',
    createdAt: new Date(Date.now() - 180 * 60000).toISOString(),
    subtotal: 75000,
    taxRate: 0,
    taxAmount: 0,
    serviceChargeRate: 0,
    serviceChargeAmount: 0,
    discountAmount: 0,
    total: 75000,
    paymentMethodName: 'Dibatalkan (Refund Tunai)',
    cashierName: 'Arif Prasetyo',
    referenceId: 'POS-788635F9281740192837',
    items: [
      {
        itemId: 'item-210',
        productName: 'Sop Iga Bakar',
        unitPrice: 60000,
        quantity: 1,
        lineTotal: 60000,
        note: 'Kuah bening gurih',
      },
      {
        itemId: 'item-211',
        productName: 'Es Jeruk Nipis',
        unitPrice: 15000,
        quantity: 1,
        lineTotal: 15000,
      },
    ],
  },
  {
    orderId: 'fnb-ord-788634',
    orderNumber: 'POS-788634',
    source: 'POS',
    serviceType: 'DINE_IN',
    customerLabel: 'Ibu Dewi',
    status: 'OPEN',
    paymentStatus: 'UNPAID',
    createdAt: new Date(Date.now() - 210 * 60000).toISOString(),
    subtotal: 48000,
    taxRate: 0,
    taxAmount: 0,
    serviceChargeRate: 0,
    serviceChargeAmount: 0,
    discountAmount: 0,
    total: 48000,
    paymentMethodName: 'Menunggu Pembayaran',
    cashierName: 'Arif Prasetyo',
    referenceId: 'POS-788634A9102938475819',
    items: [
      {
        itemId: 'item-212',
        productName: 'Rawon Surabaya Spesial',
        unitPrice: 48000,
        quantity: 1,
        lineTotal: 48000,
        note: 'Daging empuk + tauge pendek',
      },
    ],
  },
]

function getStoredOrders(): FnbStaffOrderResponse[] {
  try {
    const raw = localStorage.getItem(FNB_ORDERS_STORAGE_KEY)
    if (raw) return JSON.parse(raw)
  } catch {
    // fallback
  }
  return INITIAL_MOCK_ORDERS
}

function saveOrders(orders: FnbStaffOrderResponse[]) {
  try {
    localStorage.setItem(FNB_ORDERS_STORAGE_KEY, JSON.stringify(orders))
  } catch {
    // ignore
  }
}

/** The single open shift of the mock outlet, or null (mirrors the backend 404 on /current). */
function getStoredShift(): FnbShiftResponse | null {
  try {
    const raw = localStorage.getItem(FNB_SHIFT_STORAGE_KEY)
    if (raw) return JSON.parse(raw)
  } catch {
    // fallback
  }
  return null
}

function saveShift(shift: FnbShiftResponse | null) {
  try {
    if (shift) localStorage.setItem(FNB_SHIFT_STORAGE_KEY, JSON.stringify(shift))
    else localStorage.removeItem(FNB_SHIFT_STORAGE_KEY)
  } catch {
    // ignore
  }
}

function requireOpenShift(): FnbShiftResponse {
  const shift = getStoredShift()
  if (!shift) throw new Error('Buka shift terlebih dahulu sebelum menerima pembayaran.')
  return shift
}

const withOpenOrderCount = (shift: FnbShiftResponse): FnbShiftResponse => ({
  ...shift,
  openOrderCount: getStoredOrders().filter((o) => o.status === 'OPEN').length,
})

export const mockFnbOrderAdapter = {
  listPaymentLabels(): FnbPaymentLabel[] {
    return MOCK_PAYMENT_LABELS
  },

  getCurrentShift(): FnbShiftResponse | null {
    const shift = getStoredShift()
    return shift ? withOpenOrderCount(shift) : null
  },

  getOpeningSuggestion(): FnbOpeningSuggestionResponse {
    return { openingCash: 0, sourceShiftId: null }
  },

  openShift(request: FnbOpenShiftRequest): FnbShiftResponse {
    if (getStoredShift()) throw new Error('Shift sudah terbuka untuk outlet ini.')
    const shift: FnbShiftResponse = {
      id: `shift-${Date.now()}`,
      status: 'OPEN',
      userId: 'mock-user',
      fullName: 'Kasir',
      openingCash: request.openingCash,
      openedAt: new Date().toISOString(),
      expectedCash: request.openingCash,
      paymentCount: 0,
      totalsByMethod: [],
      cashIn: 0,
      cashRefunds: 0,
      expensesTotal: 0,
      expenses: [],
      openOrderCount: 0,
    }
    saveShift(shift)
    return withOpenOrderCount(shift)
  },

  recordShiftExpense(request: FnbShiftExpenseRequest): FnbShiftExpense {
    const shift = getStoredShift()
    if (!shift) throw new Error('Tidak ada shift yang sedang terbuka.')
    const expense: FnbShiftExpense = {
      id: `exp-${Date.now()}`,
      amount: request.amount,
      description: request.description,
      recordedAt: new Date().toISOString(),
      recordedBy: shift.fullName,
    }
    saveShift({
      ...shift,
      expenses: [...shift.expenses, expense],
      expensesTotal: shift.expensesTotal + request.amount,
      expectedCash: shift.expectedCash - request.amount,
    })
    return expense
  },

  closeShift(request: FnbCloseShiftRequest): FnbShiftResponse {
    const shift = getStoredShift()
    if (!shift) throw new Error('Tidak ada shift yang sedang terbuka.')
    const closed: FnbShiftResponse = {
      ...withOpenOrderCount(shift),
      status: 'CLOSED',
      closedAt: new Date().toISOString(),
      countedCash: request.countedCash,
      cashDifference: request.countedCash - shift.expectedCash,
      closingNote: request.note ?? null,
    }
    saveShift(null)
    return closed
  },

  listOrders(params: {
    status?: string
    paymentStatus?: string
    serviceType?: string
    source?: string
    search?: string
    page?: number
    size?: number
  }): FnbOrderPageResponse {
    let orders = getStoredOrders()
    if (params.paymentStatus) {
      orders = orders.filter((o) => o.paymentStatus === params.paymentStatus)
    }
    if (params.status) {
      orders = orders.filter((o) => o.status === params.status)
    }
    if (params.serviceType) {
      orders = orders.filter((o) => o.serviceType === params.serviceType)
    }
    if (params.source) {
      orders = orders.filter((o) => o.source === params.source)
    }
    if (params.search) {
      const q = params.search.toLowerCase()
      orders = orders.filter(
        (o) =>
          o.orderNumber.toLowerCase().includes(q) ||
          (o.customerLabel && o.customerLabel.toLowerCase().includes(q)) ||
          o.items.some((i) => i.productName.toLowerCase().includes(q)),
      )
    }
    return {
      orders,
      page: params.page || 0,
      size: params.size || orders.length,
      hasNext: false,
    }
  },

  getOrderDetail(orderId: string): FnbStaffOrderResponse {
    const orders = getStoredOrders()
    const found = orders.find((o) => o.orderId === orderId)
    if (!found) {
      throw new Error('Pesanan F&B tidak ditemukan')
    }
    return found
  },

  createOrder(request: FnbPosOrderRequest): FnbStaffOrderResponse {
    const orders = getStoredOrders()
    const randNum = Math.floor(1000 + Math.random() * 9000)
    const orderId = `fnb-ord-${Date.now()}`
    const orderNumber = `POS-${randNum}`

    const items = request.items.map((it, idx) => {
      const prod = INITIAL_MOCK_PRODUCTS.find((p) => p.id === it.productId)
      const unitPrice = prod ? prod.price : 25000
      const productName = prod ? prod.name : `Menu Item #${idx + 1}`
      return {
        itemId: `item-${Date.now()}-${idx}`,
        productId: it.productId,
        productName,
        unitPrice,
        quantity: it.quantity,
        lineTotal: unitPrice * it.quantity,
        note: it.note,
      }
    })

    const subtotal = items.reduce((sum, it) => sum + it.lineTotal, 0)
    const taxAmount = Math.round(subtotal * 0.1)
    const total = subtotal + taxAmount

    const newOrder: FnbStaffOrderResponse = {
      orderId,
      orderNumber,
      source: 'POS',
      serviceType: request.serviceType,
      customerLabel: request.customerLabel || 'Pelanggan Kasir',
      status: 'OPEN',
      paymentStatus: 'UNPAID',
      createdAt: new Date().toISOString(),
      subtotal,
      taxRate: 0.1,
      taxAmount,
      serviceChargeRate: 0,
      serviceChargeAmount: 0,
      discountAmount: 0,
      total,
      items,
    }

    const updated = [newOrder, ...orders]
    saveOrders(updated)
    return newOrder
  },

  replaceOrderItems(orderId: string, payload: FnbPosOrderRequest): FnbStaffOrderResponse {
    const orders = getStoredOrders()
    const orderIdx = orders.findIndex((o) => o.orderId === orderId)
    if (orderIdx === -1) {
      throw new Error('Pesanan F&B tidak ditemukan')
    }

    const order = orders[orderIdx]
    if (order.status !== 'OPEN' || order.paymentStatus !== 'UNPAID') {
      throw new Error('Hanya pesanan berstatus OPEN dan UNPAID yang dapat diubah itemnya')
    }

    const newItems = payload.items.map((it, idx) => {
      const prod = INITIAL_MOCK_PRODUCTS.find((p) => p.id === it.productId)
      const unitPrice = prod ? prod.price : 25000
      const productName = prod ? prod.name : `Menu Item #${idx + 1}`
      return {
        itemId: `item-${Date.now()}-${idx}`,
        productId: it.productId,
        productName,
        unitPrice,
        quantity: it.quantity,
        lineTotal: unitPrice * it.quantity,
        note: it.note,
      }
    })

    const subtotal = newItems.reduce((sum, it) => sum + it.lineTotal, 0)
    const taxAmount = Math.round(subtotal * (order.taxRate || 0.1))
    const total = subtotal + taxAmount - (order.discountAmount || 0) + (order.serviceChargeAmount || 0)

    const updatedOrder: FnbStaffOrderResponse = {
      ...order,
      serviceType: payload.serviceType || order.serviceType,
      customerLabel: payload.customerLabel || order.customerLabel,
      items: newItems,
      subtotal,
      taxAmount,
      total,
    }

    orders[orderIdx] = updatedOrder
    saveOrders(orders)
    return updatedOrder
  },

  payOrder(orderId: string, request: FnbPaymentRequest): FnbPaymentResponse {
    const orders = getStoredOrders()
    const orderIdx = orders.findIndex((o) => o.orderId === orderId)
    if (orderIdx === -1) {
      throw new Error('Pesanan F&B tidak ditemukan untuk pembayaran')
    }

    // Same rules as FnbPaymentService: an open shift is required and non-cash needs an active label.
    const shift = requireOpenShift()
    const label = MOCK_PAYMENT_LABELS.find((l) => l.id === request.labelId)
    if (request.method === 'MANUAL_NON_CASH' && !label) {
      throw new Error('Pilih label pembayaran non-tunai.')
    }

    const order = orders[orderIdx]
    order.paymentStatus = 'PAID'
    order.status = 'COMPLETED'
    orders[orderIdx] = order
    saveOrders(orders)

    const amountPaid = Number(request.amountTendered) || order.total
    const changeAmount = Math.max(0, amountPaid - order.total)
    const receiptNumber = `R-${Date.now().toString().substring(4)}`
    const methodLabel = label?.name

    const isCash = request.method === 'CASH'
    const totalLabel = methodLabel ?? 'Tunai'
    const row = shift.totalsByMethod.find((m) => m.methodLabel === totalLabel)
    saveShift({
      ...shift,
      paymentCount: shift.paymentCount + 1,
      cashIn: isCash ? shift.cashIn + order.total : shift.cashIn,
      expectedCash: isCash ? shift.expectedCash + order.total : shift.expectedCash,
      totalsByMethod: row
        ? shift.totalsByMethod.map((m) =>
            m === row ? { ...m, count: m.count + 1, amount: m.amount + order.total } : m,
          )
        : [
            ...shift.totalsByMethod,
            { method: request.method, methodLabel: totalLabel, count: 1, amount: order.total },
          ],
    })

    return {
      orderId,
      method: request.method,
      methodLabel,
      amountPaid,
      changeAmount,
      receiptNumber,
      paidAt: new Date().toISOString(),
      stockWarnings: [
        'Susu Segar UHT: sisa 800 ml (menipis)',
        'Oat Milk Barista: sisa -20 ml (minus)',
      ],
    }
  },

  refundOrder(orderId: string, request: FnbRefundRequest): FnbRefundResponse {
    const orders = getStoredOrders()
    const order = orders.find((o) => o.orderId === orderId)
    if (!order) {
      throw new Error('Pesanan F&B tidak ditemukan untuk refund')
    }

    order.paymentStatus = 'REFUNDED'
    saveOrders(orders)

    return {
      orderId,
      orderNumber: order.orderNumber,
      paymentStatus: 'REFUNDED',
      amount: order.total,
      method: 'CASH',
      reason: request.reason,
      refundedAt: new Date().toISOString(),
      refundedBy: 'Kasir',
      stockWarnings: [],
    }
  },

  grantDiscount(orderId: string, request: FnbDiscountRequest): FnbDiscountResponse {
    const orders = getStoredOrders()
    const order = orders.find((o) => o.orderId === orderId)
    if (!order) {
      throw new Error('Pesanan F&B tidak ditemukan')
    }
    if (order.discountAmount > 0) {
      throw new Error('Diskon pesanan sudah ditetapkan.')
    }
    const amount = request.type === 'PERCENTAGE' ? Math.round((order.subtotal * request.value) / 100) : request.value
    order.discountAmount = amount
    order.total = Math.max(0, order.total - amount)
    saveOrders(orders)
    return { orderId, type: request.type, value: request.value, amount, total: order.total, reason: request.reason }
  },

  cancelOrder(orderId: string, reason: string): FnbCancellationResponse {
    const orders = getStoredOrders()
    const orderIdx = orders.findIndex((o) => o.orderId === orderId)
    if (orderIdx === -1) {
      throw new Error('Pesanan F&B tidak ditemukan untuk dibatalkan')
    }

    const order = orders[orderIdx]
    order.status = 'CANCELLED'
    orders[orderIdx] = order
    saveOrders(orders)

    return {
      orderId,
      orderNumber: order.orderNumber,
      status: 'CANCELLED',
      paymentStatus: order.paymentStatus,
      reason,
    }
  },

  getReceipt(orderId: string): FnbReceiptResponse {
    const order = this.getOrderDetail(orderId)
    return {
      receiptNumber: `R-${order.orderNumber.replace(/\D/g, '')}`,
      orderNumber: order.orderNumber,
      merchantName: 'KedaiMbo Central',
      outletName: 'KedaiMbo Outlet Utama',
      currency: 'IDR',
      timeZone: 'Asia/Jakarta',
      paidAt: new Date().toISOString(),
      items: order.items.map((i) => ({
        productName: i.productName,
        quantity: i.quantity,
        unitPrice: i.unitPrice,
        totalPrice: i.lineTotal,
        note: i.note,
      })),
      subtotal: order.subtotal,
      discountAmount: order.discountAmount,
      taxAmount: order.taxAmount,
      serviceChargeAmount: order.serviceChargeAmount,
      total: order.total,
      method: 'CASH',
      tendered: order.total,
      changeAmount: 0,
      receivedBy: 'Kasir KedaiMbo',
    }
  },
}
