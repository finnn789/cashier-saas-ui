import React, { useState } from 'react'
import { Banknote, CreditCard } from 'lucide-react'
import {
  usePayFnbOrderMutation,
  useCancelFnbOrderMutation,
  usePaymentLabelsQuery,
  generateIdempotencyKey,
} from '@/api/fnbOrder.api'
import { getErrorMessage } from '@/api/client'
import { Button } from '@/components/common/Button'
import { Modal } from '@/components/common/Modal'
import { useLocale } from '@/context/LocaleContext'
import { cn } from '@/utils/cn'
import type { FnbDiscountResponse, FnbPaymentResponse, FnbStaffOrderResponse } from '@/types/fnbOrder'
import { calcChange, quickCashAmounts } from '../cart'
import { DiscountModal } from './DiscountModal'

const CASH = 'cash'

interface Props {
  order: FnbStaffOrderResponse
  onPaid: (payment: FnbPaymentResponse, methodLabel: string) => void
  /** Modal closed without paying: the order stays OPEN on the server (held). */
  onHold: () => void
  /** Order was cancelled on the server; return to the cart. */
  onCancelled: () => void
  /** ORDER_DISCOUNT; the server caps cashier discounts. */
  canDiscount: boolean
  onDiscounted: (result: FnbDiscountResponse) => void
}

