import React, { useState } from 'react'
import { useConsolidatedLeakageQuery } from '@/api/report.api'
import { EmptyState } from '@/components/feedback/EmptyState'
import { LoadingSpinner } from '@/components/feedback/LoadingSpinner'
import { useLocale } from '@/context/LocaleContext'
import { LeakageLinesTable } from './LeakageLinesTable'
import { ReportError } from './ReportError'
import { KpiTile } from './SummaryTab'

const INPUT_CLASS =
  'px-3 py-1.5 rounded-xl bg-surface-container border border-outline-variant/30 text-xs text-on-surface font-semibold focus:outline-none'

/** Leakage of all outlets in a date range; empty dates make the server use the last 30 days. */
export const LeakagePeriod: React.FC = () => {
  const { t, formatCurrency, formatDate } = useLocale()
  const l = t.reportsPage.leakage
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const report = useConsolidatedLeakageQuery({ from, to })

  let body: React.ReactNode = null
  if (report.error) {
    body = <ReportError error={report.error} />
  } else if (report.isLoading) {
    body = <LoadingSpinner variant="minimal" />
  } else if (report.data) {
    const { outlets, totalLoss } = report.data
    body =
      outlets.length === 0 ? (
        <EmptyState title={l.periodEmptyTitle} description={l.periodEmptyDescription} />
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <KpiTile
              label={l.periodRange.replace('{from}', formatDate(report.data.from, false)).replace('{to}', formatDate(report.data.to, false))}
              value={formatCurrency(totalLoss)}
              hint={l.totalLoss}
            />
          </div>
          {outlets.map((outlet) => (
            <div key={outlet.outletId} className="rounded-2xl border border-outline-variant/40 bg-surface-container-low overflow-hidden shadow-xs">
              <div className="p-4 border-b border-outline-variant/30 flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-sm font-bold text-on-surface">
                  {l.periodOutlet.replace('{name}', outlet.outletName).replace('{count}', String(outlet.stockCountCount))}
                </h4>
                <span className="text-xs text-on-surface-variant">
                  {l.flaggedCount}: {outlet.flaggedCount} • {l.totalLoss}: {formatCurrency(outlet.totalLoss)}
                </span>
              </div>
              {outlet.lines.length > 0 && <LeakageLinesTable lines={outlet.lines} />}
            </div>
          ))}
        </div>
      )
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h3 className="text-sm font-bold text-on-surface">{l.periodTitle}</h3>
        <div className="flex flex-wrap items-end gap-2.5">
          <label className="flex flex-col gap-1 text-[11px] font-semibold text-on-surface-variant">
            {l.periodFrom}
            <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className={INPUT_CLASS} />
          </label>
          <label className="flex flex-col gap-1 text-[11px] font-semibold text-on-surface-variant">
            {l.periodTo}
            <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className={INPUT_CLASS} />
          </label>
        </div>
      </div>
      {body}
    </div>
  )
}
