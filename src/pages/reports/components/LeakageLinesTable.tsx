import React from 'react'
import { useLocale } from '@/context/LocaleContext'
import { cn } from '@/utils/cn'
import type { FnbLeakageLine } from '@/types/report'
import { formatPercent } from '../reportUtils'

interface LeakageLinesTableProps {
  lines: FnbLeakageLine[]
}

/** Lines arrive flagged-first, loss descending; flagged rows are highlighted. */
export const LeakageLinesTable: React.FC<LeakageLinesTableProps> = ({ lines }) => {
  const { t, locale, formatCurrency } = useLocale()
  const l = t.reportsPage.leakage
  const qty = (value: number, unit: string) => `${new Intl.NumberFormat(locale).format(value)} ${unit}`

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-xs">
        <thead className="bg-surface-container text-on-surface-variant font-bold uppercase tracking-wider text-[10px]">
          <tr>
            <th className="py-3 px-4">{l.colItem}</th>
            <th className="py-3 px-4">{l.colUsage}</th>
            <th className="py-3 px-4">{l.colWaste}</th>
            <th className="py-3 px-4">{l.colRestock}</th>
            <th className="py-3 px-4">{l.colAdjust}</th>
            <th className="py-3 px-4">{l.colPrevious}</th>
            <th className="py-3 px-4">{l.colCounted}</th>
            <th className="py-3 px-4">{l.colShortage}</th>
            <th className="py-3 px-4">{l.colVariance}</th>
            <th className="py-3 px-4 text-right">{l.colLossAmount}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-outline-variant/20">
          {lines.map((row) => (
            <tr key={`${row.inventoryItemId}-${row.periodEnd}`} className={cn(row.flagged && 'bg-error-container/30')}>
              <td className="py-3 px-4 font-bold text-on-surface">
                {row.name}
                {row.flagged && <span className="ml-2 text-[10px] font-bold text-error">{l.flagged}</span>}
              </td>
              <td className="py-3 px-4">{qty(row.theoreticalUsage, row.unit)}</td>
              <td className="py-3 px-4">{qty(row.waste, row.unit)}</td>
              <td className="py-3 px-4">{qty(row.restock, row.unit)}</td>
              <td className="py-3 px-4">{qty(row.manualAdjustment, row.unit)}</td>
              <td className="py-3 px-4">{qty(row.previousQuantity, row.unit)}</td>
              <td className="py-3 px-4">{qty(row.countedQuantity, row.unit)}</td>
              <td className={cn('py-3 px-4', row.shortage > 0 && 'font-bold text-error')}>{qty(row.shortage, row.unit)}</td>
              <td className="py-3 px-4">{formatPercent(row.variancePct, locale)}</td>
              <td className={cn('py-3 px-4 text-right font-bold', row.lossAmount > 0 ? 'text-error' : 'text-on-surface')}>
                {formatCurrency(row.lossAmount)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
