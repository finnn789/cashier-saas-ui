import React from 'react'
import { useConsolidatedSalesReportQuery } from '@/api/report.api'
import { EmptyState } from '@/components/feedback/EmptyState'
import { LoadingSpinner } from '@/components/feedback/LoadingSpinner'
import { useLocale } from '@/context/LocaleContext'
import type { FnbConsolidatedSalesFilter } from '@/types/report'
import { ReportError } from './ReportError'
import { KpiTile } from './SummaryTab'

interface ConsolidatedTabProps {
  filter: FnbConsolidatedSalesFilter
}

export const ConsolidatedTab: React.FC<ConsolidatedTabProps> = ({ filter }) => {
  const { t, formatCurrency } = useLocale()
  const p = t.reportsPage
  const report = useConsolidatedSalesReportQuery(filter)

  if (report.error) return <ReportError error={report.error} />
  if (report.isLoading) return <LoadingSpinner variant="minimal" />
  if (!report.data) return null

  const { totals, outlets, startDate } = report.data
  if (!startDate || outlets.length === 0) {
    return <EmptyState title={p.consolidated.emptyTitle} description={p.consolidated.emptyDescription} />
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
        <KpiTile label={p.kpi.netSales} value={formatCurrency(totals.netSales)} />
        <KpiTile label={p.kpi.transactions} value={String(totals.transactionCount)} />
        <KpiTile label={p.kpi.average} value={formatCurrency(totals.averageTransaction)} />
        <KpiTile label={p.kpi.discount} value={formatCurrency(totals.discountAmount)} />
        <KpiTile label={p.kpi.cogs} value={formatCurrency(totals.costOfGoodsSold)} />
        <KpiTile label={p.kpi.grossProfit} value={formatCurrency(totals.grossProfit)} />
      </div>

      <div className="rounded-2xl border border-outline-variant/40 bg-surface-container-low overflow-hidden shadow-xs">
        <div className="p-4 border-b border-outline-variant/30">
          <h3 className="text-sm font-bold text-on-surface">{p.consolidated.outletsTitle}</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-surface-container text-on-surface-variant font-bold uppercase tracking-wider text-[10px]">
              <tr>
                <th className="py-3 px-4">{p.consolidated.colOutlet}</th>
                <th className="py-3 px-4">{p.consolidated.colTrx}</th>
                <th className="py-3 px-4">{p.consolidated.colNet}</th>
                <th className="py-3 px-4">{p.consolidated.colCogs}</th>
                <th className="py-3 px-4 text-right">{p.consolidated.colProfit}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/20">
              {outlets.map((row) => (
                <tr key={row.outletId}>
                  <td className="py-3 px-4 font-bold text-on-surface">{row.outletName}</td>
                  <td className="py-3 px-4">{row.summary.transactionCount}</td>
                  <td className="py-3 px-4 font-bold text-primary">{formatCurrency(row.summary.netSales)}</td>
                  <td className="py-3 px-4">{formatCurrency(row.summary.costOfGoodsSold)}</td>
                  <td className="py-3 px-4 text-right font-bold text-emerald-600 dark:text-emerald-400">
                    {formatCurrency(row.summary.grossProfit)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
