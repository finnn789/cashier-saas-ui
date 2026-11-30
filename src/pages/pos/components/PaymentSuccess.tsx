import React from 'react'
import { Check, Printer } from 'lucide-react'
import { useFnbReceiptQuery } from '@/api/fnbOrder.api'
import { getErrorMessage } from '@/api/client'
import { Button } from '@/components/common/Button'
import { LoadingSpinner } from '@/components/feedback/LoadingSpinner'
import { useToast } from '@/components/notification'
import { useLocale } from '@/context/LocaleContext'
import type { FnbPaymentResponse, FnbReceiptResponse } from '@/types/fnbOrder'

interface Props {
  orderNumber: string
  payment: FnbPaymentResponse
  methodLabel: string
  onNew: () => void
}

const Line: React.FC<{ label: string; value: string; strong?: boolean }> = ({ label, value, strong }) => (
  <div className={strong ? 'flex justify-between font-bold text-on-surface' : 'flex justify-between'}>
    <span>{label}</span>
    <span>{value}</span>
  </div>
)

const Receipt: React.FC<{ r: FnbReceiptResponse; methodLabel: string }> = ({ r, methodLabel }) => {
  const { t, formatCurrency, formatDate } = useLocale()
  const p = t.pos.page
  return (
    <article
      aria-label={r.receiptNumber}
      className="w-full max-w-xs space-y-3 rounded-2xl border border-outline-variant/60 bg-surface-card p-5 text-xs text-on-surface-variant shadow-[0_8px_30px_rgba(0,0,0,0.08)]"
    >
      <header className="space-y-0.5 border-b border-outline-variant/60 pb-3 text-center">
        <h3 className="text-base font-bold text-on-surface">{r.merchantName}</h3>
        <p>{r.outletName}</p>
        {r.outletAddress && <p>{r.outletAddress}</p>}
        {r.outletPhone && <p>{r.outletPhone}</p>}
      </header>
      <div className="space-y-0.5 border-b border-outline-variant/60 pb-3">
        <Line label={p.receiptNo} value={r.receiptNumber} />
        <Line label={p.receiptDate} value={formatDate(r.paidAt)} />
        <Line label={p.receiptCashier} value={r.receivedBy} />
      </div>
      <ul className="space-y-1.5 border-b border-outline-variant/60 pb-3">
        {r.items.map((it, i) => (
          <li key={i}>
            <Line label={`${it.quantity}x ${it.productName}`} value={formatCurrency(it.totalPrice)} />
            {it.note && <p className="pl-3">{it.note}</p>}
          </li>
        ))}
      </ul>
      <div className="space-y-0.5 border-b border-outline-variant/60 pb-3">
        <Line label={p.receiptSubtotal} value={formatCurrency(r.subtotal)} />
        {r.discountAmount > 0 && <Line label={p.receiptDiscount} value={`-${formatCurrency(r.discountAmount)}`} />}
        {r.taxAmount > 0 && <Line label={p.receiptTax} value={formatCurrency(r.taxAmount)} />}
        {r.serviceChargeAmount > 0 && <Line label={p.receiptService} value={formatCurrency(r.serviceChargeAmount)} />}
        <div className="pt-1 text-sm">
          <Line strong label={p.total.toUpperCase()} value={formatCurrency(r.total)} />
        </div>
        <Line label={methodLabel} value={formatCurrency(r.tendered)} />
        <Line label={p.change} value={formatCurrency(r.changeAmount)} />
      </div>
      <footer className="text-center">
        <p>{p.receiptThanks}</p>
        <p>{p.receiptKeep}</p>
      </footer>
    </article>
  )
}

export const PaymentSuccess: React.FC<Props> = ({ orderNumber, payment, methodLabel, onNew }) => {
  const { t, formatCurrency } = useLocale()
  const p = t.pos.page
  const toast = useToast()
  const receipt = useFnbReceiptQuery(payment.orderId)

  // Prints the backend-rendered receipt HTML in its own window (no app chrome).
  const print = () => {
    const html = receipt.data?.html
    if (!html) return
    const w = window.open('', '_blank')
    if (!w) {
      toast.error(p.printReceipt, p.printBlocked)
      return
    }
    w.document.write(html)
    w.document.close()
    w.focus()
    w.print()
  }

  return (
    <div className="mx-auto grid max-w-4xl items-center gap-8 py-6 md:grid-cols-2">
      <div className="space-y-5">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary-fixed text-primary">
          <Check className="h-8 w-8" aria-hidden="true" />
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-on-surface">{p.successTitle}</h1>
        <p className="text-sm text-on-surface-variant">{p.successDesc.replace('{number}', orderNumber)}</p>
        <div className="space-y-2 rounded-2xl border border-outline-variant/60 bg-surface-card p-5 text-sm text-on-surface-variant">
          <Line label={p.method} value={methodLabel} />
          <Line label={p.total} value={formatCurrency(payment.amountPaid - payment.changeAmount)} />
          <Line label={p.tendered} value={formatCurrency(payment.amountPaid)} />
          <div className="flex justify-between rounded-xl bg-primary-fixed px-4 py-2.5 font-bold text-on-surface">
            <span>{p.change}</span>
            <span className="text-lg">{formatCurrency(payment.changeAmount)}</span>
          </div>
        </div>
        {payment.stockWarnings && payment.stockWarnings.length > 0 && (
          <div role="alert" className="rounded-xl bg-tertiary-fixed px-3.5 py-3 text-sm font-medium text-on-tertiary-fixed-variant">
            {p.stockWarning.replace('{items}', payment.stockWarnings.join(', '))}
          </div>
        )}
        <div className="grid gap-3 sm:grid-cols-2">
          <Button variant="secondary" size="lg" disabled={!receipt.data?.html} onClick={print} leftIcon={<Printer className="h-4 w-4" />}>
            {p.printReceipt}
          </Button>
          <Button size="lg" onClick={onNew}>
            {p.newTransaction}
          </Button>
        </div>
      </div>

      <div className="flex justify-center">
        {receipt.isLoading ? (
          <LoadingSpinner variant="inline" message={p.receiptLoading} />
        ) : receipt.error ? (
          <div role="alert" className="rounded-xl bg-error-container px-3.5 py-3 text-sm font-medium text-on-error-container">
            {p.receiptError}: {getErrorMessage(receipt.error)}
          </div>
        ) : receipt.data ? (
          <Receipt r={receipt.data} methodLabel={methodLabel} />
        ) : null}
      </div>
    </div>
  )
}
