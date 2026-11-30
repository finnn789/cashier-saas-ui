import React, { useState } from 'react'
import { Plus, Trash2, AlertTriangle } from 'lucide-react'
import { Modal } from '@/components/common/Modal'
import { Button } from '@/components/common/Button'
import { useToast } from '@/components/notification'
import { useLocale } from '@/context/LocaleContext'
import { useInventoryItemsQuery } from '@/api/inventory.api'
import { useCreatePurchaseMutation } from '@/api/purchase.api'
import { generateIdempotencyKey } from '@/api/fnbOrder.api'
import { getErrorMessage } from '@/api/client'
import { previewLineTotal } from '@/types/purchase'

interface FormLine {
  rowId: number
  itemId: string
  quantity: string
  unitCost: string
}

const INPUT_CLASS =
  'w-full px-3 py-2 rounded-xl bg-surface-container border border-outline-variant/40 text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/40'

const todayIso = () => new Date().toLocaleDateString('en-CA')

interface Props {
  isOpen: boolean
  onClose: () => void
}

export const PurchaseFormModal: React.FC<Props> = ({ isOpen, onClose }) => {
  const { t } = useLocale()
  const p = t.purchasesPage.form
  return (
    <Modal isOpen={isOpen} onClose={onClose} title={p.title} description={p.subtitle} maxWidth="2xl">
      {/* Mounted only while open so every open gets fresh state and a fresh idempotency key. */}
      {isOpen && <PurchaseForm onClose={onClose} />}
    </Modal>
  )
}

