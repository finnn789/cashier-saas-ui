import React, { useRef, useState } from 'react'
import { getErrorMessage } from '@/api/client'
import { generateIdempotencyKey } from '@/api/fnbOrder.api'
import { useCloseShiftMutation, useRecordShiftExpenseMutation } from '@/api/fnbShift.api'
import { Button } from '@/components/common/Button'
import { Modal } from '@/components/common/Modal'
import { useToast } from '@/components/notification'
import { useAuth } from '@/context/AuthContext'
import { useLocale } from '@/context/LocaleContext'
import { cn } from '@/utils/cn'
import type { FnbShiftResponse } from '@/types/fnbShift'

interface Props {
  shift: FnbShiftResponse
  onClose: () => void
}

const card = 'space-y-3 rounded-xl border border-outline-variant/30 bg-surface-container-low p-4'
const heading = 'text-xs font-bold uppercase tracking-wider text-on-surface'
const field =
  'rounded-lg border border-outline-variant/30 bg-surface px-2.5 py-1.5 text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/40'

export const CloseShiftModal: React.FC<Props> = ({ shift, onClose }) => {
  const { t, formatCurrency, formatDate } = useLocale()
  const { user } = useAuth()
  const toast = useToast()
  const ts = t.shiftPage
  const p = ts.closeModal
  const addExpense = useRecordShiftExpenseMutation()
  const closeShift = useCloseShiftMutation()

  const [expDesc, setExpDesc] = useState('')
  const [expAmount, setExpAmount] = useState('')
  const [expError, setExpError] = useState<string | null>(null)
  const [counted, setCounted] = useState('')
  const [note, setNote] = useState('')
  const [closeError, setCloseError] = useState<string | null>(null)

  // One key per expense intent: a retry after a network error cannot record it twice; editing the form starts a new intent.
  const expenseKey = useRef<string | null>(null)
  const editExpense = (fn: () => void) => {
    expenseKey.current = null
    fn()
  }

  const countedCash = Number(counted)
  const hasCounted = counted !== '' && countedCash >= 0
  const diff = countedCash - shift.expectedCash
  const expAmountNum = Number(expAmount)
  const canAddExpense = expDesc.trim() !== '' && expAmountNum > 0

  const submitExpense = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!canAddExpense || addExpense.isPending) return
    setExpError(null)
    expenseKey.current ??= generateIdempotencyKey('exp')
    try {
      await addExpense.mutateAsync({
        request: { amount: expAmountNum, description: expDesc.trim().slice(0, 200) },
        idempotencyKey: expenseKey.current,
      })
      expenseKey.current = null
      setExpDesc('')
      setExpAmount('')
      toast.success(ts.toastTitle, ts.expenseAdded)
    } catch (err) {
      setExpError(getErrorMessage(err))
    }
  }

  const submitClose = async () => {
    if (!hasCounted || closeShift.isPending) return
    setCloseError(null)
    try {
      await closeShift.mutateAsync({ countedCash, ...(note.trim() ? { note: note.trim().slice(0, 500) } : {}) })
      toast.success(ts.toastTitle, ts.closed)
      onClose()
    } catch (err) {
      setCloseError(getErrorMessage(err))
    }
  }

  const subtitle = [p.since.replace('{time}', formatDate(shift.openedAt)), shift.fullName, user?.storeName]
    .filter(Boolean)
    .join(' • ')

  const diffClass =
    diff === 0
      ? 'bg-primary-fixed text-on-primary-fixed'
      : diff < 0
        ? 'bg-error-container text-on-error-container'
        : 'bg-tertiary-fixed text-on-tertiary-fixed-variant'

  return (
    <Modal isOpen onClose={onClose} title={p.title} description={subtitle} maxWidth="3xl">
      <div className="grid grid-cols-1 items-start gap-5 md:grid-cols-2">
        <div className="space-y-4">
          <div className={card}>
            <h4 className={heading}>{p.salesSummaryTitle}</h4>
            <div className="space-y-2 text-xs">
              {shift.totalsByMethod.length === 0 && <p className="text-on-surface-variant">{p.noPayments}</p>}
              {shift.totalsByMethod.map((m) => (
                <div key={`${m.method}-${m.methodLabel}`} className="flex justify-between">
                  <span className="text-on-surface-variant">
                    {p.salesCount.replace('{label}', m.methodLabel).replace('{count}', String(m.count))}
                  </span>
                  <span className="font-mono font-semibold text-on-surface">{formatCurrency(m.amount)}</span>
                </div>
              ))}
              <div className="flex justify-between border-t border-outline-variant/20 pt-2 text-error">
                <span>{p.cashRefund}</span>
                <span className="font-mono font-semibold">−{formatCurrency(shift.cashRefunds)}</span>
              </div>
            </div>
          </div>

          <div className={card}>
            <div className="flex items-center justify-between">
              <h4 className={heading}>{p.pettyCashTitle}</h4>
              <span className="font-mono text-xs font-bold text-on-surface" aria-label={p.totalExpense}>
                {formatCurrency(shift.expensesTotal)}
              </span>
            </div>
            <ul className="max-h-32 space-y-1.5 overflow-y-auto">
              {shift.expenses.length === 0 && <li className="text-xs text-on-surface-variant">{p.noExpenses}</li>}
              {shift.expenses.map((exp) => (
                <li
                  key={exp.id}
                  className="flex items-center justify-between rounded border border-outline-variant/20 bg-surface px-2 py-1 text-xs"
                >
                  <span className="text-on-surface">{exp.description}</span>
                  <span className="font-mono text-on-surface-variant">{formatCurrency(exp.amount)}</span>
                </li>
              ))}
            </ul>
            <form onSubmit={submitExpense} className="flex gap-2 border-t border-outline-variant/20 pt-2">
              <input
                type="text"
                maxLength={200}
                aria-label={p.addExpenseDescription}
                placeholder={p.addExpenseDescription}
                value={expDesc}
                disabled={addExpense.isPending}
                onChange={(e) => editExpense(() => setExpDesc(e.target.value))}
                className={cn(field, 'min-w-0 flex-1')}
              />
              <input
                type="number"
                min={1}
                step={1}
                aria-label={p.addExpenseAmount}
                placeholder={p.addExpenseAmount}
                value={expAmount}
                disabled={addExpense.isPending}
                onChange={(e) => editExpense(() => setExpAmount(e.target.value))}
                className={cn(field, 'w-24 font-mono')}
              />
              <Button type="submit" size="sm" variant="secondary" disabled={!canAddExpense} isLoading={addExpense.isPending}>
                {p.addExpenseButton}
              </Button>
            </form>
            {expError && (
              <div role="alert" className="rounded-lg bg-error-container px-3 py-2 text-xs font-medium text-on-error-container">
                {expError}
              </div>
            )}
          </div>
        </div>

        <div className="space-y-4 rounded-xl border border-outline-variant/30 bg-surface-container-low p-5">
          <h4 className={heading}>{p.cashCountTitle}</h4>

          <div className="space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-on-surface-variant">{p.initialCash}</span>
              <span className="font-mono font-semibold text-on-surface">{formatCurrency(shift.openingCash)}</span>
            </div>
            <div className="flex justify-between text-primary">
              <span>{p.plusCashSales}</span>
              <span className="font-mono font-semibold">+{formatCurrency(shift.cashIn)}</span>
            </div>
            <div className="flex justify-between text-error">
              <span>{p.minusCashRefund}</span>
              <span className="font-mono font-semibold">−{formatCurrency(shift.cashRefunds)}</span>
            </div>
            <div className="flex justify-between text-error">
              <span>{p.minusPettyCash}</span>
              <span className="font-mono font-semibold">−{formatCurrency(shift.expensesTotal)}</span>
            </div>
            <div className="flex justify-between border-t border-outline-variant/20 pt-2 text-sm font-bold text-on-surface">
              <span>{p.expectedCash}</span>
              <span className="font-mono">{formatCurrency(shift.expectedCash)}</span>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="shift-counted" className="text-xs font-bold text-on-surface">{p.countedCashLabel}</label>
            <input
              id="shift-counted"
              type="number"
              min={0}
              step={1}
              value={counted}
              disabled={closeShift.isPending}
              onChange={(e) => setCounted(e.target.value)}
              className="w-full rounded-xl border border-outline-variant/40 bg-surface px-3 py-2 text-right font-mono text-sm font-bold text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/40"
            />
          </div>

          {hasCounted && (
            <div className="flex items-center justify-between rounded-xl border border-outline-variant/30 bg-surface-container p-3.5">
              <span className="text-xs font-bold text-on-surface">{p.diffLabel}</span>
              <span className={cn('rounded px-2 py-0.5 font-mono text-xs font-bold', diffClass)}>
                {diff === 0
                  ? p.diffExact
                  : diff < 0
                    ? p.diffShort.replace('{amount}', formatCurrency(Math.abs(diff)))
                    : p.diffOver.replace('{amount}', formatCurrency(diff))}
              </span>
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="shift-note" className="text-xs font-bold text-on-surface">{p.noteLabel}</label>
            <input
              id="shift-note"
              type="text"
              maxLength={500}
              value={note}
              disabled={closeShift.isPending}
              onChange={(e) => setNote(e.target.value)}
              className={cn(field, 'w-full')}
            />
          </div>

          {shift.openOrderCount > 0 && (
            <div role="alert" className="rounded-xl bg-tertiary-fixed px-3.5 py-3 text-xs font-medium text-on-tertiary-fixed-variant">
              {p.openOrdersWarning.replace('{count}', String(shift.openOrderCount))}
            </div>
          )}

          {closeError && (
            <div role="alert" className="rounded-xl bg-error-container px-3.5 py-3 text-sm font-medium text-on-error-container">
              {closeError}
            </div>
          )}

          <div className="flex items-center justify-end gap-3 border-t border-outline-variant/20 pt-4">
            <Button type="button" variant="outline" disabled={closeShift.isPending} onClick={onClose}>
              {p.cancel}
            </Button>
            <Button type="button" disabled={!hasCounted} isLoading={closeShift.isPending} onClick={submitClose}>
              {p.closeShiftButton}
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  )
}
