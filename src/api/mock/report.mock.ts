import type {
  FnbSalesReportFilter,
  FnbSalesReportResponse,
  FnbSalesSummaryResponse,
  FnbSalesCsvResponse,
  FnbConsolidatedSalesResponse,
  FnbStockCountListItem,
  FnbLeakageLine,
  FnbLeakageReportResponse,
  FnbConsolidatedLeakageResponse,
  FnbMenuMarginReportResponse,
} from '@/types/report'

// Mock data shaped like the backend contract (apiMode === 'mock' only).
const summary: FnbSalesSummaryResponse = {
  subtotal: 1250000,
  netSales: 1180000,
  total: 1180000,
  amountCollected: 1180000,
  transactionCount: 40,
  averageTransaction: 29500,
  discountAmount: 70000,
  taxAmount: 0,
  serviceChargeAmount: 0,
  costOfGoodsSold: 420000,
  grossProfit: 760000,
  itemsWithoutCost: 2,
  refundCount: 1,
  refundAmount: 30000,
  cancellationCount: 3,
}

const leakageLines: FnbLeakageLine[] = [
  {
    inventoryItemId: 'inv-1',
    name: 'Susu UHT',
    unit: 'liter',
    periodStart: '2026-11-01T00:00:00+07:00',
    periodEnd: '2026-11-15T20:00:00+07:00',
    theoreticalUsage: 20,
    waste: 1,
    restock: 30,
    manualAdjustment: 0,
    previousQuantity: 12,
    countedQuantity: 19,
    shortage: 2,
    variancePct: 10,
    unitCost: 18000,
    lossAmount: 36000,
    flagged: true,
  },
  {
    inventoryItemId: 'inv-2',
    name: 'Biji Kopi',
    unit: 'kg',
    periodStart: '2026-11-01T00:00:00+07:00',
    periodEnd: '2026-11-15T20:00:00+07:00',
    theoreticalUsage: 8,
    waste: 0,
    restock: 10,
    manualAdjustment: 0,
    previousQuantity: 4,
    countedQuantity: 6,
    shortage: 0,
    variancePct: null,
    unitCost: 120000,
    lossAmount: 0,
    flagged: false,
  },
]

export const mockReportAdapter = {
  async getSales(filter: FnbSalesReportFilter): Promise<FnbSalesReportResponse> {
    return {
      startDate: filter.startDate ?? '2026-11-15',
      endDate: filter.endDate ?? '2026-11-15',
      timeZone: 'Asia/Jakarta',
      summary,
      transactions: [
        {
          orderId: 'ord-1',
          orderNumber: 'A-0001',
          orderStatus: 'COMPLETED',
          paymentMethod: 'CASH',
          methodLabel: 'Tunai',
          subtotal: 30000,
          netSales: 30000,
          total: 30000,
          amountCollected: 30000,
          discountAmount: 0,
          taxAmount: 0,
          serviceChargeAmount: 0,
          receiptNumber: 'R-0001',
          paidAt: '2026-11-15T12:10:00+07:00',
        },
      ],
      topProducts: [
        {
          productId: 'prd-1',
          productName: 'Kopi Susu',
          quantity: 25,
          grossSales: 500000,
          costOfGoodsSold: 150000,
          grossProfit: 350000,
          itemsWithoutCost: 0,
        },
      ],
      paymentBreakdown: [
        { method: 'CASH', methodLabel: 'Tunai', transactionCount: 40, netSales: 1180000, amountCollected: 1180000 },
      ],
      hourly: [{ hour: 12, transactionCount: 10, netSales: 300000 }],
      cashiers: [
        { staffUserId: 'usr-1', fullName: 'Kasir Demo', transactionCount: 40, netSales: 1180000, amountCollected: 1180000 },
      ],
      shifts: [
        {
          shiftId: 'shf-1',
          cashierName: 'Kasir Demo',
          openedAt: '2026-11-15T08:00:00+07:00',
          closedAt: null,
          status: 'OPEN',
          transactionCount: 40,
          netSales: 1180000,
        },
      ],
      page: filter.page ?? 0,
      size: filter.size ?? 20,
      hasNext: false,
    }
  },

  async downloadCsv(): Promise<FnbSalesCsvResponse> {
    return {
      filename: 'sales-report-mock.csv',
      contentType: 'text/csv;charset=utf-8',
      content: 'orderNumber,total\nA-0001,30000\n',
    }
  },

  async getConsolidatedSales(): Promise<FnbConsolidatedSalesResponse> {
    return {
      startDate: '2026-11-15',
      endDate: '2026-11-15',
      totals: summary,
      outlets: [{ outletId: 'out-1', outletName: 'Outlet Demo', timeZone: 'Asia/Jakarta', summary }],
    }
  },

  async getStockCounts(): Promise<FnbStockCountListItem[]> {
    return [{ stockCountId: 'sc-1', countedAt: '2026-11-15T20:00:00+07:00', note: null, lineCount: 2, flaggedCount: 1, totalLoss: 36000 }]
  },

  async getLeakage(): Promise<FnbLeakageReportResponse> {
    return {
      stockCountId: 'sc-1',
      outletId: 'out-1',
      countedAt: '2026-11-15T20:00:00+07:00',
      note: null,
      totalLoss: 36000,
      flaggedCount: 1,
      lines: leakageLines,
    }
  },

  async getConsolidatedLeakage(): Promise<FnbConsolidatedLeakageResponse> {
    return {
      from: '2026-10-17',
      to: '2026-11-15',
      totalLoss: 36000,
      outlets: [
        {
          outletId: 'out-1',
          outletName: 'Outlet Demo',
          stockCountCount: 1,
          totalLoss: 36000,
          flaggedCount: 1,
          lines: leakageLines.filter((l) => l.flagged),
        },
      ],
    }
  },

  async getMenuMargins(belowTargetOnly: boolean): Promise<FnbMenuMarginReportResponse> {
    const menus: FnbMenuMarginReportResponse['menus'] = [
      {
        productId: 'prd-1',
        name: 'Kopi Susu',
        categoryName: 'Minuman',
        price: 20000,
        hpp: 14000,
        marginPct: 30,
        status: 'BELOW_TARGET',
        suggestedPrice: 24000,
        missingCostItems: [],
      },
      {
        productId: 'prd-2',
        name: 'Roti Bakar',
        categoryName: 'Makanan',
        price: 15000,
        hpp: 5000,
        marginPct: 66.7,
        status: 'OK',
        suggestedPrice: null,
        missingCostItems: [],
      },
    ]
    return {
      outletId: 'out-1',
      outletName: 'Outlet Demo',
      targetMarginPct: 60,
      belowTargetCount: 1,
      menus: belowTargetOnly ? menus.filter((m) => m.status === 'BELOW_TARGET') : menus,
    }
  },
}
