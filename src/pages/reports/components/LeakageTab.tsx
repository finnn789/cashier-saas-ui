import React, { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useLeakageReportQuery, useStockCountsQuery } from '@/api/report.api'
import { Button } from '@/components/common/Button'
import { EmptyState } from '@/components/feedback/EmptyState'
import { LoadingSpinner } from '@/components/feedback/LoadingSpinner'
import { useLocale } from '@/context/LocaleContext'
import { cn } from '@/utils/cn'
import { KpiTile } from './SummaryTab'
import { LeakageLinesTable } from './LeakageLinesTable'
import { LeakagePeriod } from './LeakagePeriod'
import { ReportError } from './ReportError'

const PAGE_SIZE = 20

const LeakageDetail: React.FC<{ stockCountId?: string }> = ({ stockCountId }) => {
  const { t, formatCurrency, formatDate } = useLocale()
  const l = t.reportsPage.leakage
  const report = useLeakageReportQuery(stockCountId)

  if (report.error) return <ReportError error={report.error} />
  if (report.isLoading) return <LoadingSpinner variant="minimal" />
  if (!report.data) return null

  const data = report.data
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <KpiTile label={l.detailTitle} value={formatDate(data.countedAt)} hint={data.note ? `${l.note}: ${data.note}` : undefined} />
        <KpiTile label={l.totalLoss} value={formatCurrency(data.totalLoss)} />
        <KpiTile label={l.flaggedCount} value={String(data.flaggedCount)} />
      </div>
      {data.lines.length === 0 ? (
        <EmptyState title={l.emptyTitle} description={l.linesEmpty} />
      ) : (
        <div className="rounded-2xl border border-outline-variant/40 bg-surface-container-low overflow-hidden shadow-xs">
          <LeakageLinesTable lines={data.lines} />
        </div>
      )}
    </div>
  )
}

export const LeakageTab: React.FC = () => {
  const { t, formatCurrency, formatDate } = useLocale()
  const l = t.reportsPage.leakage
  const [page, setPage] = useState(0)
  const [selectedId, setSelectedId] = useState<string | undefined>()
  const counts = useStockCountsQuery(page, PAGE_SIZE)

  if (counts.error) return <ReportError error={counts.error} />
  if (counts.isLoading) return <LoadingSpinner variant="minimal" />

  const list = counts.data ?? []
  if (list.length === 0 && page === 0) {
    return (
      <div className="space-y-6">
        <EmptyState title={l.emptyTitle} description={l.emptyDescription} />
        <LeakagePeriod />
      </div>
    )
  }

  // No selection means the latest count, which is the first row of the first page.
  const activeId = selectedId ?? (page === 0 ? list[0]?.stockCountId : undefined)

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-outline-variant/40 bg-surface-container-low overflow-hidden shadow-xs">
        <div className="p-4 border-b border-outline-variant/30">
          <h3 className="text-sm font-bold text-on-surface">{l.countsTitle}</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-surface-container text-on-surface-variant font-bold uppercase tracking-wider text-[10px]">
              <tr>
                <th className="py-3 px-4">{l.colDate}</th>
                <th className="py-3 px-4">{l.colLines}</th>
                <th className="py-3 px-4">{l.colFlagged}</th>
                <th className="py-3 px-4 text-right">{l.colLoss}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/20">
              {list.map((row) => (
                <tr key={row.stockCountId} className={cn(activeId === row.stockCountId && 'bg-primary/5')}>
                  <td className="py-3 px-4">
                    <button
                      type="button"
                      aria-pressed={activeId === row.stockCountId}
                      onClick={() => setSelectedId(row.stockCountId)}
                      className="font-bold text-primary hover:underline cursor-pointer"
                    >
                      {formatDate(row.countedAt)}
                    </button>
                  </td>
                  <td className="py-3 px-4">{row.lineCount}</td>
                  <td className="py-3 px-4">{row.flaggedCount}</td>
                  <td className="py-3 px-4 text-right font-bold text-on-surface">{formatCurrency(row.totalLoss)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between gap-3 p-3 border-t border-outline-variant/30">
          <span className="text-xs text-on-surface-variant">{l.pageInfo.replace('{page}', String(page + 1))}</span>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" aria-label={l.prev} disabled={page === 0} onClick={() => setPage(page - 1)}>
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              aria-label={l.next}
              disabled={list.length < PAGE_SIZE}
              onClick={() => setPage(page + 1)}
            >
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </Button>
          </div>
        </div>
      </div>

      <LeakageDetail stockCountId={selectedId} />
      <LeakagePeriod />
    </div>
  )
}
