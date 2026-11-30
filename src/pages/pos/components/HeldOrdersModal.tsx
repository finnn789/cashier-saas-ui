import React, { useState } from 'react'
import { generateIdempotencyKey, useCancelFnbOrderMutation, useFnbStaffOrdersQuery } from '@/api/fnbOrder.api'
import { useProductsQuery } from '@/api/product.api'
import { getErrorMessage } from '@/api/client'
import { Button } from '@/components/common/Button'
import { Modal } from '@/components/common/Modal'
import { useToast } from '@/components/notification'
import { LoadingSpinner } from '@/components/feedback/LoadingSpinner'
import { useLocale } from '@/context/LocaleContext'
import type { FnbStaffOrderResponse } from '@/types/fnbOrder'
import { orderToCartLines, type CartLine } from '../cart'

interface Props {
  onClose: () => void
  /** Continue to payment with the held order as returned by the server. */
  onPay: (order: FnbStaffOrderResponse) => void
  /** Load the held order into the cart for editing. */
  onReopen: (order: FnbStaffOrderResponse, lines: CartLine[]) => void
}

// Same params as ProductGrid so both share one cached catalog.
const ALL_PRODUCTS = { limit: 500 }

export const HeldOrdersModal: React.FC<Props> = ({ onClose, onPay, onReopen }) => {
  const { t, formatCurrency } = useLocale()
  const toast = useToast()
  const p = t.pos.page
  const held = useFnbStaffOrdersQuery({ status: 'OPEN', paymentStatus: 'UNPAID', size: 50 })
  const products = useProductsQuery(ALL_PRODUCTS)
  const cancel = useCancelFnbOrderMutation()
  const [target, setTarget] = useState<FnbStaffOrderResponse | null>(null)
  const [reason, setReason] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [blocked, setBlocked] = useState<{ orderId: string; names: string[] } | null>(null)

  const orders = held.data?.orders ?? []

  const reopen = (o: FnbStaffOrderResponse) => {
    const { lines, blocked: names } = orderToCartLines(o, products.data?.items ?? [], () => generateIdempotencyKey('line'))
    if (names.length > 0) setBlocked({ orderId: o.orderId, names })
    else onReopen(o, lines)
  }

  const closeCancel = () => {
    setTarget(null)
    setReason('')
    setError(null)
  }

  const confirmCancel = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!target || cancel.isPending) return
    if (!reason.trim()) {
      setError(p.cancelReasonRequired)
      return
    }
    setError(null)
    try {
      await cancel.mutateAsync({ orderId: target.orderId, reason: reason.trim() })
      toast.success(p.title, p.cancelDone.replace('{number}', target.orderNumber))
      closeCancel()
    } catch (err) {
      setError(`${p.cancelError}: ${getErrorMessage(err)}`)
    }
  }

  let body: React.ReactNode
  if (held.isLoading) {
    body = <LoadingSpinner variant="minimal" />
  } else if (held.error) {
    body = (
      <div role="alert" className="rounded-xl bg-error-container px-3.5 py-3 text-sm font-medium text-on-error-container">
        {p.heldLoadError}: {getErrorMessage(held.error)}
      </div>
    )
  } else if (orders.length === 0) {
    body = <p className="py-6 text-center text-sm text-on-surface-variant">{p.heldEmpty}</p>
  } else {
    body = (
      <ul className="divide-y divide-surface-container-high rounded-xl border border-outline-variant">
        {orders.map((o) => (
          <li key={o.orderId} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-on-surface">{o.orderNumber}</p>
              <p className="text-xs text-on-surface-variant">
                {o.customerLabel || p.walkIn} · {p.heldItems.replace('{count}', String(o.items.reduce((n, i) => n + i.quantity, 0)))}
              </p>
              <p className="text-sm font-semibold text-on-surface">{formatCurrency(o.total)}</p>
              {o.discountAmount > 0 && <p className="text-xs text-on-surface-variant">{p.heldDiscounted}</p>}
              {blocked?.orderId === o.orderId && (
                <p role="alert" className="mt-1 text-xs font-medium text-error">
                  {p.reopenBlocked.replace('{items}', blocked.names.join(', '))}
                </p>
              )}
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => setTarget(o)}>
                {p.heldCancel}
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={o.discountAmount > 0 || products.isLoading || Boolean(products.error)}
                onClick={() => reopen(o)}
              >
                {p.heldReopen}
              </Button>
              <Button size="sm" onClick={() => onPay(o)}>
                {p.heldPay}
              </Button>
            </div>
          </li>
        ))}
      </ul>
    )
  }

  return (
    <>
      <Modal isOpen onClose={() => !target && onClose()} title={p.heldTitle} maxWidth="lg">
        <div className="space-y-4">
          {body}
          <div className="flex justify-end">
            <Button variant="outline" onClick={onClose}>
              {p.heldClose}
            </Button>
          </div>
        </div>
      </Modal>
      {target && (
        <Modal isOpen onClose={() => !cancel.isPending && closeCancel()} title={p.cancelTitle.replace('{number}', target.orderNumber)} maxWidth="md">
          <form onSubmit={confirmCancel} className="space-y-4">
            <div className="space-y-1">
              <label htmlFor="cancel-reason" className="text-xs font-bold text-on-surface">{p.cancelReason}</label>
              <input
                id="cancel-reason"
                maxLength={500}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="block w-full rounded-xl border border-outline-variant bg-surface-container-low px-3.5 py-2.5 text-sm text-on-surface outline-none focus:border-primary"
              />
            </div>
            {error && (
              <div role="alert" className="rounded-xl bg-error-container px-3.5 py-3 text-sm font-medium text-on-error-container">
                {error}
              </div>
            )}
            <div className="flex items-center justify-end gap-3">
              <Button type="button" variant="outline" disabled={cancel.isPending} onClick={closeCancel}>
                {p.cancelBack}
              </Button>
              <Button type="submit" isLoading={cancel.isPending}>
                {p.cancelConfirm}
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </>
  )
}