const PurchaseForm: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { t, formatCurrency } = useLocale()
  const p = t.purchasesPage.form
  const toast = useToast()
  const itemsQuery = useInventoryItemsQuery()
  const createMutation = useCreatePurchaseMutation()

  // One key per form open, reused on every retry of the same intent.
  const [idempotencyKey] = useState(() => generateIdempotencyKey('pur'))
  const [purchasedOn, setPurchasedOn] = useState(todayIso)
  const [supplierName, setSupplierName] = useState('')
  const [note, setNote] = useState('')
  const [lines, setLines] = useState<FormLine[]>([{ rowId: 1, itemId: '', quantity: '', unitCost: '' }])
  const [nextRowId, setNextRowId] = useState(2)
  const [warnings, setWarnings] = useState<string[]>([])

  const items = itemsQuery.data ?? []

  const updateLine = (rowId: number, patch: Partial<FormLine>) =>
    setLines((prev) => prev.map((l) => (l.rowId === rowId ? { ...l, ...patch } : l)))

  const parsed = lines.map((l) => ({
    ...l,
    qty: l.quantity === '' ? NaN : Number(l.quantity),
    cost: l.unitCost === '' ? NaN : Number(l.unitCost),
  }))
  const isValid =
    purchasedOn !== '' &&
    parsed.length > 0 &&
    parsed.every((l) => l.itemId && l.qty > 0 && l.cost >= 0)
  // Integer cents so the preview total never accumulates float error.
  const previewCents = parsed.reduce(
    (acc, l) => (l.qty > 0 && l.cost >= 0 ? acc + Math.round(previewLineTotal(l.qty, l.cost) * 100) : acc),
    0,
  )

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!isValid) return
    createMutation.mutate(
      {
        idempotencyKey,
        purchasedOn,
        supplierName: supplierName.trim() || undefined,
        note: note.trim() || undefined,
        lines: parsed.map((l) => ({ inventoryItemId: l.itemId, quantity: l.qty, unitCost: l.cost })),
      },
      {
        onSuccess: (res) => {
          toast.success(t.purchasesPage.title, p.success)
          const distinct = Array.from(new Set(res.marginWarnings ?? []))
          if (distinct.length > 0) setWarnings(distinct)
          else onClose()
        },
        onError: (err: unknown) => toast.error(t.purchasesPage.title, getErrorMessage(err) || p.failed),
      },
    )
  }

  if (warnings.length > 0) {
    return (
      <div className="space-y-4">
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-4 space-y-2">
          <div className="flex items-center gap-2 text-sm font-bold text-on-surface">
            <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            <h4>{p.warningsTitle}</h4>
          </div>
          <p className="text-xs text-on-surface-variant">{p.warningsHint}</p>
          <ul className="list-disc pl-5 space-y-1 text-xs text-on-surface">
            {warnings.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        </div>
        <div className="flex justify-end">
          <Button type="button" onClick={onClose}>
            {p.close}
          </Button>
        </div>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <label htmlFor="purchase-date" className="text-xs font-bold text-on-surface">
            {p.date}
          </label>
          <input
            id="purchase-date"
            type="date"
            required
            max={todayIso()}
            value={purchasedOn}
            onChange={(e) => setPurchasedOn(e.target.value)}
            className={INPUT_CLASS}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="purchase-supplier" className="text-xs font-bold text-on-surface">
            {p.supplier}
          </label>
          <input
            id="purchase-supplier"
            type="text"
            maxLength={120}
            value={supplierName}
            onChange={(e) => setSupplierName(e.target.value)}
            placeholder={p.supplierPlaceholder}
            className={INPUT_CLASS}
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="purchase-note" className="text-xs font-bold text-on-surface">
          {p.note}
        </label>
        <input
          id="purchase-note"
          type="text"
          maxLength={500}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder={p.notePlaceholder}
          className={INPUT_CLASS}
        />
      </div>

      <div className="space-y-2">
        <h4 className="text-xs font-bold text-on-surface">{p.linesTitle}</h4>
        {parsed.map((line) => {
          const item = items.find((i) => i.id === line.itemId)
          const lineTotal = line.qty > 0 && line.cost >= 0 ? previewLineTotal(line.qty, line.cost) : null
          return (
            <div
              key={line.rowId}
              className="grid grid-cols-1 sm:grid-cols-[1fr_7rem_8rem_auto] gap-2 items-end p-3 rounded-xl border border-outline-variant/30 bg-surface-container-low"
            >
              <div className="space-y-1">
                <label htmlFor={`purchase-item-${line.rowId}`} className="text-[11px] font-semibold text-on-surface-variant">
                  {p.item}
                </label>
                <select
                  id={`purchase-item-${line.rowId}`}
                  required
                  value={line.itemId}
                  onChange={(e) => updateLine(line.rowId, { itemId: e.target.value })}
                  className={INPUT_CLASS}
                >
                  <option value="">{p.itemPlaceholder}</option>
                  {items
                    .filter((i) => i.id === line.itemId || !lines.some((l) => l.itemId === i.id))
                    .map((i) => (
                      <option key={i.id} value={i.id}>
                        {i.name} ({i.unit})
                      </option>
                    ))}
                </select>
              </div>
              <div className="space-y-1">
                <label htmlFor={`purchase-qty-${line.rowId}`} className="text-[11px] font-semibold text-on-surface-variant">
                  {item ? p.quantity.replace('{unit}', item.unit) : p.quantityShort}
                </label>
                <input
                  id={`purchase-qty-${line.rowId}`}
                  type="number"
                  required
                  min={0}
                  step="any"
                  value={line.quantity}
                  onChange={(e) => updateLine(line.rowId, { quantity: e.target.value })}
                  className={`${INPUT_CLASS} font-mono`}
                />
              </div>
              <div className="space-y-1">
                <label htmlFor={`purchase-cost-${line.rowId}`} className="text-[11px] font-semibold text-on-surface-variant">
                  {p.unitCost}
                </label>
                <input
                  id={`purchase-cost-${line.rowId}`}
                  type="number"
                  required
                  min={0}
                  step="any"
                  value={line.unitCost}
                  onChange={(e) => updateLine(line.rowId, { unitCost: e.target.value })}
                  className={`${INPUT_CLASS} font-mono`}
                />
              </div>
              <div className="flex items-center justify-between sm:justify-end gap-2">
                <span className="text-xs font-mono text-on-surface-variant sm:hidden">{p.lineTotal}</span>
                <span className="text-xs font-mono font-bold text-on-surface min-w-20 text-right">
                  {lineTotal === null ? '-' : formatCurrency(lineTotal)}
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  aria-label={p.removeLine}
                  disabled={lines.length === 1}
                  onClick={() => setLines((prev) => prev.filter((l) => l.rowId !== line.rowId))}
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </div>
          )
        })}
        <Button
          type="button"
          variant="outline"
          size="sm"
          leftIcon={<Plus className="w-4 h-4" />}
          disabled={lines.length >= 50}
          onClick={() => {
            setLines((prev) => [...prev, { rowId: nextRowId, itemId: '', quantity: '', unitCost: '' }])
            setNextRowId((n) => n + 1)
          }}
        >
          {p.addLine}
        </Button>
      </div>

      <div className="p-3 rounded-xl bg-surface-container border border-outline-variant/30 flex items-center justify-between">
        <div>
          <div className="text-xs font-bold text-on-surface">{p.previewTotal}</div>
          <div className="text-[11px] text-on-surface-variant">{p.previewNote}</div>
        </div>
        <div className="text-lg font-bold font-mono text-on-surface">{formatCurrency(previewCents / 100)}</div>
      </div>

      <div className="flex items-center justify-end gap-3 pt-1">
        <Button type="button" variant="outline" onClick={onClose} disabled={createMutation.isPending}>
          {p.cancel}
        </Button>
        <Button type="submit" isLoading={createMutation.isPending} disabled={!isValid}>
          {createMutation.isPending ? p.saving : p.save}
        </Button>
      </div>
    </form>
  )
}
