import React, { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { Badge } from '@/components/common/Badge'
import { Button } from '@/components/common/Button'
import { Table, type Column } from '@/components/common/Table'
import { LoadingSpinner } from '@/components/feedback/LoadingSpinner'
import { useLocale } from '@/context/LocaleContext'
import { getErrorMessage } from '@/api/client'
import { usePlatformTenantQuery, type PlatformSubscriptionRow } from '@/api/platform.api'
import { PlatformActionDialog, type PlatformAction } from './components/PlatformActionDialog'
import { PlatformInvoiceTable } from './components/PlatformInvoiceTable'
import { TENANT_STATUS_VARIANT, labelOf } from './platformUtils'

const Info: React.FC<{ label: string; value: React.ReactNode }> = ({ label, value }) => (
  <div>
    <dt className="text-xs font-semibold text-on-surface-variant">{label}</dt>
    <dd className="mt-0.5 text-sm text-on-surface">{value}</dd>
  </div>
)

export const PlatformTenantDetailPage: React.FC = () => {
  const { tenantId = '' } = useParams()
  const { t, formatDate } = useLocale()
  const p = t.platform.detail
  const query = usePlatformTenantQuery(tenantId)
  const [action, setAction] = useState<PlatformAction | null>(null)

  const back = (
    <Link to="/platform/tenants" className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline">
      <ArrowLeft className="h-4 w-4" aria-hidden="true" />
      {p.back}
    </Link>
  )

  if (query.isLoading) return <LoadingSpinner variant="minimal" message={p.loading} />
  if (query.isError || !query.data) {
    return (
      <div className="space-y-3">
        {back}
        <p role="alert" className="text-sm text-error">
          {getErrorMessage(query.error) || p.loadFailed}
        </p>
      </div>
    )
  }
  const tenant = query.data

  const subscriptionColumns: Column<PlatformSubscriptionRow>[] = [
    { header: p.colPlan, cell: (item) => labelOf(t.platform.plans, item.planCode) },
    { header: p.colSubStatus, cell: (item) => labelOf(t.platform.subscriptionStatus, item.status) },
    { header: p.colStarts, cell: (item) => formatDate(item.startsAt, false) },
    { header: p.colEnds, cell: (item) => (item.endsAt ? formatDate(item.endsAt, false) : '-') },
    { header: p.colExtraOutlets, cell: (item) => item.extraOutlets },
    {
      header: '',
      cell: (item) =>
        item.status === 'ACTIVE' && item.planCode !== 'FREETIER' ? (
          <div className="flex justify-end">
            <Button
              size="sm"
              variant="outline"
              onClick={() => setAction({ kind: 'end', tenantId: tenant.id, subscriptionId: item.id })}
            >
              {p.endPlan}
            </Button>
          </div>
        ) : null,
    },
  ]

  return (
    <div className="space-y-6">
      {back}

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-on-surface">{tenant.name}</h1>
            <Badge variant={TENANT_STATUS_VARIANT[tenant.status] ?? 'default'} size="sm">
              {labelOf(t.platform.tenantStatus, tenant.status)}
            </Badge>
          </div>
          <p className="text-sm text-on-surface-variant">{labelOf(t.platform.plans, tenant.effectivePlan)}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" onClick={() => setAction({ kind: 'grant', tenantId: tenant.id })}>
            {p.grantPlan}
          </Button>
          <Button size="sm" variant="outline" onClick={() => setAction({ kind: 'topup', tenantId: tenant.id })}>
            {p.aiTopup}
          </Button>
          {tenant.status === 'SUSPENDED' ? (
            <Button size="sm" variant="outline" onClick={() => setAction({ kind: 'reactivate', tenantId: tenant.id })}>
              {p.reactivate}
            </Button>
          ) : (
            <Button
              size="sm"
              variant="danger"
              disabled={tenant.status !== 'ACTIVE'}
              onClick={() => setAction({ kind: 'suspend', tenantId: tenant.id })}
            >
              {p.suspend}
            </Button>
          )}
        </div>
      </div>

      <dl className="grid gap-4 rounded-2xl border border-outline-variant/50 bg-surface-card p-5 sm:grid-cols-2 lg:grid-cols-4">
        <Info label={p.owner} value={tenant.ownerName} />
        <Info label={p.email} value={tenant.ownerEmail} />
        <Info label={p.phone} value={tenant.phoneNumber || '-'} />
        <Info label={p.createdAt} value={formatDate(tenant.createdAt, false)} />
        <Info label={p.activeUntil} value={tenant.activeUntil ? formatDate(tenant.activeUntil, false) : '-'} />
        <Info label={p.trial} value={tenant.trialActive ? p.yes : p.no} />
        <Info label={p.outlets} value={`${tenant.outletsActive} / ${tenant.outletsAllowed}`} />
        <Info
          label={p.aiUsage}
          value={p.aiUsageValue
            .replace('{used}', String(tenant.ai.monthlyUsed))
            .replace('{limit}', String(tenant.ai.monthlyLimit))
            .replace('{daily}', String(tenant.ai.dailyUsed))}
        />
      </dl>

      <section className="space-y-3">
        <h2 className="text-sm font-bold text-on-surface">{p.subscriptions}</h2>
        <Table columns={subscriptionColumns} data={tenant.subscriptions} emptyMessage={p.noSubscriptions} />
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-bold text-on-surface">{p.invoices}</h2>
        <PlatformInvoiceTable invoices={tenant.invoices} showTenant={false} onAction={setAction} />
      </section>

      {action && <PlatformActionDialog action={action} onClose={() => setAction(null)} />}
    </div>
  )
}
