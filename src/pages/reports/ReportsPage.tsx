import React, { useState } from 'react'
import { useLocale } from '@/context/LocaleContext'
import { useToast } from '@/components/notification'
import { useDownloadSalesCsvMutation } from '@/api/report.api'
import { getErrorMessage } from '@/api/client'
import { cn } from '@/utils/cn'
import type { FnbSalesReportFilter } from '@/types/report'
import { resolveRange } from './reportUtils'
import { ReportFilterBar, type ReportFilterState } from './components/ReportFilterBar'
import { SalesTab } from './components/SalesTab'
import { SummaryTab } from './components/SummaryTab'
import { HourlyTab } from './components/HourlyTab'
import { CashierTab } from './components/CashierTab'
import { ShiftTab } from './components/ShiftTab'
import { CogsTab } from './components/CogsTab'
import { ConsolidatedTab } from './components/ConsolidatedTab'
import { LeakageTab } from './components/LeakageTab'
import { MarginTab } from './components/MarginTab'

export const ReportsPage: React.FC = () => {
  const { t } = useLocale()
  const toast = useToast()
  const csv = useDownloadSalesCsvMutation()
  const p = t.reportsPage

  const [filterState, setFilterState] = useState<ReportFilterState>({
    preset: 'days30',
    customStart: '',
    customEnd: '',
    method: '',
  })
  const [page, setPage] = useState(0)
  const [activeTab, setActiveTab] = useState('summary')

  const updateFilter = (patch: Partial<ReportFilterState>) => {
    setFilterState((prev) => ({ ...prev, ...patch }))
    setPage(0)
  }

  const range = resolveRange(filterState.preset, filterState.customStart, filterState.customEnd)
  const filter: FnbSalesReportFilter = {
    startDate: range.startDate,
    endDate: range.endDate,
    paymentMethod: filterState.method || undefined,
  }

  const handleExport = () => {
    if (range.error) return
    csv.mutate(filter, {
      onSuccess: () => toast.success(p.title, p.filters.exportDone),
      onError: (error) => toast.error(p.title, getErrorMessage(error)),
    })
  }

  // Tab list is data-driven: append an entry to add a tab.
  const tabs = [
    {
      id: 'summary',
      label: p.tabs.summary,
      content: (
        <SalesTab filter={{ ...filter, page: page || undefined }}>
          {(report) => <SummaryTab report={report} onPageChange={setPage} />}
        </SalesTab>
      ),
    },
    {
      id: 'hourly',
      label: p.tabs.hourly,
      content: <SalesTab filter={filter}>{(report) => <HourlyTab hourly={report.hourly ?? []} />}</SalesTab>,
    },
    {
      id: 'cashier',
      label: p.tabs.cashier,
      content: <SalesTab filter={filter}>{(report) => <CashierTab cashiers={report.cashiers ?? []} />}</SalesTab>,
    },
    {
      id: 'shift',
      label: p.tabs.shift,
      content: <SalesTab filter={filter}>{(report) => <ShiftTab shifts={report.shifts ?? []} />}</SalesTab>,
    },
    {
      id: 'cogs',
      label: p.tabs.cogs,
      content: <SalesTab filter={filter}>{(report) => <CogsTab report={report} />}</SalesTab>,
    },
    { id: 'consolidated', label: p.tabs.consolidated, content: <ConsolidatedTab filter={filter} /> },
    { id: 'leakage', label: p.tabs.leakage, content: <LeakageTab /> },
    { id: 'margin', label: p.tabs.margin, content: <MarginTab /> },
  ]
  const active = tabs.find((tab) => tab.id === activeTab) ?? tabs[0]

  return (
    <div className="space-y-6 max-w-[1400px] mx-auto pb-12">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-on-surface">{p.title}</h1>
        <p className="text-sm text-on-surface-variant mt-1">{p.subtitle}</p>
      </div>

      <ReportFilterBar value={filterState} onChange={updateFilter} onExport={handleExport} isExporting={csv.isPending} />

      <div role="tablist" className="flex items-center gap-1 overflow-x-auto pb-1 border-b border-outline-variant/30 scrollbar-none">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={active.id === tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              'px-4 py-2 rounded-t-xl text-xs font-bold transition-all border-b-2 whitespace-nowrap cursor-pointer',
              active.id === tab.id
                ? 'border-primary text-primary bg-primary/5'
                : 'border-transparent text-on-surface-variant hover:text-on-surface hover:bg-surface-container/40',
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {range.error ? (
        <div role="alert" className="rounded-xl bg-error-container px-3.5 py-3 text-sm font-medium text-on-error-container">
          {range.error === 'order' ? p.filters.rangeOrder : p.filters.rangeSpan}
        </div>
      ) : (
        <div role="tabpanel">{active.content}</div>
      )}
    </div>
  )
}

export default ReportsPage
