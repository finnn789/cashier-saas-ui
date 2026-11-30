import React, { useState } from 'react'
import { getErrorMessage } from '@/api/client'
import { useOpenShiftMutation, useOpeningSuggestionQuery } from '@/api/fnbShift.api'
import { Button } from '@/components/common/Button'
import { Modal } from '@/components/common/Modal'
import { useToast } from '@/components/notification'
import { useAuth } from '@/context/AuthContext'
import { useLocale } from '@/context/LocaleContext'

interface Props {
  onClose: () => void
}

const readOnlyField =
  'w-full rounded-xl border border-outline-variant/30 bg-surface-container px-3 py-2.5 text-sm font-semibold text-on-surface'

export const OpenShiftModal: React.FC<Props> = ({ onClose }) => {
  const { t, formatDate } = useLocale()
  const { user } = useAuth()
  const toast = useToast()
  const ts = t.shiftPage
  const p = ts.openModal
  const suggestion = useOpeningSuggestionQuery()
  const open = useOpenShiftMutation()

  // null until the cashier types; then the server suggestion is shown.
  const [typed, setTyped] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  const openingCash = typed ?? suggestion.data?.openingCash ?? 0

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (open.isPending) return
    setError(null)
    try {
      await open.mutateAsync({ openingCash })
      toast.success(ts.toastTitle, ts.opened)
      onClose()
    } catch (err) {
      setError(getErrorMessage(err))
    }
  }

  return (
    <Modal isOpen onClose={onClose} title={p.title} description={p.subtitle} maxWidth="md">
      <form onSubmit={submit} className="space-y-4">
        <div className="space-y-1">
          <label htmlFor="shift-cashier" className="text-xs font-bold text-on-surface">{p.cashierLabel}</label>
          <input id="shift-cashier" type="text" readOnly value={user?.name ?? ''} className={readOnlyField} />
        </div>

        <div className="space-y-1">
          <label htmlFor="shift-start" className="text-xs font-bold text-on-surface">{p.startTimeLabel}</label>
          <input id="shift-start" type="text" readOnly value={formatDate(Date.now())} className={readOnlyField} />
        </div>

        <div className="space-y-1">
          <label htmlFor="shift-opening-cash" className="text-xs font-bold text-on-surface">{p.initialCashLabel}</label>
          <input
            id="shift-opening-cash"
            type="number"
            required
            min={0}
            step={1}
            disabled={suggestion.isLoading}
            value={openingCash}
            onChange={(ev) => setTyped(Number(ev.target.value))}
            className="w-full rounded-xl border border-outline-variant/40 bg-surface px-3 py-2.5 font-mono text-sm font-bold text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/40"
          />
          {suggestion.data?.sourceShiftId && (
            <p className="mt-1 text-[11px] leading-relaxed text-on-surface-variant">{p.initialCashHint}</p>
          )}
        </div>

        {error && (
          <div role="alert" className="rounded-xl bg-error-container px-3.5 py-3 text-sm font-medium text-on-error-container">
            {error}
          </div>
        )}

        <div className="flex items-center justify-end gap-3 border-t border-outline-variant/20 pt-3">
          <Button type="button" variant="outline" disabled={open.isPending} onClick={onClose}>
            {p.cancel}
          </Button>
          <Button type="submit" isLoading={open.isPending}>
            {p.startShiftButton}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
