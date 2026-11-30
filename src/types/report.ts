import type { FnbOrderStatus, FnbBackendPaymentMethod } from './fnbOrder'

export interface FnbSalesSummaryResponse {
  subtotal: number
  netSales: number
  total: number
  amountCollected: number
  transactionCount: number
  averageTransaction: number
  discountAmount: number
  taxAmount: number
  serviceChargeAmount: number
  cancellationCount: number
  costOfGoodsSold: number
  grossProfit: number
  itemsWithoutCost: number
  refundCount: number
  refundAmount: number
}

export interface FnbSalesTransactionResponse {
  orderId: string
  orderNumber: string
  orderStatus: FnbOrderStatus
  paymentMethod: string
  methodLabel: string
  subtotal: number
  netSales: number
  total: number
  amountCollected: number
  discountAmount: number
  taxAmount: number
  serviceChargeAmount: number
  receiptNumber?: string
  /** ZonedDateTime with outlet offset */
  paidAt?: string
}

export interface FnbSalesProductResponse {
  productId: string
  productName: string
  quantity: number
  grossSales: number
  costOfGoodsSold: number
  grossProfit: number
  itemsWithoutCost: number
}

export interface FnbSalesPaymentBreakdownResponse {
  method: string
  methodLabel: string
  transactionCount: number
  netSales: number
  amountCollected: number
}

export interface FnbSalesHourlyResponse {
  hour: number
  transactionCount: number
  netSales: number
}

export interface FnbSalesCashierResponse {
  staffUserId: string
  fullName: string
  transactionCount: number
  netSales: number
  amountCollected: number
}

export interface FnbSalesShiftResponse {
  shiftId: string
  cashierName: string
  openedAt: string
  closedAt?: string | null
  status: string
  transactionCount: number
  netSales: number
}

export interface FnbSalesReportResponse {
  startDate?: string
  endDate?: string
  timeZone?: string
  summary: FnbSalesSummaryResponse
  transactions?: FnbSalesTransactionResponse[]
  topProducts?: FnbSalesProductResponse[]
  paymentBreakdown?: FnbSalesPaymentBreakdownResponse[]
  hourly?: FnbSalesHourlyResponse[]
  cashiers?: FnbSalesCashierResponse[]
  shifts?: FnbSalesShiftResponse[]
  page: number // 0-based
  size: number
  hasNext: boolean
}

export interface FnbSalesReportFilter {
  startDate?: string
  endDate?: string
  orderStatus?: FnbOrderStatus
  paymentMethod?: FnbBackendPaymentMethod
  page?: number // 0-based
  size?: number
  topProducts?: number
}

export interface FnbSalesCsvResponse {
  filename: string
  contentType: string
  content: string
}

// Consolidated sales (all outlets) — GET /merchant/reports/sales
export type FnbConsolidatedSalesFilter = Pick<
  FnbSalesReportFilter,
  'startDate' | 'endDate' | 'orderStatus' | 'paymentMethod'
>

export interface FnbConsolidatedOutletSales {
  outletId: string
  outletName: string
  timeZone: string
  summary: FnbSalesSummaryResponse
}

export interface FnbConsolidatedSalesResponse {
  /** null when the tenant has no outlets */
  startDate: string | null
  endDate: string | null
  totals: FnbSalesSummaryResponse
  outlets: FnbConsolidatedOutletSales[]
}

// Leakage (stock opname) — Pro only
export interface FnbStockCountListItem {
  stockCountId: string
  countedAt: string
  note?: string | null
  lineCount: number
  flaggedCount: number
  totalLoss: number
}

export interface FnbLeakageLine {
  inventoryItemId: string
  name: string
  unit: string
  periodStart: string
  periodEnd: string
  theoreticalUsage: number
  waste: number
  restock: number
  manualAdjustment: number
  previousQuantity: number
  countedQuantity: number
  shortage: number
  variancePct: number | null
  unitCost: number
  lossAmount: number
  flagged: boolean
}

export interface FnbLeakageReportResponse {
  stockCountId: string
  outletId: string
  countedAt: string
  note?: string | null
  totalLoss: number
  flaggedCount: number
  lines: FnbLeakageLine[]
}

export interface FnbConsolidatedLeakageOutlet {
  outletId: string
  outletName: string
  stockCountCount: number
  totalLoss: number
  flaggedCount: number
  /** top 10 flagged lines */
  lines: FnbLeakageLine[]
}

export interface FnbConsolidatedLeakageResponse {
  from: string
  to: string
  totalLoss: number
  outlets: FnbConsolidatedLeakageOutlet[]
}

export interface FnbConsolidatedLeakageFilter {
  from?: string
  to?: string
}

// Menu margin — Pro only
export type FnbMenuMarginStatus = 'BELOW_TARGET' | 'COST_UNKNOWN' | 'NO_RECIPE' | 'OK'

export interface FnbMenuMarginItem {
  productId: string
  name: string
  categoryName: string
  price: number
  hpp: number
  marginPct: number | null
  status: FnbMenuMarginStatus
  suggestedPrice: number | null
  missingCostItems: string[]
}

export interface FnbMenuMarginReportResponse {
  outletId: string
  outletName: string
  targetMarginPct: number
  belowTargetCount: number
  menus: FnbMenuMarginItem[]
}