export const PaymentModal: React.FC<Props> = ({ order, onPaid, onHold, onCancelled, canDiscount, onDiscounted }) => {
  const { t, formatCurrency } = useLocale()
  const p = t.pos.page
  const pay = usePayFnbOrderMutation()
  const cancel = useCancelFnbOrderMutation()
  const labelsQuery = usePaymentLabelsQuery()
  const labels = labelsQuery.data ?? []
  // One key per payment intent: a retry after a network error cannot charge twice; a different method is a new intent.
  const [idempotencyKey, setIdempotencyKey] = useState(() => generateIdempotencyKey('pay'))
  // CASH or the id of a payment label.
  const [method, setMethod] = useState<string>(CASH)
  const [tendered, setTendered] = useState(order.total)
  const [error, setError] = useState<string | null>(null)
  const [discountOpen, setDiscountOpen] = useState(false)

  const busy = pay.isPending || cancel.isPending
  const label = labels.find((l) => l.id === method)
  const isCash = !label
  const received = isCash ? tendered : order.total
  const change = calcChange(order.total, received)
  const short = isCash && tendered < order.total

  const select = (next: string) => {
    if (next === method) return
    setMethod(next)
    setIdempotencyKey(generateIdempotencyKey('pay'))
  }

  const confirm = async () => {
    if (busy || short) return
    setError(null)
    try {
      const payment = await pay.mutateAsync({
        orderId: order.orderId,
        request: label
          ? { method: 'MANUAL_NON_CASH', labelId: label.id, amountTendered: received, idempotencyKey }
          : { method: 'CASH', amountTendered: received, idempotencyKey },
      })
      onPaid(payment, label?.name ?? p.cash)
    } catch (e) {
      setError(`${p.payError}: ${getErrorMessage(e)}`)
    }
  }

  const abort = async () => {
    if (busy) return
    setError(null)
    try {
      await cancel.mutateAsync({ orderId: order.orderId })
      onCancelled()
    } catch (e) {
      setError(`${p.cancelError}: ${getErrorMessage(e)}`)
    }
  }

  const option = (key: string, text: string, Icon: typeof Banknote) => (
    <button
      key={key}
      type="button"
      role="radio"
      aria-checked={method === key}
      disabled={busy}
      onClick={() => select(key)}
      className={cn(
        'flex cursor-pointer items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition-colors disabled:opacity-50',
        method === key ? 'bg-primary text-on-primary' : 'text-on-surface hover:bg-surface-container-high',
      )}
    >
      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span className="truncate">{text}</span>
    </button>
  )

  return (
    // Escape, backdrop and X never cancel the order: it stays held and can be paid later.
    <Modal isOpen onClose={() => !busy && !discountOpen && onHold()} title={p.payTitle} maxWidth="lg">
      <div className="space-y-5">
        <div className="rounded-2xl bg-surface-container-low px-5 py-4">
          <p className="text-xs text-on-surface-variant">{p.payTotal}</p>
          <p className="text-4xl font-bold tracking-tight text-on-surface">{formatCurrency(order.total)}</p>
          {order.discountAmount > 0 && (
            <p className="mt-1 text-xs text-on-surface-variant">
              {p.discountLine}: -{formatCurrency(order.discountAmount)}
            </p>
          )}
          {canDiscount && order.discountAmount <= 0 && (
            <Button variant="outline" size="sm" className="mt-3" disabled={busy} onClick={() => setDiscountOpen(true)}>
              {p.discountButton}
            </Button>
          )}
        </div>

        <div>
          <p id="pay-method-label" className="mb-2 text-xs font-semibold text-on-surface-variant">{p.payMethod}</p>
          <div role="radiogroup" aria-labelledby="pay-method-label" className="grid grid-cols-2 gap-1 rounded-xl bg-surface-container-low p-1 sm:grid-cols-3">
            {option(CASH, p.cash, Banknote)}
            {labels.map((l) => option(l.id, l.name, CreditCard))}
          </div>
          {labelsQuery.error ? (
            <p role="alert" className="mt-2 text-xs font-medium text-error">
              {p.labelsError}: {getErrorMessage(labelsQuery.error)}
            </p>
          ) : (
            !labelsQuery.isLoading &&
            labels.length === 0 && <p className="mt-2 text-xs text-on-surface-variant">{p.noLabels}</p>
          )}
        </div>

        {isCash ? (
          <div className="space-y-3">
            <label htmlFor="pay-tendered" className="block text-xs font-semibold text-on-surface-variant">
              {p.cashReceived}
            </label>
            <input
              id="pay-tendered"
              inputMode="numeric"
              disabled={busy}
              value={tendered ? formatCurrency(tendered) : ''}
              onChange={(e) => setTendered(Number(e.target.value.replace(/\D/g, '')) || 0)}
              aria-invalid={short}
              className="block w-full rounded-xl border-2 border-primary bg-surface-card px-4 py-3 text-2xl font-bold text-on-surface outline-none"
            />
            <div className="grid grid-cols-3 gap-2">
              {quickCashAmounts(order.total).map((amount, i) => (
                <button
                  key={amount}
                  type="button"
                  disabled={busy}
                  onClick={() => setTendered(amount)}
                  className={cn(
                    'cursor-pointer rounded-lg border px-2 py-2 text-sm font-medium transition-colors disabled:opacity-50',
                    tendered === amount
                      ? 'border-primary bg-primary-fixed text-on-primary-fixed'
                      : 'border-outline-variant bg-surface-card text-on-surface hover:bg-surface-container',
                  )}
                >
                  {i === 0 ? p.exactCash : formatCurrency(amount)}
                </button>
              ))}
            </div>
            <div className={cn('flex items-center justify-between rounded-xl px-5 py-3', short ? 'bg-error-container' : 'bg-primary-fixed')}>
              <span className="text-sm text-on-surface">{p.change}</span>
              <span className="text-2xl font-bold text-on-surface">{formatCurrency(change)}</span>
            </div>
            {short && <p className="text-xs font-medium text-error">{p.shortage}</p>}
          </div>
        ) : (
          <p className="rounded-xl bg-tertiary-fixed px-4 py-3 text-sm text-on-tertiary-fixed-variant">{p.nonCashNote}</p>
        )}

        {error && (
          <div role="alert" className="rounded-xl bg-error-container px-3.5 py-3 text-sm font-medium text-on-error-container">
            {error}
          </div>
        )}

        <div className="grid grid-cols-[1fr_2fr] gap-3">
          <Button variant="secondary" size="lg" disabled={busy} isLoading={cancel.isPending} onClick={abort}>
            {p.cancel}
          </Button>
          <Button size="lg" disabled={short || busy} isLoading={pay.isPending} onClick={confirm}>
            {p.confirmPay}
          </Button>
        </div>
        <p className="text-center text-xs text-on-surface-variant">{p.closeHint}</p>
      </div>
      {discountOpen && (
        <DiscountModal
          orderId={order.orderId}
          onClose={() => setDiscountOpen(false)}
          onApplied={(result) => {
            setDiscountOpen(false)
            onDiscounted(result)
          }}
        />
      )}
    </Modal>
  )
}
