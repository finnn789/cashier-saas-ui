import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { Check } from 'lucide-react'
import { usePlansQuery } from '@/api/plan.api'
import type { MembershipPlanResponse, PlanCode } from '@/types/plan'
import { Button } from '@/components/common/Button'
import { Skeleton } from '@/components/ui/skeleton'
import { formatCurrency } from '@/utils/formatCurrency'
import { cn } from '@/utils/cn'
import { useLocale } from '@/context/LocaleContext'

type Billing = 'monthly' | 'yearly'

const PLAN_ORDER: PlanCode[] = ['FREETIER', 'PRO', 'PREMIUM']

const ctaClass = (highlighted: boolean) =>
  cn(
    'mt-6 inline-flex w-full items-center justify-center rounded-xl px-5 py-2.5 text-sm font-semibold transition duration-150 hover:-translate-y-px active:translate-y-px focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
    highlighted
      ? 'bg-surface text-on-surface hover:bg-surface-container'
      : 'border border-outline-variant bg-surface text-on-surface hover:bg-surface-container',
  )

const PlanCard: React.FC<{ plan: MembershipPlanResponse; billing: Billing }> = ({ plan, billing }) => {
  const { t } = useLocale()
  const p = t.landing.pricing
  const copy = p.plans[plan.code]
  const highlighted = plan.code === 'PRO'
  const price = Number(billing === 'monthly' ? plan.monthlyPrice : plan.yearlyPrice)
  return (
    <article
      className={cn(
        'relative flex flex-col rounded-2xl border p-6',
        highlighted
          ? 'border-primary bg-primary text-on-primary shadow-xl shadow-primary/20'
          : 'border-outline-variant/40 bg-surface-card',
      )}
    >
      {highlighted && (
        <span className="absolute -top-3 left-6 rounded-full bg-tertiary px-3 py-1 text-xs font-semibold text-on-tertiary">
          {p.popular}
        </span>
      )}
      <h3 className={cn('text-lg font-bold', highlighted ? 'text-on-primary' : 'text-on-surface')}>{copy.name}</h3>
      <p className={cn('text-sm', highlighted ? 'text-on-primary/80' : 'text-on-surface-variant')}>{copy.tagline}</p>
      <p className="mt-5 flex items-baseline gap-1">
        <span className={cn('text-4xl font-bold tracking-tight', highlighted ? 'text-on-primary' : 'text-on-surface')}>
          {price === 0 ? 'Rp0' : formatCurrency(price)}
        </span>
        <span className={cn('text-sm', highlighted ? 'text-on-primary/80' : 'text-on-surface-variant')}>{billing === 'monthly' ? p.perMonth : p.perYear}</span>
      </p>
      <ul className="mt-5 flex-1 space-y-2.5">
        {copy.bullets.map((b) => (
          <li key={b} className={cn('flex items-start gap-2 text-sm', highlighted ? 'text-on-primary' : 'text-on-surface')}>
            <Check aria-hidden className={cn('mt-0.5 h-4 w-4 shrink-0', highlighted ? 'text-on-primary' : 'text-primary')} />
            {b}
          </li>
        ))}
      </ul>
      <Link to="/register" className={ctaClass(highlighted)}>
        {plan.code === 'FREETIER' ? t.landing.registerFree : p.startWith.replace('{plan}', copy.name)}
      </Link>
    </article>
  )
}

export const PricingSection: React.FC = () => {
  const { t } = useLocale()
  const p = t.landing.pricing
  const [billing, setBilling] = useState<Billing>('monthly')
  const { data, isLoading, isError, refetch, isFetching } = usePlansQuery()

  const plans = PLAN_ORDER.flatMap((code) => data?.filter((p) => p.code === code && p.available) ?? [])
  const addOn = data?.find((p) => p.code === 'PRO' && p.outletAddOnMonthlyPrice !== undefined)?.outletAddOnMonthlyPrice

  const toggle = (value: Billing, label: string) => (
    <button
      type="button"
      aria-pressed={billing === value}
      onClick={() => setBilling(value)}
      className={cn(
        'rounded-full px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
        billing === value ? 'bg-primary text-on-primary' : 'text-on-surface-variant hover:text-on-surface',
      )}
    >
      {label}
    </button>
  )

  return (
    <section id="harga" className="scroll-mt-20 bg-surface px-4 py-16 sm:px-6 md:py-24">
      <div className="mx-auto max-w-6xl">
        <div className="text-center">
          <h2 className="text-3xl font-bold tracking-tight text-on-surface md:text-4xl">{p.title}</h2>
          <p className="mx-auto mt-3 max-w-xl text-on-surface-variant">
            {p.subtitle}
          </p>
          <div
            role="group"
            aria-label={p.billingPeriod}
            className="mt-6 inline-flex flex-wrap justify-center gap-1 rounded-full bg-surface-container p-1"
          >
            {toggle('monthly', p.monthly)}
            {toggle('yearly', p.yearly)}
          </div>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-3" aria-busy={isLoading}>
          {isLoading &&
            PLAN_ORDER.map((c) => <Skeleton key={c} className="h-80 rounded-2xl" aria-hidden />)}
          {isError && (
            <div role="alert" className="col-span-full rounded-2xl bg-error-container p-6 text-center text-on-error-container">
              <p className="font-medium">{p.loadError}</p>
              <Button variant="outline" className="mt-4" isLoading={isFetching} onClick={() => void refetch()}>
                {p.retry}
              </Button>
            </div>
          )}
          {plans.map((p) => (
            <PlanCard key={p.code} plan={p} billing={billing} />
          ))}
        </div>

        {data && (
          <div className="mt-8 space-y-1 text-center text-sm text-on-surface-variant">
            {addOn !== undefined && (
              <p>{p.addOn.replace('{price}', formatCurrency(Number(addOn)))}</p>
            )}
            <p>{p.trial}</p>
          </div>
        )}
      </div>
    </section>
  )
}
