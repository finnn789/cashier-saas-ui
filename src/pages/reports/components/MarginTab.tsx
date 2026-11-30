import React, { useState } from 'react'
import { useMenuMarginsQuery } from '@/api/report.api'
import { EmptyState } from '@/components/feedback/EmptyState'
import { LoadingSpinner } from '@/components/feedback/LoadingSpinner'
import { useLocale } from '@/context/LocaleContext'
import { cn } from '@/utils/cn'
import type { FnbMenuMarginStatus } from '@/types/report'
import { formatPercent } from '../reportUtils'
import { ReportError } from './ReportError'
import { KpiTile } from './SummaryTab'

const STATUS_CLASS: Record<FnbMenuMarginStatus, string> = {
  BELOW_TARGET: 'bg-error-container text-on-error-container',
  COST_UNKNOWN: 'bg-amber-500/15 text-amber-700 dark:text-amber-400',
  NO_RECIPE: 'bg-surface-container text-on-surface-variant',
  OK: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400',
}

export const MarginTab: React.FC = () => {
  const { t, locale, formatCurrency } = useLocale()
  const m = t.reportsPage.margin
  const [belowOnly, setBelowOnly] = useState(false)
  const report = useMenuMarginsQuery(belowOnly)

  if (report.error) return <ReportError error={report.error} />
  if (report.isLoading) return <LoadingSpinner variant="minimal" />
  if (!report.data) return null

  const { menus, targetMarginPct, belowTargetCount } = report.data

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="grid grid-cols-2 gap-3.5">
          <KpiTile label={m.target} value={formatPercent(targetMarginPct, locale)} />
          <KpiTile label={m.belowTarget} value={String(belowTargetCount)} />
        </div>
        <label className="inline-flex items-center gap-2 text-xs font-semibold text-on-surface cursor-pointer">
          <input type="checkbox" checked={belowOnly} onChange={(e) => setBelowOnly(e.target.checked)} className="accent-primary" />
          {m.belowOnly}
        </label>
      </div>

      {menus.length === 0 ? (
        <EmptyState title={m.emptyTitle} description={m.emptyDescription} />
      ) : (
        <div className="rounded-2xl border border-outline-variant/40 bg-surface-container-low overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-surface-container text-on-surface-variant font-bold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3 px-4">{m.colMenu}</th>
                  <th className="py-3 px-4">{m.colCategory}</th>
                  <th className="py-3 px-4">{m.colPrice}</th>
                  <th className="py-3 px-4">{m.colHpp}</th>
                  <th className="py-3 px-4">{m.colMargin}</th>
                  <th className="py-3 px-4">{m.colStatus}</th>
                  <th className="py-3 px-4">{m.colSuggested}</th>
                  <th className="py-3 px-4">{m.colMissing}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/20">
                {menus.map((row) => (
                  <tr key={row.productId}>
                    <td className="py-3 px-4 font-bold text-on-surface">{row.name}</td>
                    <td className="py-3 px-4 text-on-surface-variant">{row.categoryName}</td>
                    <td className="py-3 px-4">{formatCurrency(row.price)}</td>
                    <td className="py-3 px-4">{formatCurrency(row.hpp)}</td>
                    <td className="py-3 px-4 font-bold">{formatPercent(row.marginPct, locale)}</td>
                    <td className="py-3 px-4">
                      <span className={cn('inline-block rounded-full px-2 py-0.5 text-[10px] font-bold', STATUS_CLASS[row.status])}>
                        {m.status[row.status]}
                      </span>
                    </td>
                    <td className="py-3 px-4">{row.suggestedPrice === null ? '-' : formatCurrency(row.suggestedPrice)}</td>
                    <td className="py-3 px-4 text-on-surface-variant">
                      {row.missingCostItems.length > 0 ? row.missingCostItems.join(', ') : '-'}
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
