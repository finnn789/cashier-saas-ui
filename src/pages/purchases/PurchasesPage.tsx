import React, { useState } from 'react'
import { Plus } from 'lucide-react'
import { Button } from '@/components/common/Button'
import { EmptyState } from '@/components/feedback/EmptyState'
import { LoadingSpinner } from '@/components/feedback/LoadingSpinner'
import { useLocale } from '@/context/LocaleContext'
import { usePurchasesQuery } from '@/api/purchase.api'
import { getErrorMessage } from '@/api/client'
import { PurchaseFormModal } from './components/PurchaseFormModal'
import { PurchaseDetailModal } from './components/PurchaseDetailModal'

export const PurchasesPage: React.FC = () => {
  const { t, formatCurrency, formatDate } = useLocale()
  const p = t.purchasesPage
  const query = usePurchasesQuery()
  const [showForm, setShowForm] = useState(false)
  const [detailId, setDetailId] = useState<string | null>(null)

  const purchases = query.data?.pages.flat() ?? []

  return (
    <div className="space-y-6 max-w-[1400px] mx-auto pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-on-surface">{p.title}</h1>
          <p className="text-sm text-on-surface-variant mt-1">{p.subtitle}</p>
        </div>
        <Button leftIcon={<Plus className="w-4 h-4" />} onClick={() => setShowForm(true)} className="self-start sm:self-auto">
          {p.addButton}
        </Button>
      </div>

      {query.isLoading ? (
        <LoadingSpinner variant="minimal" message={p.loading} />
      ) : query.isError ? (
        <p className="text-sm text-error" role="alert">
          {getErrorMessage(query.error) || p.loadFailed}
        </p>
      ) : purchases.length === 0 ? (
        <EmptyState
          title={p.empty}
          description={p.emptyHint}
          actionLabel={p.addButton}
          onAction={() => setShowForm(true)}
        />
      ) : (
        <>
          <div className="rounded-2xl border border-outline-variant/40 bg-surface-container-low overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-surface-container text-on-surface-variant font-bold uppercase tracking-wider text-[11px]">
                  <tr>
                    <th className="py-3.5 px-4 sm:px-6">{p.colDate}</th>
                    <th className="py-3.5 px-4">{p.colSupplier}</th>
                    <th className="py-3.5 px-4">{p.colLines}</th>
                    <th className="py-3.5 px-4 text-right">{p.colTotal}</th>
                    <th className="py-3.5 px-4 sm:px-6">{p.colActor}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/20">
                  {purchases.map((row) => (
                    <tr key={row.purchaseId} className="hover:bg-surface-container/40 transition-colors">
                      <td className="py-3.5 px-4 sm:px-6">
                        <button
                          type="button"
                          onClick={() => setDetailId(row.purchaseId)}
                          aria-label={p.viewDetail.replace('{date}', formatDate(row.purchasedOn, false))}
                          className="font-semibold text-primary hover:underline cursor-pointer"
                        >
                          {formatDate(row.purchasedOn, false)}
                        </button>
                      </td>
                      <td className="py-3.5 px-4 text-on-surface">{row.supplierName ?? p.noSupplier}</td>
                      <td className="py-3.5 px-4 text-xs text-on-surface-variant">
                        {p.linesCount.replace('{count}', String(row.lineCount))}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-bold text-on-surface">
                        {formatCurrency(row.total)}
                      </td>
                      <td className="py-3.5 px-4 sm:px-6 text-xs text-on-surface-variant">{row.actorName ?? '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          {query.hasNextPage && (
            <div className="flex justify-center">
              <Button variant="outline" onClick={() => query.fetchNextPage()} isLoading={query.isFetchingNextPage}>
                {query.isFetchingNextPage ? p.loadingMore : p.loadMore}
              </Button>
            </div>
          )}
        </>
      )}

      <PurchaseFormModal isOpen={showForm} onClose={() => setShowForm(false)} />
      <PurchaseDetailModal purchaseId={detailId} onClose={() => setDetailId(null)} />
    </div>
  )
}

export default PurchasesPage
