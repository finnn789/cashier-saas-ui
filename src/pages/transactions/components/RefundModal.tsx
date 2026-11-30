import React, { useState } from 'react'
import { generateIdempotencyKey, useRefundFnbOrderMutation } from '@/api/fnbOrder.api'
import { getErrorMessage } from '@/api/client'
import { Button } from '@/components/common/Button'
import { Modal } from '@/components/common/Modal'
import { useLocale } from '@/context/LocaleContext'
import type { FnbRefundResponse } from '@/types/fnbOrder'

interface Props {
  orderId: string
  orderNumber: string
  onClose: () => void
}

export const RefundModal: React.FC<Props> = ({ orderId, orderNumber, onClose }) => {
  const { t, formatCurrency } = useLocale()
  const d = t.transactions.detailPanel
  const refund = useRefundFnbOrderMutation()
  // One key per refund intent: a retry after a network error cannot refund twice.
  const [idempotencyKey] = useState(() => generateIdempotencyKey('refund'))
  const [reason, setReason] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState<FnbRefundResponse | null>(null)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (refund.isPending) return
    if (!reason.trim()) {
      setError(d.refundReasonRequired)
      return
    }
    setError(null)
    try {
      setDone(await refund.mutateAsync({ orderId, request: { reason: reason.trim() }, idempotencyKey }))
    } catch (err) {
      setError(`${d.refundError}: ${getErrorMessage(err)}`)
    }
  }

  return (
    <Modal isOpen onClose={() => !refund.isPending && onClose()} title={d.refundTitle.replace('{number}', orderNumber)} maxWidth="md">
      {done ? (
        <div className="space-y-4">
          <p role="status" className="rounded-xl bg-primary-fixed px-4 py-3 text-sm font-medium text-on-primary-fixed">
            {d.refundDone.replace('{amount}', formatCurrency(done.amount))}
          </p>
          {done.stockWarnings?.length ? (
            <p className="rounded-xl bg-tertiary-fixed px-4 py-3 text-sm text-on-tertiary-fixed-variant">
              {d.refundStockWarning.replace('{items}', done.stockWarnings.join(', '))}
            </p>
          ) : null}
          <div className="flex justify-end">
            <Button onClick={onClose}>{d.close}</Button>
          </div>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <p className="rounded-xl bg-tertiary-fixed px-4 py-3 text-sm text-on-tertiary-fixed-variant">{d.refundNote}</p>
          <div className="space-y-1">
            <label htmlFor="refund-reason" className="text-xs font-bold text-on-surface">{d.refundReason}</label>
            <input
              id="refund-reason"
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
            <Button type="button" variant="outline" disabled={refund.isPending} onClick={onClose}>
              {d.close}
            </Button>
            <Button type="submit" isLoading={refund.isPending}>
              {d.refundConfirm}
            </Button>
          </div>
        </form>
      )}
    </Modal>
  )
}
