export type FnbShiftStatus = 'OPEN' | 'CLOSED'

export interface FnbShiftMethodTotal {
  method: string
  methodLabel: string
  count: number
  amount: number
}

export interface FnbShiftExpense {
  id: string
  amount: number
  description: string // 1..200
  /** Instant UTC timestamp (ISO-8601 with Z) */
  recordedAt: string
  recordedBy: string
}

export interface FnbShiftResponse {
  id: string
  status: FnbShiftStatus
  userId: string
  fullName: string
  openingCash: number
  openedAt: string
  closedAt?: string | null
  expectedCash: number
  countedCash?: number | null
  cashDifference?: number | null
  closingNote?: string | null
  paymentCount: number
  totalsByMethod: FnbShiftMethodTotal[]
  cashIn: number
  cashRefunds: number
  expensesTotal: number
  expenses: FnbShiftExpense[]
  openOrderCount: number
}

export interface FnbOpeningSuggestionResponse {
  openingCash: number
  sourceShiftId: string | null
}

export interface FnbOpenShiftRequest {
  openingCash: number // >= 0, 2 decimals
}

export interface FnbShiftExpenseRequest {
  amount: number // >= 0.01
  description: string // 1..200
}

export interface FnbCloseShiftRequest {
  countedCash: number // >= 0
  note?: string // <= 500
}
