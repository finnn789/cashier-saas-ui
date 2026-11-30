import React, { useState } from 'react'
import { useGrantDiscountMutation } from '@/api/fnbOrder.api'
import { getErrorMessage } from '@/api/client'
import { Button } from '@/components/common/Button'
import { Modal } from '@/components/common/Modal'
import { useAuth } from '@/context/AuthContext'
import { useLocale } from '@/context/LocaleContext'
import type { FnbDiscountResponse, FnbDiscountType } from '@/types/fnbOrder'

interface Props {
  orderId: string
  onClose: () => void
  /** Server result: amount and total come from the backend, never recomputed here. */
  onApplied: (result: FnbDiscountResponse) => void
}

const field =
  'block w-full rounded-xl border border-outline-variant bg-surface-container-low px-3.5 py-2.5 text-sm text-on-surface outline-none focus:border-primary'

export const DiscountModal: React.FC<Props> = ({ orderId, onClose, onApplied }) => {
  const { t } = useLocale()
  const { can } = useAuth()
  const p = t.pos.page
  const grant = useGrantDiscountMutation()
  const [type, setType] = useState<FnbDiscountType>('NOMINAL')
  const [value, setValue] = useState('')
  const [reason, setReason] = useState('')
  const [error, setError] = useState<string | null>(null)

  const num = Number(value)
  const valid = num > 0 && (type !== 'PERCENTAGE' || num <= 100) && reason.trim().length > 0

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (grant.isPending) return
    if (!valid) {
      setError(p.discountInvalid)
      return
    }
    setError(null)
    try {
      onApplied(await grant.mutateAsync({ orderId, request: { type, value: num, reason: reason.trim() } }))
    } catch (err) {
      setError(`${p.discountError}: ${getErrorMessage(err)}`)
    }
  }

  return (
    <Modal isOpen onClose={() => !grant.isPending && onClose()} title={p.discountTitle} maxWidth="md">
      <form onSubmit={submit} className="space-y-4">
        <p className="rounded-xl bg-tertiary-fixed px-4 py-3 text-sm text-on-tertiary-fixed-variant">{p.discountWarn}</p>
        {!can('ORDER_DISCOUNT_UNCAPPED') && <p className="text-xs text-on-surface-variant">{p.discountCashierNote}</p>}
        <div className="space-y-1">
          <label htmlFor="discount-type" className="text-xs font-bold text-on-surface">{p.discountType}</label>
          <select id="discount-type" value={type} onChange={(e) => setType(e.target.value as FnbDiscountType)} className={field}>
            <option value="NOMINAL">{p.discountNominal}</option>
            <option value="PERCENTAGE">{p.discountPercent}</option>
          </select>
        </div>
        <div className="space-y-1">
          <label htmlFor="discount-value" className="text-xs font-bold text-on-surface">{p.discountValue}</label>
          <input
            id="discount-value"
            type="number"
            min={0}
            step={type === 'PERCENTAGE' ? 0.01 : 1}
            max={type === 'PERCENTAGE' ? 100 : undefined}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            className={field}
          />
        </div>
        <div className="space-y-1">
          <label htmlFor="discount-reason" className="text-xs font-bold text-on-surface">{p.discountReason}</label>
          <input id="discount-reason" maxLength={255} value={reason} onChange={(e) => setReason(e.target.value)} className={field} />
        </div>
        {error && (
          <div role="alert" className="rounded-xl bg-error-container px-3.5 py-3 text-sm font-medium text-on-error-container">
            {error}
          </div>
        )}
        <div className="flex items-center justify-end gap-3">
          <Button type="button" variant="outline" disabled={grant.isPending} onClick={onClose}>
            {p.cancelBack}
          </Button>
          <Button type="submit" isLoading={grant.isPending}>
            {p.discountApply}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
