import React from 'react'
import { useAuth } from '@/context/AuthContext'
import { useLocale } from '@/context/LocaleContext'
import { useFnbSalesReportQuery } from '@/api/report.api'
import { useFnbStaffOrdersQuery } from '@/api/fnbOrder.api'
import { getErrorMessage } from '@/api/client'
import { LoadingSpinner } from '@/components/feedback/LoadingSpinner'
import { EmptyState } from '@/components/feedback/EmptyState'

const StatCard: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div className="rounded-2xl border border-outline-variant/40 bg-surface-card p-5 shadow-[0_8px_30px_rgba(0,0,0,0.06)]">
    <p className="text-xs font-medium text-on-surface-variant">{label}</p>
    <p className="mt-1 text-2xl font-bold tracking-tight text-on-surface">{value}</p>
  </div>
)

export const DashboardPage: React.FC = () => {
  const { user } = useAuth()
  const { t, formatCurrency } = useLocale()
  const report = useFnbSalesReportQuery({ size: 1 })
  const open = useFnbStaffOrdersQuery({ status: 'OPEN', size: 50 })

  const error = report.error ?? open.error
  const summary = report.data?.summary
  const openCount = open.data?.orders.length ?? 0

  let body: React.ReactNode
  if (report.isLoading || open.isLoading) {
    body = <LoadingSpinner variant="inline" />
  } else if (error) {
    body = (
      <div role="alert" className="rounded-xl bg-error-container px-3.5 py-3 text-sm font-medium text-on-error-container">
        {getErrorMessage(error)}
      </div>
    )
  } else if (!summary?.transactionCount && !openCount) {
    body = <EmptyState title={t.dashboard.summaryEmptyTitle} description={t.dashboard.summaryEmptyDescription} />
  } else {
    body = (
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label={t.dashboard.todayRevenue} value={formatCurrency(summary?.total ?? 0)} />
        <StatCard label={t.dashboard.statTransactions} value={String(summary?.transactionCount ?? 0)} />
        <StatCard label={t.dashboard.statAvgTicket} value={formatCurrency(summary?.averageTransaction ?? 0)} />
        <StatCard label={t.dashboard.statOpenOrders} value={`${openCount}${open.data?.hasNext ? '+' : ''}`} />
      </div>
    )
  }

  return (
    <div className="space-y-6 p-4 sm:p-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-on-surface">
          {t.dashboard.welcomeBack}, {user?.name}
        </h1>
        <p className="mt-1 text-sm text-on-surface-variant">
          {t.dashboard.summaryOutlet.replace('{outlet}', user?.storeName || '-')}
        </p>
      </div>
      {body}
    </div>
  )
}
