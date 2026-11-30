import React, { useState } from 'react'
import { Search } from 'lucide-react'
import { Input } from '@/components/common/Input'
import { Select } from '@/components/common/Select'
import { Pagination } from '@/components/common/Pagination'
import { useLocale } from '@/context/LocaleContext'
import { useDebounce } from '@/hooks/useDebounce'
import { getErrorMessage } from '@/api/client'
import type { InvoiceStatus } from '@/api/billing.api'
import { usePlatformInvoicesQuery } from '@/api/platform.api'
import { PlatformActionDialog, type PlatformAction } from './components/PlatformActionDialog'
import { PlatformInvoiceTable } from './components/PlatformInvoiceTable'
import { INVOICE_STATUSES, PAGE_SIZE, totalPages } from './platformUtils'

export const PlatformInvoicesPage: React.FC = () => {
  const { t } = useLocale()
  const p = t.platform.invoices
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<'' | InvoiceStatus>('')
  const [page, setPage] = useState(0)
  const [action, setAction] = useState<PlatformAction | null>(null)
  const q = useDebounce(search.trim(), 300)
  const query = usePlatformInvoicesQuery({ q, status, page, size: PAGE_SIZE })
  const data = query.data

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-on-surface">{p.title}</h1>
        <p className="text-sm text-on-surface-variant">{p.subtitle}</p>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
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
          label={p.filterStatus}
          value={status}
          onChange={(event) => {
            setStatus(event.target.value as '' | InvoiceStatus)
            setPage(0)
          }}
          options={[{ label: p.all, value: '' }, ...INVOICE_STATUSES.map((value) => ({ label: t.platform.invoiceStatus[value], value }))]}
        />
      </div>

      {query.isError && (
        <p role="alert" className="text-sm text-error">
          {getErrorMessage(query.error) || p.loadFailed}
        </p>
      )}

      <PlatformInvoiceTable invoices={data?.items ?? []} isLoading={query.isLoading} showTenant onAction={setAction} />
      <Pagination
        currentPage={page + 1}
        totalPages={totalPages(data?.total ?? 0, PAGE_SIZE)}
        totalItems={data?.total ?? 0}
        pageSize={PAGE_SIZE}
        onPageChange={(next) => setPage(next - 1)}
      />

      {action && <PlatformActionDialog action={action} onClose={() => setAction(null)} />}
    </div>
  )
}
