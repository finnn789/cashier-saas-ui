import React, { useState, useMemo } from 'react'
import { useLocale } from '@/context/LocaleContext'
import { useToast } from '@/components/notification'
import { useAuth } from '@/context/AuthContext'
import { cn } from '@/lib/utils'
import {
  useInventoryItemsQuery,
  useMovementsQuery,
  useRecordMovementMutation,
  useStockCountMutation,
  useCreateInventoryItemMutation,
} from '@/api/inventory.api'
import type { InventoryItem, StockCountLineRequest } from '@/types/inventory'

export type StockFilter = 'ALL' | 'SAFE' | 'LOW' | 'MINUS' | 'INACTIVE'

// Default form values for a new ingredient (grams-scale units: 500 g reorder level, 1000 g opening balance).
const DEFAULT_REORDER_LEVEL = 500
const DEFAULT_INITIAL_QTY = 1000

export const StockPage: React.FC = () => {
  const { t, formatCurrency } = useLocale()
  const { can } = useAuth()
  const toast = useToast()
  const p = t.stockPage
  // Stock count and ADJUSTMENT are STOCK_ADJUST; cost data is owner-only (the server omits it for the cashier).
  const canAdjust = can('STOCK_ADJUST')
  const canCreateItem = can('INVENTORY_ITEM_CREATE')
  const showCost = can('INVENTORY_ITEM_MANAGE')
  const colCount = showCost ? 7 : 6

  // Data Queries & Mutations
  const itemsQuery = useInventoryItemsQuery()
  const recordMovementMutation = useRecordMovementMutation()
  const stockCountMutation = useStockCountMutation()
  const createItemMutation = useCreateInventoryItemMutation()

  // Local View States
  const [filter, setFilter] = useState<StockFilter>('ALL')
  const [search, setSearch] = useState('')
  const [selectedIngredient, setSelectedIngredient] = useState<InventoryItem | null>(null)
  const [isOpnameMode, setIsOpnameMode] = useState(false)

  // Opname form states (physical counts per ingredient)
  const [physicalCounts, setPhysicalCounts] = useState<Record<string, number>>({})
  const [opnameNotes, setOpnameNotes] = useState('')

  // Record movement modal state
  const [showMovementModal, setShowMovementModal] = useState(false)
  const [movementIngredientId, setMovementIngredientId] = useState('')
  const [movementType, setMovementType] = useState<'RESTOCK' | 'WASTE' | 'ADJUSTMENT'>('RESTOCK')
  const [movementQty, setMovementQty] = useState(10)
  const [movementUnitCost, setMovementUnitCost] = useState<number | ''>('')
  const [movementNote, setMovementNote] = useState('')

  // Create Item Modal state
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [newItemName, setNewItemName] = useState('')
  const [newItemSku, setNewItemSku] = useState('')
  const [newItemUnit, setNewItemUnit] = useState('gram')
  const [newItemMinStock, setNewItemMinStock] = useState(DEFAULT_REORDER_LEVEL)
  const [newItemInitialQty, setNewItemInitialQty] = useState(DEFAULT_INITIAL_QTY)

  // Movements Query for History Drawer
  const movementsQuery = useMovementsQuery(selectedIngredient?.id || '', 0, 50)

  const items = useMemo(() => itemsQuery.data || [], [itemsQuery.data])

  // Count low & minus items
  const lowCount = useMemo(
    () => items.filter((i) => i.active && i.stockStatus === 'LOW').length,
    [items],
  )
  const minusCount = useMemo(
    () =>
      items.filter(
        (i) =>
          i.active &&
          (i.stockStatus === 'OUT' || i.stockStatus === 'NEGATIVE' || i.quantityOnHand <= 0),
      ).length,
    [items],
  )

  const filteredIngredients = useMemo(() => {
    return items.filter((item) => {
      let matchesFilter = true
      if (filter === 'SAFE') {
        matchesFilter = item.active && item.stockStatus === 'OK' && item.quantityOnHand > item.reorderLevel
      } else if (filter === 'LOW') {
        matchesFilter = item.active && item.stockStatus === 'LOW'
      } else if (filter === 'MINUS') {
        matchesFilter =
          item.active &&
          (item.stockStatus === 'OUT' || item.stockStatus === 'NEGATIVE' || item.quantityOnHand <= 0)
      } else if (filter === 'INACTIVE') {
        matchesFilter = !item.active
      }

      const q = search.toLowerCase().trim()
      const matchesSearch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        (item.sku && item.sku.toLowerCase().includes(q))

      return matchesFilter && matchesSearch
    })
  }, [items, filter, search])

  // Start Opname Mode
  const handleStartOpname = () => {
    const initialCounts: Record<string, number> = {}
    items.forEach((i) => {
      initialCounts[i.id] = i.quantityOnHand
    })
    setPhysicalCounts(initialCounts)
    setOpnameNotes('')
    setIsOpnameMode(true)
  }

  // Calculate Opname Total Difference
  const opnameCalculations = useMemo(() => {
    return items
      .filter((i) => i.active)
      .map((i) => {
        const physical = physicalCounts[i.id] ?? i.quantityOnHand
        const diff = physical - i.quantityOnHand
        const unitCost = i.averageUnitCost ?? 0
        const value = diff * unitCost
        return { ...i, physical, diff, value }
      })
  }, [items, physicalCounts])

  const totalDiffValue = useMemo(() => {
    return opnameCalculations.reduce((acc, cur) => acc + cur.value, 0)
  }, [opnameCalculations])

  // Save Opname Handler
  const handleSaveOpname = () => {
    const linesToSubmit: StockCountLineRequest[] = items
      .filter((i) => i.active)
      .map((i) => ({
        inventoryItemId: i.id,
        countedQuantity: physicalCounts[i.id] ?? i.quantityOnHand,
      }))

    stockCountMutation.mutate(
      {
        note: opnameNotes.trim() || undefined,
        lines: linesToSubmit,
      },
      {
        onSuccess: () => {
          setIsOpnameMode(false)
          toast.success(p.title, p.opname.successMessage)
        },
        onError: (err: unknown) => {
          const msg = err instanceof Error ? err.message : p.opname.saveFailed
          toast.error(p.title, msg)
        },
      },
    )
  }

  // Save Movement Handler
  const handleSaveMovement = (e: React.FormEvent) => {
    e.preventDefault()
    const targetItemId = movementIngredientId || (items[0]?.id ?? '')
    if (!targetItemId) {
      toast.error(p.title, p.selectIngredientFirst)
      return
    }

    const payloadCost =
      movementType === 'RESTOCK' && typeof movementUnitCost === 'number' && movementUnitCost > 0
        ? movementUnitCost
        : undefined

    recordMovementMutation.mutate(
      {
        itemId: targetItemId,
        data: {
          type: movementType,
          quantity: Math.abs(movementQty),
          reason: movementNote.trim() || p.movementReason[movementType],
          unitCost: payloadCost,
        },
      },
      {
        onSuccess: () => {
          setShowMovementModal(false)
          setMovementQty(10)
          setMovementUnitCost('')
          setMovementNote('')
          toast.success(p.title, p.movementSaved)
        },
        onError: (err: unknown) => {
          const msg = err instanceof Error ? err.message : p.movementFailed
          toast.error(p.title, msg)
        },
      },
    )
  }

  // Create Raw Material Handler
  const handleCreateItem = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newItemName.trim()) {
      toast.error(p.title, p.createModal.nameRequired)
      return
    }

    createItemMutation.mutate(
      {
        name: newItemName.trim(),
        sku: newItemSku.trim() || undefined,
        unit: newItemUnit.trim(),
        reorderLevel: Number(newItemMinStock),
        initialQuantity: Number(newItemInitialQty),
      },
      {
        onSuccess: () => {
          setShowCreateModal(false)
          setNewItemName('')
          setNewItemSku('')
          setNewItemUnit('gram')
          setNewItemMinStock(DEFAULT_REORDER_LEVEL)
          setNewItemInitialQty(DEFAULT_INITIAL_QTY)
          toast.success(p.title, p.createModal.success)
        },
        onError: (err: unknown) => {
          const msg = err instanceof Error ? err.message : p.createModal.failed
          toast.error(p.title, msg)
        },
      },
    )
  }

  // View: STOK OPNAME (Physical Count Reconciliation)
  if (canAdjust && isOpnameMode) {
    return (
      <div className="space-y-6 max-w-[1400px] mx-auto pb-12">
        {/* Back Crumb & Header */}
        <div className="space-y-2">
          <button
            type="button"
            onClick={() => setIsOpnameMode(false)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px]">arrow_back</span>
            <span>{p.backToIngredients}</span>
          </button>
          <h1 className="text-2xl font-bold tracking-tight text-on-surface">{p.opname.title}</h1>
          <p className="text-sm text-on-surface-variant">{p.opname.subtitle}</p>
        </div>

        {/* Split: Table & Side Panel */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-6 items-start">
          {/* Opname Table */}
          <div className="rounded-2xl border border-outline-variant/40 bg-surface-container-low overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-surface-container text-on-surface-variant font-bold uppercase tracking-wider text-[11px]">
                  <tr>
                    <th className="py-3.5 px-4">{p.opname.colIngredient}</th>
                    <th className="py-3.5 px-3">{p.opname.colUnit}</th>
                    <th className="py-3.5 px-4">{p.opname.colSystem}</th>
                    <th className="py-3.5 px-4 w-36">{p.opname.colPhysical}</th>
                    <th className="py-3.5 px-4">{p.opname.colDiff}</th>
                    <th className="py-3.5 px-4 text-right">{p.opname.colDiffValue}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/20">
                  {opnameCalculations.map((item) => (
                    <tr key={item.id} className="hover:bg-surface-container/30">
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-on-surface">{item.name}</div>
                        {item.sku && <div className="text-[11px] text-on-surface-variant font-mono">{item.sku}</div>}
                      </td>
                      <td className="py-3.5 px-3 text-xs text-on-surface-variant">{item.unit}</td>
                      <td className="py-3.5 px-4 text-xs font-mono">{item.quantityOnHand.toLocaleString('id-ID')}</td>
                      <td className="py-3.5 px-4">
                        <input
                          type="number"
                          value={item.physical}
                          onChange={(e) => {
                            const val = Number(e.target.value)
                            setPhysicalCounts((prev) => ({ ...prev, [item.id]: val }))
                          }}
                          className="w-28 px-2.5 py-1.5 rounded-lg bg-surface border border-outline-variant/40 text-xs font-mono font-bold text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/40 text-right"
                        />
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs font-bold">
                        <span
                          className={cn(
                            item.diff === 0
                              ? 'text-on-surface-variant'
                              : item.diff > 0
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-error',
                          )}
                        >
                          {item.diff > 0 ? `+${item.diff}` : item.diff}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-xs font-bold">
                        <span
                          className={cn(
                            item.value === 0
                              ? 'text-on-surface-variant'
                              : item.value > 0
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-error',
                          )}
                        >
                          {item.value === 0
                            ? 'Rp0'
                            : item.value > 0
                              ? `+${formatCurrency(item.value)}`
                              : `−${formatCurrency(Math.abs(item.value))}`}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Side Panel: Summary & Save */}
          <div className="rounded-2xl border border-outline-variant/40 bg-surface-container-low p-5 shadow-xs space-y-5 lg:sticky lg:top-24">
            <div>
              <h3 className="text-base font-bold text-on-surface">{p.opname.summaryTitle}</h3>
              <div className="mt-3 p-4 rounded-xl bg-surface-container border border-outline-variant/30 space-y-1">
                <span className="text-xs text-on-surface-variant font-medium">{p.opname.totalDiffValue}</span>
                <div
                  className={cn(
                    'text-xl font-bold font-mono',
                    totalDiffValue === 0
                      ? 'text-on-surface'
                      : totalDiffValue > 0
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-error',
                  )}
                >
                  {totalDiffValue === 0
                    ? 'Rp0'
                    : totalDiffValue > 0
                      ? `+${formatCurrency(totalDiffValue)}`
                      : `−${formatCurrency(Math.abs(totalDiffValue))}`}
                </div>
              </div>
              <p className="text-[11px] text-on-surface-variant mt-2 leading-relaxed">
                {p.opname.calculatedNote}
              </p>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-on-surface">{p.opname.notesLabel}</label>
              <textarea
                rows={3}
                value={opnameNotes}
                onChange={(e) => setOpnameNotes(e.target.value)}
                placeholder={p.opname.notesPlaceholder}
                className="w-full px-3 py-2 rounded-xl bg-surface border border-outline-variant/40 text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/40 resize-none"
              />
            </div>

            <div className="space-y-2 pt-2">
              <button
                type="button"
                onClick={handleSaveOpname}
                disabled={stockCountMutation.isPending}
                className="w-full py-2.5 rounded-xl bg-primary text-on-primary text-xs font-bold shadow-xs hover:opacity-90 disabled:opacity-50 transition-opacity flex items-center justify-center gap-2 cursor-pointer"
              >
                {stockCountMutation.isPending ? (
                  <span className="material-symbols-outlined text-[18px] animate-spin">progress_activity</span>
                ) : (
                  <span className="material-symbols-outlined text-[18px]">check</span>
                )}
                <span>{stockCountMutation.isPending ? p.saving : p.opname.saveButton}</span>
              </button>
              <button
                type="button"
                onClick={() => setIsOpnameMode(false)}
                disabled={stockCountMutation.isPending}
                className="w-full py-2.5 rounded-xl border border-outline-variant/40 text-xs font-semibold text-on-surface hover:bg-surface-container transition-colors cursor-pointer"
              >
                {p.opname.cancelButton}
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // View: STOK BAHAN BAKU (Main Dashboard View)
  return (
    <div className="space-y-6 max-w-[1400px] mx-auto pb-12">
      {/* Top Heading & Action Buttons */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-on-surface">{p.subtitle}</h1>
          <p className="text-sm text-on-surface-variant mt-1">
            {p.subtitleDetail.replace('{count}', String(items.length))}
          </p>
        </div>
        <div className="flex items-center gap-2.5 self-start sm:self-auto flex-wrap">
          {canCreateItem && (
            <button
              type="button"
              onClick={() => setShowCreateModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-outline-variant/40 bg-surface-container-low hover:bg-surface-container text-xs font-semibold text-on-surface transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-[16px]">add</span>
              <span>{p.addIngredient}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              if (items.length > 0 && !movementIngredientId) {
                setMovementIngredientId(items[0].id)
              }
              setShowMovementModal(true)
            }}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-outline-variant/40 bg-surface-container-low hover:bg-surface-container text-xs font-semibold text-on-surface transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px]">swap_vert</span>
            <span>{p.actions.recordMovement}</span>
          </button>
          {canAdjust && (
            <button
              type="button"
              onClick={handleStartOpname}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-bold shadow-xs hover:opacity-90 transition-opacity cursor-pointer"
            >
              <span className="material-symbols-outlined text-[16px]">inventory</span>
              <span>{p.actions.stockOpname}</span>
            </button>
          )}
        </div>
      </div>

      {/* Alert Banner for Low/Minus Stock */}
      {(lowCount > 0 || minusCount > 0) && (
        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="material-symbols-outlined text-amber-600 dark:text-amber-400 text-[22px] shrink-0 mt-0.5">
              warning
            </span>
            <div>
              <h4 className="text-sm font-bold text-on-surface">
                {p.alert.title.replace('{warningCount}', String(lowCount)).replace('{minusCount}', String(minusCount))}
              </h4>
              <p className="text-xs text-on-surface-variant mt-0.5 leading-relaxed">
                {p.alert.detail}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setFilter(minusCount > 0 ? 'MINUS' : 'LOW')}
            className="text-xs font-bold text-amber-700 dark:text-amber-400 hover:underline shrink-0 self-start md:self-auto cursor-pointer"
          >
            {p.alert.viewProblematic}
          </button>
        </div>
      )}

      {/* Toolbar: Search & Chips */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'ALL', label: p.filter.all },
              { id: 'SAFE', label: p.filter.safe },
              { id: 'LOW', label: p.filter.low },
              { id: 'MINUS', label: p.filter.minus },
              { id: 'INACTIVE', label: p.filter.inactive },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setFilter(item.id)}
              className={cn(
                'px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer',
                filter === item.id
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface-container hover:bg-surface-container-high text-on-surface-variant',
              )}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-64">
          <span className="material-symbols-outlined absolute left-3 top-2.5 text-[18px] text-on-surface-variant">
            search
          </span>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={p.filter.searchPlaceholder}
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-surface-container border border-outline-variant/30 text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/40"
          />
        </div>
      </div>

      {/* Ingredient Table */}
      <div className="rounded-2xl border border-outline-variant/40 bg-surface-container-low overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-surface-container text-on-surface-variant font-bold uppercase tracking-wider text-[11px]">
              <tr>
                <th className="py-3.5 px-4 sm:px-6">{p.table.name}</th>
                <th className="py-3.5 px-4">{p.skuColumn}</th>
                <th className="py-3.5 px-4">{p.table.currentStock}</th>
                <th className="py-3.5 px-4">{p.table.minStock}</th>
                {showCost && <th className="py-3.5 px-4">{p.table.cost}</th>}
                <th className="py-3.5 px-4">{p.table.status}</th>
                <th className="py-3.5 px-4 sm:px-6 text-right">{p.table.actions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/20">
              {itemsQuery.isLoading ? (
                <tr>
                  <td colSpan={colCount} className="py-12 text-center text-xs text-on-surface-variant">
                    <span className="material-symbols-outlined animate-spin text-[24px] mb-2 block">
                      progress_activity
                    </span>
                    {p.loading}
                  </td>
                </tr>
              ) : filteredIngredients.length === 0 ? (
                <tr>
                  <td colSpan={colCount} className="py-12 text-center text-xs text-on-surface-variant">
                    {p.empty}
                  </td>
                </tr>
              ) : (
                filteredIngredients.map((item) => {
                  const isMinus =
                    item.stockStatus === 'OUT' ||
                    item.stockStatus === 'NEGATIVE' ||
                    item.quantityOnHand <= 0
                  const isLow = item.stockStatus === 'LOW' && !isMinus
                  const cost = item.averageUnitCost ?? 0

                  return (
                    <tr
                      key={item.id}
                      onClick={() => setSelectedIngredient(item)}
                      className="hover:bg-surface-container/40 transition-colors cursor-pointer"
                    >
                      <td className="py-4 px-4 sm:px-6 font-semibold text-on-surface">{item.name}</td>
                      <td className="py-4 px-4 text-xs font-mono text-on-surface-variant">
                        {item.sku ? (
                          <span className="px-2 py-0.5 rounded bg-surface-container border border-outline-variant/20">
                            {item.sku}
                          </span>
                        ) : (
                          <span className="text-on-surface-variant/50">-</span>
                        )}
                      </td>
                      <td className="py-4 px-4 font-mono font-bold text-xs">
                        <span
                          className={cn(
                            isMinus
                              ? 'text-error'
                              : isLow
                                ? 'text-amber-600 dark:text-amber-400'
                                : 'text-on-surface',
                          )}
                        >
                          {item.quantityOnHand.toLocaleString('id-ID')} {item.unit}
                        </span>
                      </td>
                      <td className="py-4 px-4 font-mono text-xs text-on-surface-variant">
                        {item.reorderLevel.toLocaleString('id-ID')} {item.unit}
                      </td>
                      {showCost && (
                        <td className="py-4 px-4 text-xs font-mono">
                          {cost > 0 ? `${formatCurrency(cost)}/${item.unit}` : '-'}
                        </td>
                      )}
                      <td className="py-4 px-4">
                        {!item.active ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-surface-container text-on-surface-variant border border-outline-variant/30">
                            {p.filter.inactive}
                          </span>
                        ) : isMinus ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-error-container text-error border border-error/20">
                            <span className="w-1.5 h-1.5 rounded-full bg-error" />
                            {p.filter.minus}
                          </span>
                        ) : isLow ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                            {p.filter.low}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-primary/10 text-primary border border-primary/20">
                            <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                            {p.filter.safe}
                          </span>
                        )}
                      </td>
                      <td className="py-4 px-4 sm:px-6 text-right">
                        <span className="material-symbols-outlined text-on-surface-variant text-[18px]">
                          chevron_right
                        </span>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Slide-over Drawer for Movement History */}
      {selectedIngredient && (
        <div className="fixed inset-0 z-50 overflow-hidden">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs transition-opacity"
            onClick={() => setSelectedIngredient(null)}
          />
          <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
            <div className="w-screen max-w-md bg-surface border-l border-outline-variant/40 shadow-2xl flex flex-col justify-between">
              {/* Drawer Header */}
              <div className="p-5 border-b border-outline-variant/30 flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-on-surface">{p.drawer.title}</h3>
                  <p className="text-xs text-on-surface-variant mt-0.5">{selectedIngredient.name}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedIngredient(null)}
                  className="p-1 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-colors cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[20px]">close</span>
                </button>
              </div>

              {/* Drawer Content */}
              <div className="p-5 space-y-4 flex-1 overflow-y-auto">
                <div className="p-4 rounded-xl bg-surface-container border border-outline-variant/30 flex items-center justify-between">
                  <div>
                    <span className="text-xs text-on-surface-variant">{p.table.currentStock}</span>
                    <div className="text-lg font-bold font-mono text-on-surface">
                      {selectedIngredient.quantityOnHand.toLocaleString('id-ID')} {selectedIngredient.unit}
                    </div>
                  </div>
                  <span
                    className={cn(
                      'px-2.5 py-1 rounded-full text-[11px] font-bold',
                      !selectedIngredient.active
                        ? 'bg-surface-container text-on-surface-variant'
                        : selectedIngredient.quantityOnHand <= 0
                          ? 'bg-error-container text-error'
                          : selectedIngredient.stockStatus === 'LOW'
                            ? 'bg-amber-500/10 text-amber-700 dark:text-amber-400'
                            : 'bg-primary/10 text-primary',
                    )}
                  >
                    {!selectedIngredient.active
                      ? p.filter.inactive.toUpperCase()
                      : selectedIngredient.quantityOnHand <= 0
                        ? p.filter.minus.toUpperCase()
                        : selectedIngredient.stockStatus === 'LOW'
                          ? p.filter.low.toUpperCase()
                          : p.filter.safe.toUpperCase()}
                  </span>
                </div>

                <div className="space-y-3">
                  <span className="text-xs font-bold text-on-surface uppercase tracking-wider text-[10px]">
                    {p.drawerExtra.recentActivity}
                  </span>
                  {movementsQuery.isLoading ? (
                    <div className="py-6 text-center text-xs text-on-surface-variant">
                      <span className="material-symbols-outlined animate-spin text-[20px] mb-1 block">
                        progress_activity
                      </span>
                      {p.drawerExtra.loading}
                    </div>
                  ) : !movementsQuery.data || movementsQuery.data.length === 0 ? (
                    <p className="text-xs text-on-surface-variant italic py-4 text-center">
                      {p.drawerExtra.empty}
                    </p>
                  ) : (
                    movementsQuery.data.map((m) => {
                      const isPositive = m.quantityDelta > 0
                      const formattedTime = new Date(m.occurredAt).toLocaleString('id-ID', {
                        day: '2-digit',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })

                      return (
                        <div
                          key={m.id}
                          className="p-3 rounded-xl border border-outline-variant/20 bg-surface-container-low flex items-center justify-between"
                        >
                          <div>
                            <div className="text-xs font-semibold text-on-surface">
                              {m.reason ||
                                (m.type === 'RESTOCK' || m.type === 'SALE' || m.type === 'WASTE'
                                  ? p.movementReason[m.type]
                                  : p.movementReason.ADJUSTMENT)}
                            </div>
                            <div className="text-[10px] text-on-surface-variant mt-0.5">
                              {formattedTime} {m.actorName && `• ${m.actorName}`}
                            </div>
                          </div>
                          <div className="text-right">
                            <span
                              className={cn(
                                'text-xs font-mono font-bold block',
                                isPositive ? 'text-emerald-600 dark:text-emerald-400' : 'text-error',
                              )}
                            >
                              {isPositive ? `+${m.quantityDelta}` : m.quantityDelta} {selectedIngredient.unit}
                            </span>
                            {m.unitCost && m.unitCost > 0 && (
                              <span className="text-[10px] text-on-surface-variant font-mono">
                                @ {formatCurrency(m.unitCost)}
                              </span>
                            )}
                          </div>
                        </div>
                      )
                    })
                  )}
                </div>
              </div>

              {/* Drawer Footer */}
              <div className="p-5 border-t border-outline-variant/30 bg-surface-container-low flex justify-end">
                <button
                  type="button"
                  onClick={() => setSelectedIngredient(null)}
                  className="px-4 py-2 rounded-xl border border-outline-variant/40 text-xs font-semibold text-on-surface hover:bg-surface-container transition-colors cursor-pointer"
                >
                  {p.drawerExtra.close}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Record Movement Modal */}
      {showMovementModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/50 backdrop-blur-xs" onClick={() => setShowMovementModal(false)} />
          <div className="relative w-full max-w-md rounded-2xl bg-surface p-6 shadow-2xl border border-outline-variant/40 space-y-4">
            <h3 className="text-lg font-bold text-on-surface">{p.movementModal.title}</h3>
            <form onSubmit={handleSaveMovement} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-on-surface">{p.movementForm.ingredient}</label>
                <select
                  value={movementIngredientId}
                  onChange={(e) => setMovementIngredientId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-surface-container border border-outline-variant/40 text-xs text-on-surface focus:outline-none"
                >
                  {items.map((i) => (
                    <option key={i.id} value={i.id}>
                      {i.name} ({i.unit}) {i.sku ? `— ${i.sku}` : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-on-surface">{p.movementModal.type}</label>
                <div className={cn('grid gap-2', canAdjust ? 'grid-cols-3' : 'grid-cols-2')}>
                  <button
                    type="button"
                    onClick={() => setMovementType('RESTOCK')}
                    className={cn(
                      'py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer text-center',
                      movementType === 'RESTOCK' ? 'bg-primary text-on-primary' : 'bg-surface-container text-on-surface',
                    )}
                  >
                    {p.movementForm.typeRestock}
                  </button>
                  <button
                    type="button"
                    onClick={() => setMovementType('WASTE')}
                    className={cn(
                      'py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer text-center',
                      movementType === 'WASTE' ? 'bg-primary text-on-primary' : 'bg-surface-container text-on-surface',
                    )}
                  >
                    {p.movementForm.typeWaste}
                  </button>
                  {canAdjust && (
                    <button
                      type="button"
                      onClick={() => setMovementType('ADJUSTMENT')}
                      className={cn(
                        'py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer text-center',
                        movementType === 'ADJUSTMENT' ? 'bg-primary text-on-primary' : 'bg-surface-container text-on-surface',
                      )}
                    >
                      {p.movementForm.typeAdjustment}
                    </button>
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-on-surface">{p.movementModal.qty}</label>
                <input
                  type="number"
                  required
                  min={1}
                  value={movementQty}
                  onChange={(e) => setMovementQty(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-surface-container border border-outline-variant/40 text-xs text-on-surface font-mono"
                />
              </div>

              {/* Unit Cost only for RESTOCK */}
              {movementType === 'RESTOCK' && (
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-on-surface">{p.movementForm.unitCost}</label>
                  <input
                    type="number"
                    min={0}
                    value={movementUnitCost}
                    onChange={(e) => setMovementUnitCost(e.target.value === '' ? '' : Number(e.target.value))}
                    placeholder={p.movementForm.unitCostPlaceholder}
                    className="w-full px-3 py-2 rounded-xl bg-surface-container border border-outline-variant/40 text-xs text-on-surface font-mono"
                  />
                  <p className="text-[11px] text-on-surface-variant">
                    {p.movementForm.unitCostHint}
                  </p>
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-on-surface">{p.movementModal.notes}</label>
                <input
                  type="text"
                  value={movementNote}
                  onChange={(e) => setMovementNote(e.target.value)}
                  placeholder={p.movementForm.notesPlaceholder}
                  className="w-full px-3 py-2 rounded-xl bg-surface-container border border-outline-variant/40 text-xs text-on-surface"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowMovementModal(false)}
                  disabled={recordMovementMutation.isPending}
                  className="px-4 py-2 rounded-xl border border-outline-variant/40 text-xs font-semibold text-on-surface hover:bg-surface-container transition-colors cursor-pointer"
                >
                  {p.movementModal.cancel}
                </button>
                <button
                  type="submit"
                  disabled={recordMovementMutation.isPending}
                  className="px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-bold hover:opacity-90 disabled:opacity-50 transition-opacity cursor-pointer flex items-center gap-1.5"
                >
                  {recordMovementMutation.isPending && (
                    <span className="material-symbols-outlined text-[16px] animate-spin">progress_activity</span>
                  )}
                  <span>{recordMovementMutation.isPending ? p.saving : p.movementModal.save}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create Raw Material Modal */}
      {canCreateItem && showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/50 backdrop-blur-xs" onClick={() => setShowCreateModal(false)} />
          <div className="relative w-full max-w-md rounded-2xl bg-surface p-6 shadow-2xl border border-outline-variant/40 space-y-4">
            <h3 className="text-lg font-bold text-on-surface">{p.createModal.title}</h3>
            <form onSubmit={handleCreateItem} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-on-surface">{p.createModal.name}</label>
                <input
                  type="text"
                  required
                  value={newItemName}
                  onChange={(e) => setNewItemName(e.target.value)}
                  placeholder={p.createModal.namePlaceholder}
                  className="w-full px-3 py-2 rounded-xl bg-surface-container border border-outline-variant/40 text-xs text-on-surface"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-on-surface">{p.createModal.sku}</label>
                  <input
                    type="text"
                    value={newItemSku}
                    onChange={(e) => setNewItemSku(e.target.value)}
                    placeholder="ING-MILK-01"
                    className="w-full px-3 py-2 rounded-xl bg-surface-container border border-outline-variant/40 text-xs text-on-surface font-mono"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-on-surface">{p.createModal.unit}</label>
                  <input
                    type="text"
                    required
                    value={newItemUnit}
                    onChange={(e) => setNewItemUnit(e.target.value)}
                    placeholder={p.createModal.unitPlaceholder}
                    className="w-full px-3 py-2 rounded-xl bg-surface-container border border-outline-variant/40 text-xs text-on-surface"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-on-surface">{p.createModal.minStock}</label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={newItemMinStock}
                    onChange={(e) => setNewItemMinStock(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl bg-surface-container border border-outline-variant/40 text-xs text-on-surface font-mono"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-on-surface">{p.createModal.initialQty}</label>
                  <input
                    type="number"
                    min={0}
                    value={newItemInitialQty}
                    onChange={(e) => setNewItemInitialQty(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl bg-surface-container border border-outline-variant/40 text-xs text-on-surface font-mono"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  disabled={createItemMutation.isPending}
                  className="px-4 py-2 rounded-xl border border-outline-variant/40 text-xs font-semibold text-on-surface hover:bg-surface-container transition-colors cursor-pointer"
                >
                  {p.movementModal.cancel}
                </button>
                <button
                  type="submit"
                  disabled={createItemMutation.isPending}
                  className="px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-bold hover:opacity-90 disabled:opacity-50 transition-opacity cursor-pointer flex items-center gap-1.5"
                >
                  {createItemMutation.isPending && (
                    <span className="material-symbols-outlined text-[16px] animate-spin">progress_activity</span>
                  )}
                  <span>{createItemMutation.isPending ? p.saving : p.addIngredient}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default StockPage
