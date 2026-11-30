import React, { useEffect, useState } from 'react'
import { Modal } from '@/components/common/Modal'
import { Button } from '@/components/common/Button'
import { LoadingSpinner } from '@/components/feedback/LoadingSpinner'
import { useToast } from '@/components/notification'
import { useLocale } from '@/context/LocaleContext'
import { getErrorMessage } from '@/api/client'
import { useCancelInvoiceMutation, useInvoiceQuery, useMockPayMutation, usePayInvoiceMutation } from '@/api/billing.api'
import type { MockPaymentOutcome } from '@/api/billing.api'

interface InvoicePanelProps {
  invoiceId: string
  contactUrl: string | null
  onClose: () => void
}

function formatRemaining(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000))
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${pad(Math.floor(total / 3600))}:${pad(Math.floor((total % 3600) / 60))}:${pad(total % 60)}`
}

export const InvoicePanel: React.FC<InvoicePanelProps> = ({ invoiceId, contactUrl, onClose }) => {
  const { t, formatCurrency, formatDate } = useLocale()
  const p = t.subscriptionPage.invoice
  const toast = useToast()
  const invoiceQuery = useInvoiceQuery(invoiceId)
  const pay = useMockPayMutation()
  const cancel = useCancelInvoiceMutation()
  const newLink = usePayInvoiceMutation()
  const [reason, setReason] = useState('')
  const [now, setNow] = useState(() => Date.now())
  const invoice = invoiceQuery.data
  const isIssued = invoice?.status === 'ISSUED'

  useEffect(() => {
    if (!isIssued) return
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [isIssued])

  const remaining = invoice ? new Date(invoice.dueAt).getTime() - now : 0
  const busy = pay.isPending || cancel.isPending || newLink.isPending
  const error = pay.error ?? cancel.error ?? newLink.error

  const runPay = (outcome: MockPaymentOutcome) => {
    pay.mutate(
      { invoiceId, outcome },
      {
        onSuccess: (result) => {
          if (result.status === 'PAID') toast.success(p.title, p.toast.paid)
          else toast.error(p.title, p.toast.failed)
        },
      },
    )
  }

  const runCancel = () => {
    cancel.mutate(
      { invoiceId, reason: reason.trim() },
      { onSuccess: () => toast.success(p.title, p.toast.cancelled) },
    )
  }

  return (
    <Modal
      isOpen
      onClose={onClose}
      title={invoice ? p.heading.replace('{number}', invoice.invoiceNumber) : p.title}
      maxWidth="lg"
    >
      <div className="space-y-4">
        {invoiceQuery.isLoading && <LoadingSpinner />}
        {invoiceQuery.isError && (
          <p role="alert" className="text-sm text-error">
            {getErrorMessage(invoiceQuery.error)}
          </p>
        )}

        {invoice && (
          <>
            <div className="flex items-center justify-between">
              <span className="text-2xl font-bold text-on-surface">{formatCurrency(Number(invoice.amountDue))}</span>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-primary-container text-on-primary-container">
                {p.status[invoice.status]}
              </span>
            </div>

            {isIssued && (
              <p className="text-xs text-on-surface-variant" aria-live="off">
                {remaining > 0
                  ? p.due.replace('{date}', formatDate(invoice.dueAt)).replace('{time}', formatRemaining(remaining))
                  : p.dueExpired}
              </p>
            )}
            {invoice.status === 'PAID' && invoice.subscriptionStartsAt && invoice.subscriptionEndsAt && (
              <p className="text-xs text-on-surface-variant">
                {p.activeRange
                  .replace('{start}', formatDate(invoice.subscriptionStartsAt, false))
                  .replace('{end}', formatDate(invoice.subscriptionEndsAt, false))}
              </p>
            )}

            {isIssued && invoice.mockPaymentEnabled && (
              <div className="rounded-xl border border-dashed border-primary/50 bg-primary/5 p-4 space-y-3">
                <h4 className="text-sm font-bold text-on-surface">{p.mockTitle}</h4>
                <p className="text-xs text-on-surface-variant">{p.mockHint}</p>
                <div className="flex gap-2">
                  <Button type="button" size="sm" onClick={() => runPay('SUCCEEDED')} disabled={busy}>
                    {p.paySuccess}
                  </Button>
                  <Button type="button" size="sm" variant="outline" onClick={() => runPay('FAILED')} disabled={busy}>
                    {p.payFail}
                  </Button>
                </div>
              </div>
            )}

            {isIssued && invoice.paymentUrl && (
              <div className="space-y-3">
                <p className="text-xs text-on-surface-variant">{p.payNowHint}</p>
                <a
                  href={invoice.paymentUrl}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-on-primary text-xs font-bold hover:opacity-90 transition-opacity"
                >
                  <span className="material-symbols-outlined text-[18px]">payments</span>
                  {p.payNow}
                </a>
              </div>
            )}

            {isIssued && invoice.providerCode === 'MIDTRANS' && !invoice.paymentUrl && (
              <Button type="button" size="sm" onClick={() => newLink.mutate({ invoiceId })} disabled={busy}>
                {p.newPayLink}
              </Button>
            )}

            {isIssued && !invoice.mockPaymentEnabled && invoice.providerCode !== 'MIDTRANS' && (
              <div className="space-y-3">
                <p className="text-sm text-on-surface">{p.waitingAdmin}</p>
                {contactUrl && (
                  <a
                    href={contactUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-on-primary text-xs font-bold hover:opacity-90 transition-opacity"
                  >
                    <span className="material-symbols-outlined text-[18px]">chat</span>
                    {t.subscriptionPage.contact.button}
                  </a>
                )}
              </div>
            )}

            {isIssued && (
              <div className="space-y-2 border-t border-outline-variant/40 pt-4">
                <label htmlFor="invoice-cancel-reason" className="text-xs font-bold text-on-surface">
                  {p.cancelReason}
                </label>
                <input
                  id="invoice-cancel-reason"
                  type="text"
                  maxLength={500}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="w-full rounded-xl border border-outline-variant/60 bg-surface px-3 py-2 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
                />
                <Button type="button" size="sm" variant="danger" onClick={runCancel} disabled={busy}>
                  {p.cancelButton}
                </Button>
              </div>
            )}
          </>
        )}

        {error && (
          <p role="alert" className="text-sm text-error">
            {getErrorMessage(error)}
          </p>
        )}
      </div>
    </Modal>
  )
}
