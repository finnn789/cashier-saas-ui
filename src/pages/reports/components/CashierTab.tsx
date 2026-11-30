import React from 'react'
import { EmptyState } from '@/components/feedback/EmptyState'
import { useLocale } from '@/context/LocaleContext'
import type { FnbSalesCashierResponse } from '@/types/report'

interface CashierTabProps {
  cashiers: FnbSalesCashierResponse[]
}

export const CashierTab: React.FC<CashierTabProps> = ({ cashiers }) => {
  const { t, formatCurrency } = useLocale()
  const p = t.reportsPage

  if (cashiers.length === 0) return <EmptyState title={p.empty.title} description={p.empty.description} />

  return (
    <div className="rounded-2xl border border-outline-variant/40 bg-surface-container-low overflow-hidden shadow-xs">
      <div className="p-4 border-b border-outline-variant/30">
        <h3 className="text-sm font-bold text-on-surface">{p.cashier.title}</h3>
        <p className="text-xs text-on-surface-variant mt-0.5">{p.cashier.sub}</p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-surface-container text-on-surface-variant font-bold uppercase tracking-wider text-[10px]">
            <tr>
              <th className="py-3 px-4">{p.cashier.colCashier}</th>
              <th className="py-3 px-4">{p.cashier.colTrx}</th>
              <th className="py-3 px-4">{p.cashier.colNet}</th>
              <th className="py-3 px-4 text-right">{p.cashier.colCollected}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant/20">
            {cashiers.map((row) => (
              <tr key={row.staffUserId}>
                <td className="py-3 px-4 font-bold text-on-surface">{row.fullName}</td>
                <td className="py-3 px-4">{row.transactionCount}</td>
                <td className="py-3 px-4 font-bold text-primary">{formatCurrency(row.netSales)}</td>
                <td className="py-3 px-4 text-right">{formatCurrency(row.amountCollected)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
