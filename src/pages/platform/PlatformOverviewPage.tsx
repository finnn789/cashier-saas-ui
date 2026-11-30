import React from 'react'
import { LoadingSpinner } from '@/components/feedback/LoadingSpinner'
import { Button } from '@/components/common/Button'
import { useLocale } from '@/context/LocaleContext'
import { getErrorMessage } from '@/api/client'
import { usePlatformOverviewQuery } from '@/api/platform.api'
import { PLATFORM_PLANS } from './platformUtils'

const Stat: React.FC<{ label: string; value: React.ReactNode }> = ({ label, value }) => (
  <div className="rounded-2xl border border-outline-variant/50 bg-surface-card p-5">
    <p className="text-xs font-semibold text-on-surface-variant">{label}</p>
    <p className="mt-2 text-2xl font-bold text-on-surface">{value}</p>
  </div>
)

export const PlatformOverviewPage: React.FC = () => {
  const { t, formatCurrency } = useLocale()
  const p = t.platform.overview
  const query = usePlatformOverviewQuery()

  if (query.isLoading) return <LoadingSpinner variant="minimal" message={p.loading} />
  if (query.isError || !query.data) {
    return (
      <div className="space-y-3" role="alert">
        <p className="text-sm text-error">{getErrorMessage(query.error) || p.loadFailed}</p>
        <Button variant="outline" size="sm" onClick={() => void query.refetch()}>
          {t.platform.retry}
        </Button>
      </div>
    )
  }
  const data = query.data

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-on-surface">{p.title}</h1>
        <p className="text-sm text-on-surface-variant">{p.subtitle}</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label={p.tenantsTotal} value={data.tenantsTotal} />
        <Stat label={p.suspended} value={data.suspendedTenants} />
        <Stat label={p.issuedInvoices} value={data.issuedInvoices} />
        <Stat label={p.expiring} value={data.expiringIn7Days} />
        <Stat label={p.paidThisMonthCount} value={data.paidThisMonthCount} />
        <Stat label={p.paidThisMonthAmount} value={formatCurrency(Number(data.paidThisMonthAmount))} />
      </div>
      <section aria-labelledby="platform-by-plan" className="space-y-3">
        <h2 id="platform-by-plan" className="text-sm font-bold text-on-surface">
          {p.byPlan}
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {PLATFORM_PLANS.map((plan) => (
            <Stat key={plan} label={t.platform.plans[plan]} value={data.tenantsByPlan[plan] ?? 0} />
          ))}
        </div>
      </section>
    </div>
  )
}
