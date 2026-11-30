import React, { useState } from 'react'
import { ChevronLeft, ChevronRight, Search } from 'lucide-react'
import { useFnbStaffOrdersQuery } from '@/api/fnbOrder.api'
import { useDownloadSalesCsvMutation } from '@/api/report.api'
import { getErrorMessage } from '@/api/client'
import { Button } from '@/components/common/Button'
import { EmptyState } from '@/components/feedback/EmptyState'
import { LoadingSpinner } from '@/components/feedback/LoadingSpinner'
import { useAuth } from '@/context/AuthContext'
import { useLocale } from '@/context/LocaleContext'
import { useDebounce } from '@/hooks/useDebounce'
import { cn } from '@/utils/cn'
import type { FnbOrderStatus, FnbServiceType, FnbStaffOrderResponse } from '@/types/fnbOrder'
import { TransactionDetailModal } from './components/TransactionDetailModal'

const PAGE_SIZE = 10

type StatusTab = 'ALL' | FnbOrderStatus
type ServiceFilter = 'ALL' | FnbServiceType

const chipClass = (active: boolean) =>
  cn(
    'cursor-pointer rounded-full border px-4 py-1.5 text-sm font-medium transition-colors',
    active
      ? 'border-primary bg-primary-fixed text-on-primary-fixed'
      : 'border-outline-variant bg-surface-card text-on-surface-variant hover:bg-surface-container',
  )

const STATUS_CHIP: Record<FnbOrderStatus, string> = {
  OPEN: 'bg-[#FCE8B2] text-[#6B4F00]', // no warning token in theme
  COMPLETED: 'bg-primary-fixed text-on-primary-fixed',
  CANCELLED: 'bg-error-container text-on-error-container',
}

