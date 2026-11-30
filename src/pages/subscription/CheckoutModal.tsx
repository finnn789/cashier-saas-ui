import React, { useRef, useState } from 'react'
import { Minus, Plus } from 'lucide-react'
import { Modal } from '@/components/common/Modal'
import { Button } from '@/components/common/Button'
import { LoadingSpinner } from '@/components/feedback/LoadingSpinner'
import { useLocale } from '@/context/LocaleContext'
import { getErrorMessage } from '@/api/client'
import { useSubscriptionCheckoutMutation, useQuoteQuery } from '@/api/billing.api'
import type { BillingCycle, BillingRequest, PlatformInvoiceResponse } from '@/api/billing.api'
import { cn } from '@/utils/cn'

export type CheckoutTarget = { kind: 'SUBSCRIPTION'; planCode: 'PRO' | 'PREMIUM'; name: string } | { kind: 'AI_TOPUP' }

interface CheckoutModalProps {
  target: CheckoutTarget
  /** Prefill dari outlets.extra paket saat ini. */
  initialExtraOutlets: number
  onClose: () => void
  onCreated: (invoice: PlatformInvoiceResponse) => void
}

/** Dipasang hanya saat panel terbuka, jadi state (siklus, stepper, kunci idempotensi) otomatis segar tiap dibuka. */
export const CheckoutModal: React.FC<CheckoutModalProps> = ({ target, initialExtraOutlets, onClose, onCreated }) => {
  const { t, formatCurrency, formatDate } = useLocale()
  const p = t.subscriptionPage.checkout
  const [cycle, setCycle] = useState<BillingCycle>('MONTHLY')
  const [extra, setExtra] = useState(Math.min(20, Math.max(0, initialExtraOutlets)))
  const keyRef = useRef({ fingerprint: '', key: '' })
  const checkout = useSubscriptionCheckoutMutation()

  const request: BillingRequest =
    target.kind === 'AI_TOPUP'
      ? { kind: 'AI_TOPUP' }
      : { kind: 'SUBSCRIPTION', planCode: target.planCode, billingCycle: cycle, extraOutlets: extra }
  const quoteQuery = useQuoteQuery(request, true)
  const quote = quoteQuery.data
  const title = target.kind === 'AI_TOPUP' ? t.subscriptionPage.topup.title : p.title.replace('{plan}', target.name)

  const submit = () => {
    // Kunci dibuat sekali per maksud; retry dengan payload sama memakai kunci yang sama.
    const fingerprint = JSON.stringify(request)
    if (keyRef.current.fingerprint !== fingerprint) {
      keyRef.current = { fingerprint, key: crypto.randomUUID() }
    }
    checkout.mutate({ request, idempotencyKey: keyRef.current.key }, { onSuccess: onCreated })
  }

  return (
    <Modal isOpen onClose={onClose} title={title} maxWidth="lg">
      <div className="space-y-5">
        {target.kind === 'SUBSCRIPTION' && (
          <>
            <fieldset className="space-y-2">
              <legend className="text-xs font-bold text-on-surface">{p.cycle}</legend>
              <div className="grid grid-cols-2 gap-2">
                {(['MONTHLY', 'YEARLY'] as const).map((value) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={cycle === value}
                    onClick={() => setCycle(value)}
                    className={cn(
                      'rounded-xl border px-3 py-2 text-sm font-semibold cursor-pointer transition-colors',
                      cycle === value
                        ? 'border-primary bg-primary/10 text-primary'
                        : 'border-outline-variant/60 text-on-surface-variant hover:bg-surface-container',
                    )}
                  >
                    {value === 'MONTHLY' ? p.monthly : p.yearly}
                  </button>
                ))}
              </div>
            </fieldset>

            <div className="flex items-center justify-between gap-3">
              <span id="extra-outlets-label" className="text-xs font-bold text-on-surface">
                {p.extraOutlets}
              </span>
              <div className="flex items-center gap-3">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  aria-label={p.decrease}
                  disabled={extra <= 0}
                  onClick={() => setExtra((v) => Math.max(0, v - 1))}
                >
                  <Minus className="w-4 h-4" />
                </Button>
                <output aria-labelledby="extra-outlets-label" className="w-8 text-center text-base font-bold text-on-surface">
                  {extra}
                </output>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  aria-label={p.increase}
                  disabled={extra >= 20}
                  onClick={() => setExtra((v) => Math.min(20, v + 1))}
                >
                  <Plus className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </>
        )}

        <div className="rounded-xl bg-surface-container p-4 space-y-2" aria-live="polite">
          {quoteQuery.isLoading && <LoadingSpinner />}
          {quoteQuery.isError && (
            <p role="alert" className="text-sm text-error">
              {getErrorMessage(quoteQuery.error)}
            </p>
          )}
          {quote && (
            <>
              <span className="inline-block text-[10px] font-bold px-2 py-0.5 rounded bg-primary-container text-on-primary-container">
                {p.changeType[quote.changeType]}
              </span>
              <ul className="space-y-1">
                {quote.lines.map((line) => (
                  <li key={line.label} className="flex justify-between text-sm text-on-surface">
                    <span>{line.label}</span>
                    <span>{formatCurrency(Number(line.amount))}</span>
                  </li>
                ))}
              </ul>
              <div className="flex justify-between border-t border-outline-variant/40 pt-2 text-base font-bold text-on-surface">
                <span>{p.total}</span>
                <span>{formatCurrency(Number(quote.totalAmount))}</span>
              </div>
              {quote.estimatedStartsAt && quote.estimatedEndsAt && (
                <p className="text-xs text-on-surface-variant">
                  {p.estimate
                    .replace('{start}', formatDate(quote.estimatedStartsAt, false))
                    .replace('{end}', formatDate(quote.estimatedEndsAt, false))}
                </p>
              )}
            </>
          )}
        </div>

        {checkout.isError && (
          <p role="alert" className="text-sm text-error">
            {getErrorMessage(checkout.error)}
          </p>
        )}

        <div className="flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={onClose}>
            {p.close}
          </Button>
          <Button type="button" onClick={submit} isLoading={checkout.isPending} disabled={!quote}>
            {p.submit}
          </Button>
        </div>
      </div>
    </Modal>
  )
}
