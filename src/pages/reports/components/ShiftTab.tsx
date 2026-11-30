import React from 'react'
import { EmptyState } from '@/components/feedback/EmptyState'
import { useLocale } from '@/context/LocaleContext'
import type { FnbSalesShiftResponse } from '@/types/report'

interface ShiftTabProps {
  shifts: FnbSalesShiftResponse[]
}

export const ShiftTab: React.FC<ShiftTabProps> = ({ shifts }) => {
  const { t, formatCurrency, formatDate } = useLocale()
  const p = t.reportsPage

  if (shifts.length === 0) return <EmptyState title={p.empty.title} description={p.empty.description} />

  return (
    <div className="rounded-2xl border border-outline-variant/40 bg-surface-container-low overflow-hidden shadow-xs">
      <div className="p-4 border-b border-outline-variant/30">
        <h3 className="text-sm font-bold text-on-surface">{p.shift.title}</h3>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-surface-container text-on-surface-variant font-bold uppercase tracking-wider text-[10px]">
            <tr>
              <th className="py-3 px-4">{p.shift.colCashier}</th>
              <th className="py-3 px-4">{p.shift.colOpened}</th>
              <th className="py-3 px-4">{p.shift.colClosed}</th>
              <th className="py-3 px-4">{p.shift.colTrx}</th>
              <th className="py-3 px-4 text-right">{p.shift.colNet}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant/20">
            {shifts.map((row) => (
              <tr key={row.shiftId}>
                <td className="py-3 px-4 font-bold text-on-surface">{row.cashierName}</td>
                <td className="py-3 px-4 text-on-surface-variant">{formatDate(row.openedAt)}</td>
                <td className="py-3 px-4 text-on-surface-variant">{row.closedAt ? formatDate(row.closedAt) : p.shift.running}</td>
                <td className="py-3 px-4">{row.transactionCount}</td>
                <td className="py-3 px-4 text-right font-bold text-primary">{formatCurrency(row.netSales)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
