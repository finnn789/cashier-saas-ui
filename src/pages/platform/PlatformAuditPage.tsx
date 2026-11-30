import React, { useState } from 'react'
import { Table, type Column } from '@/components/common/Table'
import { Pagination } from '@/components/common/Pagination'
import { useLocale } from '@/context/LocaleContext'
import { getErrorMessage } from '@/api/client'
import { usePlatformAuditQuery, type PlatformAuditItem } from '@/api/platform.api'
import { AUDIT_PAGE_SIZE, totalPages } from './platformUtils'

export const PlatformAuditPage: React.FC = () => {
  const { t, formatDate } = useLocale()
  const p = t.platform.audit
  const [page, setPage] = useState(0)
  const query = usePlatformAuditQuery({ page, size: AUDIT_PAGE_SIZE })
  const data = query.data

  const columns: Column<PlatformAuditItem>[] = [
    { header: p.colTime, cell: (item) => formatDate(item.createdAt) },
    { header: p.colActor, accessorKey: 'actorName' },
    { header: p.colAction, cell: (item) => <span className="font-mono text-xs">{item.action}</span> },
    { header: p.colTenant, accessorKey: 'tenantName' },
    { header: p.colReason, cell: (item) => item.reason ?? '-', className: 'max-w-xs whitespace-normal break-words' },
  ]

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-on-surface">{p.title}</h1>
        <p className="text-sm text-on-surface-variant">{p.subtitle}</p>
      </div>
      {query.isError && (
        <p role="alert" className="text-sm text-error">
          {getErrorMessage(query.error) || p.loadFailed}
        </p>
      )}
      <Table columns={columns} data={data?.items ?? []} isLoading={query.isLoading} emptyMessage={p.empty} />
      <Pagination
        currentPage={page + 1}
        totalPages={totalPages(data?.total ?? 0, AUDIT_PAGE_SIZE)}
        totalItems={data?.total ?? 0}
        pageSize={AUDIT_PAGE_SIZE}
        onPageChange={(next) => setPage(next - 1)}
      />
    </div>
  )
}
