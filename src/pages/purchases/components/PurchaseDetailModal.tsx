import React from 'react'
import { Modal } from '@/components/common/Modal'
import { Button } from '@/components/common/Button'
import { LoadingSpinner } from '@/components/feedback/LoadingSpinner'
import { useLocale } from '@/context/LocaleContext'
import { usePurchaseQuery } from '@/api/purchase.api'
import { getErrorMessage } from '@/api/client'

interface Props {
  purchaseId: string | null
  onClose: () => void
}

export const PurchaseDetailModal: React.FC<Props> = ({ purchaseId, onClose }) => {
  const { t, formatCurrency, formatDate, locale } = useLocale()
  const p = t.purchasesPage.detail
  const query = usePurchaseQuery(purchaseId)
  const purchase = query.data

  return (
    <Modal isOpen={purchaseId !== null} onClose={onClose} title={p.title} maxWidth="2xl">
      {query.isLoading ? (
        <LoadingSpinner variant="minimal" />
      ) : query.isError || !purchase ? (
        <p className="text-sm text-error" role="alert">
          {getErrorMessage(query.error) || p.loadFailed}
        </p>
      ) : (
        <div className="space-y-4">
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <dt className="text-on-surface-variant">{p.date}</dt>
              <dd className="font-semibold text-on-surface">{formatDate(purchase.purchasedOn, false)}</dd>
            </div>
            <div>
              <dt className="text-on-surface-variant">{p.supplier}</dt>
              <dd className="font-semibold text-on-surface">{purchase.supplierName ?? t.purchasesPage.noSupplier}</dd>
            </div>
            {purchase.note && (
              <div className="sm:col-span-2">
                <dt className="text-on-surface-variant">{p.note}</dt>
                <dd className="text-on-surface">{purchase.note}</dd>
              </div>
            )}
            {purchase.actorName && (
              <div className="sm:col-span-2">
                <dt className="text-on-surface-variant">{p.recordedBy}</dt>
                <dd className="text-on-surface">
                  {purchase.actorName} · {formatDate(purchase.createdAt)}
                </dd>
              </div>
            )}
          </dl>

          <div className="rounded-xl border border-outline-variant/40 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-surface-container text-on-surface-variant font-bold uppercase tracking-wider text-[11px]">
                <tr>
                  <th className="py-2.5 px-3">{p.colItem}</th>
                  <th className="py-2.5 px-3 text-right">{p.colQuantity}</th>
                  <th className="py-2.5 px-3 text-right">{p.colUnitCost}</th>
                  <th className="py-2.5 px-3 text-right">{p.colLineTotal}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/20">
                {purchase.lines.map((l) => (
                  <tr key={l.movementId}>
                    <td className="py-2.5 px-3 font-semibold text-on-surface">{l.name}</td>
                    <td className="py-2.5 px-3 text-right font-mono">
                      {l.quantity.toLocaleString(locale)} {l.unit}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono">{formatCurrency(l.unitCost)}</td>
                    <td className="py-2.5 px-3 text-right font-mono font-bold">{formatCurrency(l.lineTotal)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-sm font-bold text-on-surface">{p.total}</span>
            <span className="text-lg font-bold font-mono text-on-surface">{formatCurrency(purchase.total)}</span>
          </div>

          <div className="flex justify-end">
            <Button type="button" variant="outline" onClick={onClose}>
              {p.close}
            </Button>
          </div>
        </div>
      )}
    </Modal>
  )
}
