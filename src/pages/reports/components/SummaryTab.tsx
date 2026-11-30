import React from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/common/Button'
import { EmptyState } from '@/components/feedback/EmptyState'
import { useLocale } from '@/context/LocaleContext'
import type { FnbSalesReportResponse } from '@/types/report'

interface KpiTileProps {
  label: string
  value: string
  hint?: string
}

export const KpiTile: React.FC<KpiTileProps> = ({ label, value, hint }) => (
  <div className="p-4 rounded-2xl border border-outline-variant/30 bg-surface-container-low">
    <span className="text-[11px] font-semibold text-on-surface-variant">{label}</span>
    <div className="text-base sm:text-lg font-bold text-on-surface mt-1">{value}</div>
    {hint && <div className="text-[11px] text-on-surface-variant mt-0.5">{hint}</div>}
  </div>
)

interface SummaryTabProps {
  report: FnbSalesReportResponse
  onPageChange: (page: number) => void
}

export const SummaryTab: React.FC<SummaryTabProps> = ({ report, onPageChange }) => {
  const { t, formatCurrency, formatDate } = useLocale()
  const p = t.reportsPage
  const s = report.summary
  const payments = report.paymentBreakdown ?? []
  const products = report.topProducts ?? []
  const transactions = report.transactions ?? []

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
        <KpiTile label={p.kpi.netSales} value={formatCurrency(s.netSales)} />
        <KpiTile label={p.kpi.transactions} value={String(s.transactionCount)} />
        <KpiTile label={p.kpi.average} value={formatCurrency(s.averageTransaction)} />
        <KpiTile label={p.kpi.discount} value={formatCurrency(s.discountAmount)} />
        <KpiTile
          label={p.kpi.refund}
          value={formatCurrency(s.refundAmount)}
          hint={p.kpi.refundCount.replace('{count}', String(s.refundCount))}
        />
        <KpiTile label={p.kpi.cancellations} value={String(s.cancellationCount)} />
      </div>

      {payments.length > 0 && (
        <div className="rounded-2xl border border-outline-variant/40 bg-surface-container-low overflow-hidden shadow-xs">
          <div className="p-4 border-b border-outline-variant/30">
            <h3 className="text-sm font-bold text-on-surface">{p.summary.paymentTitle}</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-surface-container text-on-surface-variant font-bold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3 px-4">{p.summary.colMethod}</th>
                  <th className="py-3 px-4">{p.summary.colTrx}</th>
                  <th className="py-3 px-4 text-right">{p.summary.colNet}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/20">
                {payments.map((row) => (
                  <tr key={row.method}>
                    <td className="py-3 px-4 font-bold text-on-surface">{row.methodLabel}</td>
                    <td className="py-3 px-4">{row.transactionCount}</td>
                    <td className="py-3 px-4 text-right font-bold text-primary">{formatCurrency(row.netSales)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {products.length > 0 && (
        <div className="rounded-2xl border border-outline-variant/40 bg-surface-container-low overflow-hidden shadow-xs">
          <div className="p-4 border-b border-outline-variant/30">
            <h3 className="text-sm font-bold text-on-surface">{p.summary.topProductsTitle}</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-surface-container text-on-surface-variant font-bold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3 px-4">{p.summary.colProduct}</th>
                  <th className="py-3 px-4">{p.summary.colQty}</th>
                  <th className="py-3 px-4 text-right">{p.summary.colSales}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/20">
                {products.map((row) => (
                  <tr key={row.productId}>
                    <td className="py-3 px-4 font-bold text-on-surface">{row.productName}</td>
                    <td className="py-3 px-4">{row.quantity}</td>
                    <td className="py-3 px-4 text-right font-bold text-primary">{formatCurrency(row.grossSales)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {transactions.length === 0 ? (
        <EmptyState title={p.summary.emptyTitle} description={p.summary.emptyDescription} />
      ) : (
        <div className="rounded-2xl border border-outline-variant/40 bg-surface-container-low overflow-hidden shadow-xs">
          <div className="p-4 border-b border-outline-variant/30">
            <h3 className="text-sm font-bold text-on-surface">{p.summary.transactionsTitle}</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-surface-container text-on-surface-variant font-bold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3 px-4">{p.summary.colOrder}</th>
                  <th className="py-3 px-4">{p.summary.colPaidAt}</th>
                  <th className="py-3 px-4">{p.summary.colMethod}</th>
                  <th className="py-3 px-4 text-right">{p.summary.colNet}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/20">
                {transactions.map((row) => (
                  <tr key={row.orderId}>
                    <td className="py-3 px-4 font-mono font-bold text-on-surface">{row.orderNumber}</td>
                    <td className="py-3 px-4 text-on-surface-variant">{row.paidAt ? formatDate(row.paidAt) : '-'}</td>
                    <td className="py-3 px-4">{row.methodLabel}</td>
                    <td className="py-3 px-4 text-right font-bold text-primary">{formatCurrency(row.netSales)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between gap-3 p-3 border-t border-outline-variant/30">
            <span className="text-xs text-on-surface-variant">{p.summary.pageInfo.replace('{page}', String(report.page + 1))}</span>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                aria-label={p.summary.prev}
                disabled={report.page === 0}
                onClick={() => onPageChange(report.page - 1)}
              >
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                aria-label={p.summary.next}
                disabled={!report.hasNext}
                onClick={() => onPageChange(report.page + 1)}
              >
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
