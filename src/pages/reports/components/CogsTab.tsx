import React from 'react'
import { AlertTriangle } from 'lucide-react'
import { EmptyState } from '@/components/feedback/EmptyState'
import { useLocale } from '@/context/LocaleContext'
import type { FnbSalesReportResponse } from '@/types/report'
import { formatPercent, marginPercent } from '../reportUtils'

interface CogsTabProps {
  report: FnbSalesReportResponse
}

export const CogsTab: React.FC<CogsTabProps> = ({ report }) => {
  const { t, locale, formatCurrency } = useLocale()
  const p = t.reportsPage
  const s = report.summary
  const products = report.topProducts ?? []

  return (
    <div className="space-y-6">
      {s.itemsWithoutCost > 0 && (
        <div role="alert" className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-4 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
          <p className="text-xs md:text-sm text-on-surface leading-relaxed">
            {p.cogs.warning.replace('{count}', String(s.itemsWithoutCost))}
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="p-4 rounded-2xl border border-outline-variant/30 bg-surface-container-low">
          <span className="text-[11px] font-semibold text-on-surface-variant">{p.kpi.cogs}</span>
          <div className="text-base sm:text-lg font-bold text-on-surface mt-1">{formatCurrency(s.costOfGoodsSold)}</div>
        </div>
        <div className="p-4 rounded-2xl border border-outline-variant/30 bg-surface-container-low">
          <span className="text-[11px] font-semibold text-on-surface-variant">{p.kpi.grossProfit}</span>
          <div className="text-base sm:text-lg font-bold text-emerald-600 dark:text-emerald-400 mt-1">{formatCurrency(s.grossProfit)}</div>
        </div>
        <div className="p-4 rounded-2xl border border-outline-variant/30 bg-surface-container-low">
          <span className="text-[11px] font-semibold text-on-surface-variant">{p.kpi.margin}</span>
          <div className="text-base sm:text-lg font-bold text-on-surface mt-1">
            {formatPercent(marginPercent(s.grossProfit, s.netSales), locale)}
          </div>
        </div>
      </div>

      {products.length === 0 ? (
        <EmptyState title={p.cogs.emptyTitle} description={p.cogs.emptyDescription} />
      ) : (
        <div className="rounded-2xl border border-outline-variant/40 bg-surface-container-low overflow-hidden shadow-xs">
          <div className="p-4 border-b border-outline-variant/30">
            <h3 className="text-sm font-bold text-on-surface">{p.cogs.title}</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-surface-container text-on-surface-variant font-bold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3 px-4">{p.cogs.colProduct}</th>
                  <th className="py-3 px-4">{p.cogs.colQty}</th>
                  <th className="py-3 px-4">{p.cogs.colSales}</th>
                  <th className="py-3 px-4">{p.cogs.colCogs}</th>
                  <th className="py-3 px-4 text-right">{p.cogs.colProfit}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/20">
                {products.map((row) => (
                  <tr key={row.productId}>
                    <td className="py-3 px-4 font-bold text-on-surface">
                      {row.productName}
                      {row.itemsWithoutCost > 0 && (
                        <span className="ml-2 text-[10px] font-semibold text-amber-600 dark:text-amber-400">
                          {p.cogs.noCost.replace('{count}', String(row.itemsWithoutCost))}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4">{row.quantity}</td>
                    <td className="py-3 px-4 font-bold text-primary">{formatCurrency(row.grossSales)}</td>
                    <td className="py-3 px-4">{formatCurrency(row.costOfGoodsSold)}</td>
                    <td className="py-3 px-4 text-right font-bold text-emerald-600 dark:text-emerald-400">
                      {formatCurrency(row.grossProfit)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
