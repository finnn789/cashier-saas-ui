import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search } from 'lucide-react'
import { Input } from '@/components/common/Input'
import { Select } from '@/components/common/Select'
import { Badge } from '@/components/common/Badge'
import { Table, type Column } from '@/components/common/Table'
import { Pagination } from '@/components/common/Pagination'
import { useLocale } from '@/context/LocaleContext'
import { useDebounce } from '@/hooks/useDebounce'
import { getErrorMessage } from '@/api/client'
import { usePlatformTenantsQuery, type PlatformPlan, type PlatformTenantItem, type PlatformTenantStatus } from '@/api/platform.api'
import { PAGE_SIZE, PLATFORM_PLANS, TENANT_STATUSES, TENANT_STATUS_VARIANT, labelOf, totalPages } from './platformUtils'

export const PlatformTenantsPage: React.FC = () => {
  const { t, formatDate } = useLocale()
  const p = t.platform.tenants
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [plan, setPlan] = useState<'' | PlatformPlan>('')
  const [status, setStatus] = useState<'' | PlatformTenantStatus>('')
  const [page, setPage] = useState(0)
  const q = useDebounce(search.trim(), 300)
  const query = usePlatformTenantsQuery({ q, plan, status, page, size: PAGE_SIZE })

  const columns: Column<PlatformTenantItem>[] = [
    { header: p.colName, cell: (item) => <span className="font-semibold text-on-surface">{item.name}</span> },
    {
      header: p.colOwner,
      cell: (item) => (
        <div className="min-w-0">
          <div className="truncate">{item.ownerName}</div>
          <div className="truncate text-xs text-on-surface-variant">{item.ownerEmail}</div>
        </div>
      ),
    },
    { header: p.colPlan, cell: (item) => labelOf(t.platform.plans, item.effectivePlan) },
    { header: p.colUntil, cell: (item) => (item.activeUntil ? formatDate(item.activeUntil, false) : '-') },
    { header: p.colOutlets, cell: (item) => `${item.outletsActive} / ${item.outletsAllowed}` },
    {
      header: p.colStatus,
      cell: (item) => (
        <Badge variant={TENANT_STATUS_VARIANT[item.status] ?? 'default'} size="sm">
          {labelOf(t.platform.tenantStatus, item.status)}
        </Badge>
      ),
    },
    {
      header: '',
      cell: (item) => (
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation()
            navigate(`/platform/tenants/${item.id}`)
          }}
          aria-label={p.openDetail.replace('{name}', item.name)}
          className="cursor-pointer text-xs font-semibold text-primary hover:underline"
        >
          {p.detail}
        </button>
      ),
    },
  ]

  const data = query.data

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-on-surface">{p.title}</h1>
        <p className="text-sm text-on-surface-variant">{p.subtitle}</p>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        <Input
          label={p.search}
          placeholder={p.searchPlaceholder}
          value={search}
          leftIcon={<Search className="h-4 w-4" aria-hidden="true" />}
          onChange={(event) => {
            setSearch(event.target.value)
            setPage(0)
          }}
        />
        <Select
          label={p.filterPlan}
          value={plan}
          onChange={(event) => {
            setPlan(event.target.value as '' | PlatformPlan)
            setPage(0)
          }}
          options={[{ label: p.all, value: '' }, ...PLATFORM_PLANS.map((value) => ({ label: t.platform.plans[value], value }))]}
        />
        <Select
          label={p.filterStatus}
          value={status}
          onChange={(event) => {
            setStatus(event.target.value as '' | PlatformTenantStatus)
            setPage(0)
          }}
          options={[{ label: p.all, value: '' }, ...TENANT_STATUSES.map((value) => ({ label: t.platform.tenantStatus[value], value }))]}
        />
      </div>

      {query.isError && (
        <p role="alert" className="text-sm text-error">
          {getErrorMessage(query.error) || p.loadFailed}
        </p>
      )}

      <Table
        columns={columns}
        data={data?.items ?? []}
        isLoading={query.isLoading}
        emptyMessage={p.empty}
        onRowClick={(item) => navigate(`/platform/tenants/${item.id}`)}
      />
      <Pagination
        currentPage={page + 1}
        totalPages={totalPages(data?.total ?? 0, PAGE_SIZE)}
        totalItems={data?.total ?? 0}
        pageSize={PAGE_SIZE}
        onPageChange={(next) => setPage(next - 1)}
      />
    </div>
  )
}
