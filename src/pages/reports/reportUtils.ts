export type RangePreset = 'today' | 'days7' | 'days30' | 'custom'
export type RangeError = 'order' | 'span'

/** Backend limit: end >= start and at most 365 days apart. */
const MAX_SPAN_DAYS = 365
const DAY_MS = 24 * 60 * 60 * 1000

function toIsoDate(d: Date): string {
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${month}-${day}`
}

function daysAgo(now: Date, days: number): string {
  return toIsoDate(new Date(now.getFullYear(), now.getMonth(), now.getDate() - days))
}

/**
 * Resolves the date filter. An omitted endDate means "today in the outlet time zone" (server side),
 * so presets only send a startDate; "today" sends nothing.
 */
export function resolveRange(
  preset: RangePreset,
  customStart: string,
  customEnd: string,
  now: Date = new Date(),
): { startDate?: string; endDate?: string; error?: RangeError } {
  if (preset === 'today') return {}
  if (preset === 'days7') return { startDate: daysAgo(now, 6) }
  if (preset === 'days30') return { startDate: daysAgo(now, 29) }

  const startDate = customStart || undefined
  const endDate = customEnd || undefined
  if (startDate && endDate) {
    if (endDate < startDate) return { error: 'order' }
    if ((Date.parse(endDate) - Date.parse(startDate)) / DAY_MS > MAX_SPAN_DAYS) return { error: 'span' }
  }
  return { startDate, endDate }
}

/** Gross margin in percent, null when there are no sales (shown as "-"). Display only. */
export function marginPercent(grossProfit: number, netSales: number): number | null {
  return netSales > 0 ? (grossProfit / netSales) * 100 : null
}

export function formatPercent(value: number | null | undefined, locale: string): string {
  if (value === null || value === undefined) return '-'
  return `${new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(value)}%`
}
