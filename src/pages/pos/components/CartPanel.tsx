import React from 'react'
import { Minus, Plus } from 'lucide-react'
import { Button } from '@/components/common/Button'
import { useLocale } from '@/context/LocaleContext'
import { cn } from '@/utils/cn'
import type { FnbServiceType } from '@/types/fnbOrder'
import { MAX_ORDER_LINES, MAX_QUANTITY, cartCount, cartSubtotal, type CartLine } from '../cart'

interface Props {
  lines: CartLine[]
  serviceType: FnbServiceType
  customer: string
  heldCount: number
  busy: boolean
  /** Paying needs an open shift; holding does not. */
  shiftOpen: boolean
  error: string | null
  onServiceType: (s: FnbServiceType) => void
  onCustomer: (v: string) => void
  onQuantity: (lineId: string, delta: number) => void
  onNote: (lineId: string, note: string) => void
  onHold: () => void
  onPay: () => void
  onShowHeld: () => void
  /** Number of the held order being edited; null for a new order. */
  editingNumber: string | null
  onDiscardEdit: () => void
}

export const CartPanel: React.FC<Props> = (props) => {
  const { lines, serviceType, customer, heldCount, busy, shiftOpen, error } = props
  const { t, formatCurrency } = useLocale()
  const p = t.pos.page
  const subtotal = cartSubtotal(lines)
  const empty = lines.length === 0
  const tooMany = lines.length > MAX_ORDER_LINES

  const seg = (active: boolean) =>
    cn(
      'flex-1 cursor-pointer rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors',
      active ? 'bg-primary text-on-primary' : 'text-on-surface-variant hover:bg-surface-container-high',
    )

  const stepper = 'flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg transition-colors disabled:opacity-50'

  return (
    <section
      id="pos-cart"
      aria-label={p.currentOrder}
      className="flex flex-col overflow-hidden rounded-2xl border border-outline-variant/40 bg-surface-card shadow-[0_8px_30px_rgba(0,0,0,0.06)]"
    >
      <header className="flex items-center justify-between gap-2 border-b border-surface-container-high px-5 py-4">
        <h2 className="text-lg font-bold text-on-surface">{p.currentOrder}</h2>
        {heldCount > 0 && (
          <button
            type="button"
            onClick={props.onShowHeld}
            className="cursor-pointer rounded-full bg-secondary-container px-3 py-1 text-xs font-semibold text-on-secondary-container hover:opacity-90"
          >
            {p.heldCount.replace('{count}', String(heldCount))}
          </button>
        )}
      </header>

      {props.editingNumber && (
        <div className="mx-5 mt-4 flex items-center justify-between gap-2 rounded-xl bg-tertiary-fixed px-3.5 py-2 text-xs font-medium text-on-tertiary-fixed-variant">
          <span>{p.editingBanner.replace('{number}', props.editingNumber)}</span>
          <button type="button" disabled={busy} onClick={props.onDiscardEdit} className="cursor-pointer font-bold underline disabled:opacity-50">
            {p.editingDiscard}
          </button>
        </div>
      )}

      <div className="px-5 pt-4">
        <div role="group" aria-label={p.serviceType} className="flex gap-1 rounded-xl bg-surface-container-low p-1">
          <button type="button" aria-pressed={serviceType === 'DINE_IN'} className={seg(serviceType === 'DINE_IN')} onClick={() => props.onServiceType('DINE_IN')}>
            {p.dineIn}
          </button>
          <button type="button" aria-pressed={serviceType === 'TAKEAWAY'} className={seg(serviceType === 'TAKEAWAY')} onClick={() => props.onServiceType('TAKEAWAY')}>
            {p.takeaway}
          </button>
        </div>
      </div>

      <div className="max-h-[46vh] min-h-32 flex-1 overflow-y-auto px-5 py-2">
        {empty ? (
          <p className="py-8 text-center text-sm text-on-surface-variant">{p.emptyCart}</p>
        ) : (
          <ul className="divide-y divide-surface-container-high">
            {lines.map((l) => (
              <li key={l.lineId} className="space-y-2 py-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-on-surface">
                      {l.name} <span className="font-medium text-on-surface-variant">× {l.quantity}</span>
                    </p>
                    {l.optionNames.length > 0 && <p className="text-xs text-on-surface-variant">{l.optionNames.join(', ')}</p>}
                  </div>
                  <p className="shrink-0 text-sm font-semibold text-on-surface">{formatCurrency(l.unitPrice * l.quantity)}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label={p.decrease.replace('{name}', l.name)}
                    onClick={() => props.onQuantity(l.lineId, -1)}
                    className={cn(stepper, 'bg-surface-container text-on-surface hover:bg-surface-container-high')}
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="w-6 text-center text-sm font-semibold" aria-live="polite">{l.quantity}</span>
                  <button
                    type="button"
                    aria-label={p.increase.replace('{name}', l.name)}
                    disabled={l.quantity >= MAX_QUANTITY}
                    onClick={() => props.onQuantity(l.lineId, 1)}
                    className={cn(stepper, 'bg-primary-fixed text-on-primary-fixed hover:bg-primary-fixed-dim')}
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                  <input
                    value={l.note}
                    onChange={(e) => props.onNote(l.lineId, e.target.value)}
                    maxLength={120}
                    placeholder={p.itemNote}
                    aria-label={`${p.itemNote} · ${l.name}`}
                    className="ml-1 min-w-0 flex-1 rounded-lg border border-outline-variant/60 bg-surface-container-low px-2.5 py-1 text-xs text-on-surface outline-none placeholder:text-outline focus:border-primary"
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="border-t border-surface-container-high px-5 py-4">
        <input
          value={customer}
          onChange={(e) => props.onCustomer(e.target.value)}
          maxLength={60}
          placeholder={p.customerName}
          aria-label={p.customerName}
          className="block w-full rounded-xl border border-outline-variant bg-surface-container-low px-3.5 py-2.5 text-sm text-on-surface outline-none placeholder:text-outline focus:border-primary"
        />
      </div>

      <div className="space-y-3 bg-surface-container-low px-5 py-4">
        <div className="flex items-center justify-between text-sm text-on-surface-variant">
          <span>{p.subtotal.replace('{count}', String(cartCount(lines)))}</span>
          <span>{formatCurrency(subtotal)}</span>
        </div>
        <div className="flex items-baseline justify-between border-t border-outline-variant/40 pt-3">
          <span className="font-bold text-on-surface">{p.totalEstimate}</span>
          <span className="text-2xl font-bold text-on-surface">{formatCurrency(subtotal)}</span>
        </div>
        <p className="text-[11px] text-on-surface-variant">{p.taxNote}</p>
        {tooMany && (
          <div role="alert" className="rounded-xl bg-error-container px-3.5 py-3 text-sm font-medium text-on-error-container">
            {p.tooManyLines.replace('{max}', String(MAX_ORDER_LINES))}
          </div>
        )}
        {error && (
          <div role="alert" className="rounded-xl bg-error-container px-3.5 py-3 text-sm font-medium text-on-error-container">
            {p.createError}: {error}
          </div>
        )}
        {!shiftOpen && <p className="text-xs font-medium text-on-surface-variant">{p.payNeedsShift}</p>}
        <div className="grid grid-cols-2 gap-3">
          <Button variant="secondary" size="lg" disabled={empty || tooMany || busy} onClick={props.onHold}>
            {p.hold}
          </Button>
          <Button size="lg" disabled={empty || tooMany || !shiftOpen} isLoading={busy} onClick={props.onPay}>
            {p.pay}
          </Button>
        </div>
      </div>
    </section>
  )
}
