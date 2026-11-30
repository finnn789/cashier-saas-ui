import React from 'react'
import { Clock } from 'lucide-react'
import { EmptyState } from '@/components/feedback/EmptyState'
import { useLocale } from '@/context/LocaleContext'
import type { FnbSalesHourlyResponse } from '@/types/report'

const HOURS = Array.from({ length: 24 }, (_, hour) => hour)
const pad = (hour: number) => `${String(hour).padStart(2, '0')}:00`

interface HourlyTabProps {
  hourly: FnbSalesHourlyResponse[]
}

export const HourlyTab: React.FC<HourlyTabProps> = ({ hourly }) => {
  const { t, formatCurrency } = useLocale()
  const p = t.reportsPage

  if (hourly.length === 0) return <EmptyState title={p.empty.title} description={p.empty.description} />

  const byHour = new Map(hourly.map((row) => [row.hour, row]))
  const busiest = hourly.reduce((best, row) => (row.netSales > best.netSales ? row : best), hourly[0])

  return (
    <div className="space-y-5">
      <div className="p-4 rounded-2xl border border-primary/20 bg-primary/5 flex items-center justify-between">
        <div>
          <h3 className="text-base font-bold text-on-surface">{p.hourly.title}</h3>
          <p className="text-xs text-primary font-bold mt-0.5">
            {p.hourly.busiest.replace('{hour}', pad(busiest.hour)).replace('{amount}', formatCurrency(busiest.netSales))}
          </p>
        </div>
        <Clock className="w-7 h-7 text-primary" aria-hidden="true" />
      </div>

      <div className="rounded-2xl border border-outline-variant/40 bg-surface-container-low overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-surface-container text-on-surface-variant font-bold uppercase tracking-wider text-[10px]">
              <tr>
                <th className="py-3 px-5">{p.hourly.colHour}</th>
                <th className="py-3 px-5">{p.hourly.colTrx}</th>
                <th className="py-3 px-5 text-right">{p.hourly.colNet}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/20">
              {HOURS.map((hour) => {
                const row = byHour.get(hour)
                return (
                  <tr key={hour} className="hover:bg-surface-container/40">
                    <td className="py-2.5 px-5 font-semibold text-on-surface">{`${pad(hour)} - ${pad((hour + 1) % 24)}`}</td>
                    <td className="py-2.5 px-5">{row?.transactionCount ?? 0}</td>
                    <td className="py-2.5 px-5 text-right font-bold text-primary">{formatCurrency(row?.netSales ?? 0)}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
