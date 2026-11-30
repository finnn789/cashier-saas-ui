import React, { useState } from 'react'
import { useLocale } from '@/context/LocaleContext'
import { getErrorMessage } from '@/api/client'
import { usePlansQuery, useSubscriptionQuery } from '@/api/plan.api'
import { LoadingSpinner } from '@/components/feedback/LoadingSpinner'
import { useInvoicesQuery } from '@/api/billing.api'
import { Button } from '@/components/common/Button'
import { env } from '@/config/env'
import { CheckoutModal } from './CheckoutModal'
import type { CheckoutTarget } from './CheckoutModal'
import { InvoicePanel } from './InvoicePanel'

export const SubscriptionPage: React.FC = () => {
  const { t, formatCurrency, formatDate } = useLocale()
  const p = t.subscriptionPage
  const subQuery = useSubscriptionQuery()
  const plansQuery = usePlansQuery()
  const invoicesQuery = useInvoicesQuery()
  const [checkoutTarget, setCheckoutTarget] = useState<CheckoutTarget | null>(null)
  const [invoiceId, setInvoiceId] = useState<string | null>(null)

  if (subQuery.isLoading) return <LoadingSpinner />
  if (subQuery.isError || !subQuery.data) {
    return (
      <p role="alert" className="text-sm text-error">
        {getErrorMessage(subQuery.error) || p.loadFailed}
      </p>
    )
  }

  const sub = subQuery.data
  const plans = (plansQuery.data ?? []).filter((plan) => plan.available)
  const currentName = plans.find((plan) => plan.code === sub.planCode)?.name ?? sub.planCode
  const money = (value: number | string) => formatCurrency(Number(value))
  const whatsappUrl = env.contactWhatsapp
    ? `https://wa.me/${env.contactWhatsapp}?text=${encodeURIComponent(p.contact.message.replace('{plan}', currentName))}`
    : null

  return (
    <div className="space-y-6 max-w-[1400px] mx-auto pb-12">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-on-surface">{p.title}</h1>
        <p className="text-sm text-on-surface-variant mt-1">{p.subtitle}</p>
      </div>

      {sub.pendingInvoiceId && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-primary/30 bg-primary/10 p-4"
        >
          <p className="text-sm font-semibold text-on-surface">{p.pending.banner}</p>
          <Button type="button" size="sm" onClick={() => setInvoiceId(sub.pendingInvoiceId ?? null)}>
            {p.pending.view}
          </Button>
        </div>
      )}

      <div className="rounded-2xl border border-primary/20 bg-primary/5 p-5 md:p-6 shadow-xs space-y-1">
        <span className="text-xs font-bold uppercase tracking-wider text-primary">{p.currentPlan.caption}</span>
        <h2 className="text-xl md:text-2xl font-bold text-on-surface">{currentName}</h2>
        {sub.trial.active && sub.trial.endsAt && (
          <p className="text-xs font-semibold text-primary">
            {p.currentPlan.trialUntil.replace('{date}', formatDate(sub.trial.endsAt, false))}
          </p>
        )}
        {sub.planCode !== 'FREETIER' && !(sub.trial.active && !sub.activeUntil) && (
          <p className="text-xs text-on-surface-variant">
            {sub.activeUntil
              ? p.currentPlan.activeUntil.replace('{date}', formatDate(sub.activeUntil, false))
              : p.currentPlan.noExpiry}
          </p>
        )}
        {sub.trial.eligible && <p className="text-xs text-on-surface-variant">{p.currentPlan.trialEligible}</p>}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-2xl border border-outline-variant/40 bg-surface-container-low p-5 shadow-xs space-y-3">
          <h3 className="text-sm font-bold text-on-surface">{p.outlets.title}</h3>
          <dl className="grid grid-cols-3 gap-3 text-center">
            {(
              [
                [p.outlets.allowed, sub.outlets.allowed],
                [p.outlets.active, sub.outlets.active],
                [p.outlets.extra, sub.outlets.extra],
              ] as const
            ).map(([label, value]) => (
              <div key={label} className="rounded-xl bg-surface-container p-3">
                <dd className="text-xl font-bold text-on-surface">{value}</dd>
                <dt className="text-xs text-on-surface-variant">{label}</dt>
              </div>
            ))}
          </dl>
          {sub.outletAddOnMonthlyPrice !== undefined && (
            <p className="text-xs text-on-surface-variant">
              {p.outlets.addonPrice.replace('{price}', money(sub.outletAddOnMonthlyPrice))}
            </p>
          )}
        </div>

        {sub.ai && (
          <div className="rounded-2xl border border-outline-variant/40 bg-surface-container-low p-5 shadow-xs space-y-3">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[20px] text-primary">smart_toy</span>
              <h3 className="text-sm font-bold text-on-surface">{p.aiQuota.title}</h3>
            </div>
            <div
              role="progressbar"
              aria-label={p.aiQuota.title}
              aria-valuemin={0}
              aria-valuemax={sub.ai.monthlyLimit}
              aria-valuenow={sub.ai.monthlyUsed}
              className="w-full h-2 rounded-full bg-surface-container overflow-hidden"
            >
              <div
                className="h-full rounded-full bg-primary"
                style={{
                  width: `${sub.ai.monthlyLimit > 0 ? Math.min(100, (sub.ai.monthlyUsed / sub.ai.monthlyLimit) * 100) : 0}%`,
                }}
              />
            </div>
            <p className="text-xs text-on-surface-variant">
              {p.aiQuota.monthly
                .replace('{used}', String(sub.ai.monthlyUsed))
                .replace('{limit}', String(sub.ai.monthlyLimit))}
            </p>
            <p className="text-xs text-on-surface-variant">
              {p.aiQuota.daily.replace('{used}', String(sub.ai.dailyUsed)).replace('{cap}', String(sub.ai.dailyCap))}
            </p>
            <p className="text-xs text-on-surface-variant">
              {p.aiQuota.resets.replace('{date}', formatDate(sub.ai.resetsAt, false))}
            </p>
            {sub.planCode === 'PREMIUM' && !(sub.trial.active && !sub.activeUntil) && (
              <Button type="button" size="sm" variant="outline" onClick={() => setCheckoutTarget({ kind: 'AI_TOPUP' })}>
                {p.topup.button}
              </Button>
            )}
          </div>
        )}
      </div>

      {plans.length > 0 && (
        <section aria-labelledby="plan-list-title" className="space-y-3">
          <h3 id="plan-list-title" className="text-sm font-bold text-on-surface">
            {p.plans.title}
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {plans.map((plan) => {
              const isCurrent = plan.code === sub.planCode
              return (
                <div
                  key={plan.code}
                  className={
                    isCurrent
                      ? 'rounded-2xl border-2 border-primary bg-surface-container-low p-5 shadow-md'
                      : 'rounded-2xl border border-outline-variant/40 bg-surface-container-low p-5 shadow-xs'
                  }
                >
                  <div className="flex items-center justify-between">
                    <h4 className="text-lg font-bold text-on-surface">{plan.name}</h4>
                    {isCurrent && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-primary-container text-on-primary-container">
                        {p.plans.current}
                      </span>
                    )}
                  </div>
                  <p className="mt-3 text-2xl font-bold text-on-surface">
                    {p.plans.monthly.replace('{price}', money(plan.monthlyPrice))}
                  </p>
                  {Number(plan.yearlyPrice) > 0 && (
                    <p className="text-xs text-on-surface-variant mt-1">
                      {p.plans.yearly.replace('{price}', money(plan.yearlyPrice))}
                    </p>
                  )}
                  {plan.code !== 'FREETIER' && (
                    <Button
                      type="button"
                      size="sm"
                      className="mt-4 w-full"
                      onClick={() => setCheckoutTarget({ kind: 'SUBSCRIPTION', planCode: plan.code as 'PRO' | 'PREMIUM', name: plan.name })}
                    >
                      {p.checkout.choose}
                    </Button>
                  )}
                </div>
              )
            })}
          </div>
        </section>
      )}

      <section aria-labelledby="invoice-history-title" className="space-y-3">
        <h3 id="invoice-history-title" className="text-sm font-bold text-on-surface">
          {p.history.title}
        </h3>
        {invoicesQuery.isError && (
          <p role="alert" className="text-sm text-error">
            {getErrorMessage(invoicesQuery.error)}
          </p>
        )}
        {invoicesQuery.data && invoicesQuery.data.length === 0 && (
          <p className="text-xs text-on-surface-variant">{p.history.empty}</p>
        )}
        {invoicesQuery.data && invoicesQuery.data.length > 0 && (
          <ul className="divide-y divide-outline-variant/40 rounded-2xl border border-outline-variant/40 bg-surface-container-low">
            {invoicesQuery.data.map((invoice) => (
              <li key={invoice.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-on-surface">{invoice.invoiceNumber}</p>
                  <p className="text-xs text-on-surface-variant">
                    {p.history.kind[invoice.kind]} · {formatDate(invoice.issuedAt, false)} · {p.invoice.status[invoice.status]}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-bold text-on-surface">{money(invoice.amountDue)}</span>
                  <Button type="button" size="sm" variant="outline" onClick={() => setInvoiceId(invoice.id)}>
                    {p.history.view}
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {checkoutTarget && (
        <CheckoutModal
          target={checkoutTarget}
          initialExtraOutlets={sub.outlets.extra}
          onClose={() => setCheckoutTarget(null)}
          onCreated={(invoice) => {
            setCheckoutTarget(null)
            setInvoiceId(invoice.id)
          }}
        />
      )}
      {invoiceId && <InvoicePanel invoiceId={invoiceId} contactUrl={whatsappUrl} onClose={() => setInvoiceId(null)} />}

      <div className="rounded-2xl border border-outline-variant/40 bg-surface-container-low p-5 md:p-6 shadow-xs space-y-3">
        <h3 className="text-base font-bold text-on-surface">{p.contact.title}</h3>
        <p className="text-xs text-on-surface-variant">{whatsappUrl ? p.contact.body : p.contact.noWhatsapp}</p>
        {whatsappUrl && (
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-on-primary text-xs font-bold hover:opacity-90 transition-opacity"
          >
            <span className="material-symbols-outlined text-[18px]">chat</span>
            {p.contact.button}
          </a>
        )}
      </div>
    </div>
  )
}

export default SubscriptionPage