export const TransactionsPage: React.FC = () => {
  const { t, locale, formatCurrency } = useLocale()
  const { can } = useAuth()
  const l =t.transactions.listPage
  const [tab, setTab] = useState<StatusTab>('ALL')
  const [service, setService] = useState<ServiceFilter>('ALL')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0) // backend pages are 0-based
  const [selectedId, setSelectedId] = useState<string | undefined>()

  const debouncedSearch = useDebounce(search.trim(), 300)
  const orders = useFnbStaffOrdersQuery(
    {
      page,
      size: PAGE_SIZE,
      status: tab === 'ALL' ? undefined : tab,
      serviceType: service === 'ALL' ? undefined : service,
      search: debouncedSearch || undefined,
    },
    { poll: true },
  )
  const csv = useDownloadSalesCsvMutation()

  const items = orders.data?.orders ?? []
  const hasNext = orders.data?.hasNext ?? false

  const resetPage = <T,>(setter: (v: T) => void) => (v: T) => {
    setter(v)
    setPage(0)
  }

  const statusLabel: Record<FnbOrderStatus, string> = {
    OPEN: l.statusOpen,
    COMPLETED: l.statusCompleted,
    CANCELLED: l.statusCancelled,
  }
  const tabs: { key: StatusTab; label: string }[] = [
    { key: 'ALL', label: l.tabAll },
    { key: 'OPEN', label: l.tabOpen },
    { key: 'COMPLETED', label: l.tabCompleted },
    { key: 'CANCELLED', label: l.tabCancelled },
  ]
  const services: { key: ServiceFilter; label: string }[] = [
    { key: 'ALL', label: l.allServices },
    { key: 'DINE_IN', label: l.dineIn },
    { key: 'TAKEAWAY', label: l.takeaway },
  ]

  const timeFmt = new Intl.DateTimeFormat(locale, { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
  const time = (o: FnbStaffOrderResponse) => {
    const d = new Date(o.createdAt)
    return isNaN(d.getTime()) ? '-' : timeFmt.format(d)
  }
  const serviceLabel = (o: FnbStaffOrderResponse) => (o.serviceType === 'DINE_IN' ? l.dineIn : l.takeaway)
  const itemCount = (o: FnbStaffOrderResponse) =>
    l.itemsCount.replace('{count}', String(o.items.reduce((n, i) => n + i.quantity, 0)))
  const chip = (o: FnbStaffOrderResponse) => (
    <span className={cn('inline-flex rounded-full px-3 py-1 text-xs font-medium', STATUS_CHIP[o.status])}>
      {statusLabel[o.status] ?? o.status}
    </span>
  )

  let body: React.ReactNode
  if (orders.isLoading) {
    body = <LoadingSpinner variant="minimal" />
  } else if (orders.error) {
    body = (
      <div role="alert" className="m-4 rounded-xl bg-error-container px-3.5 py-3 text-sm font-medium text-on-error-container">
        {getErrorMessage(orders.error)}
      </div>
    )
  } else if (items.length === 0) {
    body = (
      <div className="p-4">
        <EmptyState title={l.emptyTitle} description={l.emptyDescription} />
      </div>
    )
  } else {
    body = (
      <>
        <table className="hidden w-full text-left text-sm md:table">
          <thead className="bg-surface-container-low text-xs text-on-surface-variant">
            <tr>
              {[l.colReceipt, l.colService, l.colTotal, l.colPayment, l.colItems, l.colCashier, l.colStatus].map((h) => (
                <th key={h} scope="col" className="px-5 py-3 font-normal">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-surface-container-high">
            {items.map((o) => (
              <tr key={o.orderId} onClick={() => setSelectedId(o.orderId)} className="cursor-pointer hover:bg-surface-container-low">
                <td className="px-5 py-3 font-semibold">
                  <button type="button" className="cursor-pointer text-left" onClick={() => setSelectedId(o.orderId)}>
                    {o.orderNumber} · {time(o)}
                  </button>
                </td>
                <td className="px-5 py-3 text-on-surface-variant">{serviceLabel(o)}</td>
                <td className="px-5 py-3 font-semibold">{formatCurrency(o.total)}</td>
                <td className="px-5 py-3">{o.paymentMethodName ?? '—'}</td>
                <td className="px-5 py-3">{itemCount(o)}</td>
                <td className="px-5 py-3">{o.cashierName ?? '—'}</td>
                <td className="px-5 py-3">{chip(o)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <ul className="divide-y divide-surface-container-high md:hidden">
          {items.map((o) => (
            <li key={o.orderId}>
              <button type="button" onClick={() => setSelectedId(o.orderId)} className="flex w-full cursor-pointer flex-col gap-1 px-4 py-3 text-left">
                <span className="flex items-start justify-between gap-2">
                  <span className="font-semibold text-on-surface">{o.orderNumber} · {time(o)}</span>
                  {chip(o)}
                </span>
                <span className="text-xs text-on-surface-variant">
                  {serviceLabel(o)} · {itemCount(o)} · {o.paymentMethodName ?? '—'} · {o.cashierName ?? '—'}
                </span>
                <span className="text-sm font-semibold">{formatCurrency(o.total)}</span>
              </button>
            </li>
          ))}
        </ul>
      </>
    )
  }

  return (
    <div className="space-y-4 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" className="inline-flex flex-wrap rounded-xl bg-surface-container p-1">
          {tabs.map(({ key, label }) => (
            <button
              key={key}
              role="tab"
              aria-selected={tab === key}
              onClick={() => resetPage(setTab)(key)}
              className={cn(
                'cursor-pointer rounded-lg px-4 py-1.5 text-sm',
                tab === key ? 'bg-primary font-semibold text-on-primary' : 'text-on-surface-variant hover:text-on-surface',
              )}
            >
              {label}
            </button>
          ))}
        </div>
        {can('TRANSACTION_EXPORT') && (
          <Button
            variant="outline"
            isLoading={csv.isPending}
            onClick={() => csv.mutate({ orderStatus: tab === 'ALL' ? undefined : tab })}
          >
            {csv.isPending ? l.exporting : l.exportCsv}
          </Button>
        )}
      </div>

      {csv.error && (
        <div role="alert" className="rounded-xl bg-error-container px-3.5 py-3 text-sm font-medium text-on-error-container">
          {getErrorMessage(csv.error)}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-outline" />
          <input
            type="search"
            value={search}
            onChange={(e) => resetPage(setSearch)(e.target.value)}
            placeholder={l.searchPlaceholder}
            aria-label={l.searchPlaceholder}
            className="block w-full rounded-xl border border-outline-variant bg-surface-card py-2.5 pl-10 pr-3.5 text-sm text-on-surface outline-none placeholder:text-outline focus:border-primary"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {services.map(({ key, label }) => (
            <button key={key} type="button" aria-pressed={service === key} className={chipClass(service === key)} onClick={() => resetPage(setService)(key)}>
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-outline-variant bg-surface-card">
        {body}
        {(items.length > 0 || page > 0) && !orders.isLoading && !orders.error && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-surface-container-high px-5 py-3 text-xs text-on-surface-variant">
            <span>{l.showing.replace('{count}', String(items.length))}</span>
            <nav aria-label="pagination" className="flex items-center gap-2">
              <button type="button" aria-label={l.prevPage} disabled={page <= 0} onClick={() => setPage(page - 1)} className="cursor-pointer rounded-lg p-1.5 hover:bg-surface-container disabled:opacity-40">
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span>{l.page.replace('{page}', String(page + 1))}</span>
              <button type="button" aria-label={l.nextPage} disabled={!hasNext} onClick={() => setPage(page + 1)} className="cursor-pointer rounded-lg p-1.5 hover:bg-surface-container disabled:opacity-40">
                <ChevronRight className="h-4 w-4" />
              </button>
            </nav>
          </div>
        )}
      </div>

      <TransactionDetailModal orderId={selectedId} onClose={() => setSelectedId(undefined)} />
    </div>
  )
}
