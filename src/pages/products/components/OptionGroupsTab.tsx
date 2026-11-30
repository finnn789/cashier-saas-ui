import React, { useState } from 'react'
import { Plus, Check, Archive } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { useLocale } from '@/context/LocaleContext'
import { useToast } from '@/components/notification'
import { cn } from '@/utils/cn'
import { Modal } from '@/components/common/Modal'
import { Button } from '@/components/common/Button'
import { LoadingSpinner } from '@/components/feedback/LoadingSpinner'
import { EmptyState } from '@/components/feedback/EmptyState'
import { getErrorMessage } from '@/api/client'
import {
  useOutletOptionGroupsQuery,
  useCreateOptionGroupMutation,
  useUpdateOptionGroupMutation,
  useDeleteOptionGroupMutation,
  useCreateOptionMutation,
  useUpdateOptionMutation,
} from '@/api/inventory.api'
import type { OptionGroup } from '@/types/inventory'

// Outlet-level groups are not tied to a product, so the product-scoped hooks get an empty productId.
const NO_PRODUCT = ''

const inputClass =
  'w-full px-3 py-2 rounded-xl bg-surface border border-outline-variant/40 text-xs font-semibold text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/40'

interface GroupEditorProps {
  group: OptionGroup | null
  nextOrder: number
  onSaved: (id: string) => void
  onArchived: () => void
}

// Remounted (via key) whenever the selected group changes, so form state resets without effects.
const GroupEditor: React.FC<GroupEditorProps> = ({ group, nextOrder, onSaved, onArchived }) => {
  const { t, formatCurrency } = useLocale()
  const tg = t.products.optionGroupsTab
  const { can } = useAuth()
  const toast = useToast()
  const createGroup = useCreateOptionGroupMutation()
  const updateGroup = useUpdateOptionGroupMutation()
  const archiveGroup = useDeleteOptionGroupMutation()
  const createOption = useCreateOptionMutation()
  const updateOption = useUpdateOptionMutation()

  const [name, setName] = useState(group?.name ?? '')
  const [required, setRequired] = useState(group?.required ?? false)
  const [min, setMin] = useState(group?.minimumSelections ?? 0)
  const [max, setMax] = useState(group?.maximumSelections ?? 1)
  const [newOptName, setNewOptName] = useState('')
  const [newOptPrice, setNewOptPrice] = useState(0)
  const [confirmArchive, setConfirmArchive] = useState(false)

  const options = group?.options ?? []
  // Backend rule: required => min >= 1, optional => min = 0
  const effectiveMin = required ? Math.max(1, min) : 0

  const fail = (error: unknown) => toast.error(tg.toastTitle, getErrorMessage(error))

  const handleSaveGroup = async () => {
    const trimmed = name.trim()
    if (!trimmed) return
    const data = {
      name: trimmed,
      required,
      minimumSelections: effectiveMin,
      maximumSelections: max,
    }
    try {
      if (group) {
        // PUT is a full replace: send every field, keep displayOrder
        await updateGroup.mutateAsync({
          productId: NO_PRODUCT,
          groupId: group.id,
          data: { ...data, displayOrder: group.displayOrder },
        })
        onSaved(group.id)
      } else {
        const created = await createGroup.mutateAsync({
          productId: NO_PRODUCT,
          data: { ...data, displayOrder: nextOrder },
        })
        onSaved(created.id)
      }
      toast.success(tg.toastTitle, tg.saveSuccess)
    } catch (error) {
      fail(error)
    }
  }

  const handleAddOption = async () => {
    const trimmed = newOptName.trim()
    if (!group || !trimmed) return
    try {
      await createOption.mutateAsync({
        productId: NO_PRODUCT,
        groupId: group.id,
        data: {
          name: trimmed,
          priceAdjustment: Math.max(0, Math.trunc(newOptPrice) || 0),
          available: true,
          displayOrder: options.reduce((m, o) => Math.max(m, o.displayOrder), 0) + 1,
        },
      })
      setNewOptName('')
      setNewOptPrice(0)
      toast.success(tg.toastTitle, tg.optionSaveSuccess)
    } catch (error) {
      fail(error)
    }
  }

  const handleToggleOption = async (opt: NonNullable<OptionGroup['options']>[number]) => {
    if (!group) return
    try {
      // No DELETE for options: PUT full body with the flipped availability (price unchanged)
      await updateOption.mutateAsync({
        productId: NO_PRODUCT,
        groupId: group.id,
        optionId: opt.id,
        data: {
          name: opt.name,
          priceAdjustment: opt.priceAdjustment,
          available: !opt.available,
          displayOrder: opt.displayOrder,
        },
      })
    } catch (error) {
      fail(error)
    }
  }

  const handleArchive = async () => {
    if (!group) return
    try {
      await archiveGroup.mutateAsync({ productId: NO_PRODUCT, groupId: group.id })
      toast.success(tg.toastTitle, tg.archiveSuccess)
      onArchived()
    } catch (error) {
      fail(error)
    } finally {
      setConfirmArchive(false)
    }
  }

  return (
    <div className="rounded-2xl border border-outline-variant/40 bg-surface-container-low p-5 md:p-6 shadow-xs space-y-5">
      <div className="pb-4 border-b border-outline-variant/30">
        <h3 className="text-lg font-bold text-on-surface">{group ? group.name : tg.newGroupTitle}</h3>
        <p className="text-xs text-on-surface-variant mt-0.5">{tg.detailSubtitle}</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3.5">
        <div className="space-y-1">
          <label htmlFor="og-name" className="text-xs font-bold text-on-surface">
            {tg.groupName}
          </label>
          <input
            id="og-name"
            type="text"
            maxLength={120}
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={inputClass}
          />
        </div>
        <div className="space-y-1">
          <label htmlFor="og-rule" className="text-xs font-bold text-on-surface">
            {tg.rule}
          </label>
          <select
            id="og-rule"
            value={required ? 'REQUIRED' : 'OPTIONAL'}
            onChange={(e) => setRequired(e.target.value === 'REQUIRED')}
            className={cn(inputClass, 'cursor-pointer')}
          >
            <option value="REQUIRED">{tg.ruleRequired}</option>
            <option value="OPTIONAL">{tg.ruleOptional}</option>
          </select>
        </div>
        <div className="space-y-1">
          <label htmlFor="og-min" className="text-xs font-bold text-on-surface">
            {tg.minSelections}
          </label>
          <input
            id="og-min"
            type="number"
            min={required ? 1 : 0}
            max={20}
            disabled={!required}
            value={effectiveMin}
            onChange={(e) => setMin(Number(e.target.value))}
            className={inputClass}
          />
        </div>
        <div className="space-y-1">
          <label htmlFor="og-max" className="text-xs font-bold text-on-surface">
            {tg.maxSelections}
          </label>
          <input
            id="og-max"
            type="number"
            min={1}
            max={20}
            value={max}
            onChange={(e) => setMax(Number(e.target.value))}
            className={inputClass}
          />
        </div>
      </div>

      <div className="space-y-3 pt-2">
        <h4 className="text-xs font-bold text-on-surface uppercase tracking-wider">
          {tg.optionsHeading.replace('{count}', String(options.length))}
        </h4>
        {group ? (
          <div className="rounded-xl border border-outline-variant/30 overflow-hidden bg-surface">
            <table className="w-full text-left text-xs">
              <thead className="bg-surface-container text-on-surface-variant font-bold text-[10px] uppercase">
                <tr>
                  <th className="py-2.5 px-3">{tg.colOptionName}</th>
                  <th className="py-2.5 px-3">{tg.colPrice}</th>
                  <th className="py-2.5 px-3">{tg.colStatus}</th>
                  <th className="py-2.5 px-3 text-right">{tg.colActions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/20">
                {options.map((opt) => (
                  <tr key={opt.id} className="hover:bg-surface-container/30">
                    <td className="py-2.5 px-3 font-semibold text-on-surface">{opt.name}</td>
                    <td className="py-2.5 px-3 font-mono font-semibold text-on-surface">
                      +{formatCurrency(opt.priceAdjustment)}
                    </td>
                    <td className="py-2.5 px-3 text-on-surface-variant">
                      {opt.available ? tg.statusAvailable : tg.statusUnavailable}
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <button
                        type="button"
                        disabled={updateOption.isPending}
                        onClick={() => handleToggleOption(opt)}
                        className={cn(
                          'text-[11px] font-semibold hover:underline cursor-pointer disabled:opacity-50',
                          opt.available ? 'text-error' : 'text-primary',
                        )}
                      >
                        {opt.available ? tg.disable : tg.enable}
                      </button>
                    </td>
                  </tr>
                ))}
                {can('CATALOG_PRICE') && (
                  <tr className="bg-surface-container-low">
                    <td className="py-2.5 px-3">
                      <input
                        type="text"
                        aria-label={tg.newOptionName}
                        maxLength={120}
                        value={newOptName}
                        onChange={(e) => setNewOptName(e.target.value)}
                        placeholder={tg.newOptionName}
                        className="w-full px-2 py-1 rounded bg-surface border border-outline-variant/30 text-xs text-on-surface"
                      />
                    </td>
                    <td className="py-2.5 px-3">
                      <input
                        type="number"
                        aria-label={tg.newOptionPrice}
                        min={0}
                        step={500}
                        value={newOptPrice}
                        onChange={(e) => setNewOptPrice(Number(e.target.value))}
                        className="w-24 px-2 py-1 rounded bg-surface border border-outline-variant/30 text-xs font-mono text-on-surface"
                      />
                    </td>
                    <td className="py-2.5 px-3" />
                    <td className="py-2.5 px-3 text-right">
                      <Button
                        type="button"
                        size="sm"
                        isLoading={createOption.isPending}
                        disabled={!newOptName.trim()}
                        onClick={handleAddOption}
                      >
                        {tg.addOption}
                      </Button>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-xs text-on-surface-variant">{tg.saveGroupFirst}</p>
        )}
      </div>

      <div className="pt-4 border-t border-outline-variant/30 flex items-center justify-between">
        {group && can('CATALOG_ARCHIVE') ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setConfirmArchive(true)}
            leftIcon={<Archive className="h-3.5 w-3.5" />}
          >
            {tg.archiveGroup}
          </Button>
        ) : (
          <span />
        )}
        <Button
          type="button"
          isLoading={createGroup.isPending || updateGroup.isPending}
          disabled={!name.trim()}
          onClick={handleSaveGroup}
          leftIcon={<Check className="h-4 w-4" />}
        >
          {tg.saveChanges}
        </Button>
      </div>

      <Modal isOpen={confirmArchive} onClose={() => setConfirmArchive(false)} title={tg.archiveGroup} maxWidth="sm">
        <p className="text-sm text-on-surface-variant">{tg.archiveConfirm.replace('{name}', group?.name ?? '')}</p>
        <div className="flex items-center justify-end gap-2.5 pt-4">
          <Button type="button" variant="outline" size="sm" onClick={() => setConfirmArchive(false)}>
            {tg.cancel}
          </Button>
          <Button type="button" variant="danger" size="sm" isLoading={archiveGroup.isPending} onClick={handleArchive}>
            {tg.archiveGroup}
          </Button>
        </div>
      </Modal>
    </div>
  )
}

export const OptionGroupsTab: React.FC = () => {
  const { t } = useLocale()
  const tg = t.products.optionGroupsTab
  const groupsQuery = useOutletOptionGroupsQuery()

  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)

  const groups = groupsQuery.data ?? []
  const activeGroup = creating ? null : (groups.find((g) => g.id === selectedId) ?? groups[0] ?? null)
  const nextOrder = groups.reduce((m, g) => Math.max(m, g.displayOrder), 0) + 1

  const select = (id: string | null) => {
    setSelectedId(id)
    setCreating(false)
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <span className="text-xs text-on-surface-variant font-medium">{tg.subtitle}</span>
        <Button size="sm" onClick={() => setCreating(true)} leftIcon={<Plus className="h-4 w-4" />}>
          {tg.addGroup}
        </Button>
      </div>

      {groupsQuery.isLoading ? (
        <LoadingSpinner variant="inline" />
      ) : groupsQuery.isError ? (
        <div role="alert" className="text-xs text-error font-medium">
          {tg.loadError} {getErrorMessage(groupsQuery.error)}
        </div>
      ) : groups.length === 0 && !creating ? (
        <EmptyState
          title={tg.emptyTitle}
          description={tg.emptyDesc}
          actionLabel={tg.addGroup}
          onAction={() => setCreating(true)}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-5 items-start">
          <div className="rounded-2xl border border-outline-variant/40 bg-surface-container-low p-3 shadow-xs space-y-1.5">
            <div className="px-3 py-2 text-xs font-bold text-on-surface-variant uppercase tracking-wider">
              {tg.groupCount.replace('{count}', String(groups.length))}
            </div>
            {groups.map((grp) => {
              const rule = (grp.required ? tg.ruleSummaryRequired : tg.ruleSummaryOptional)
                .replace('{min}', String(grp.minimumSelections))
                .replace('{max}', String(grp.maximumSelections))
              return (
                <button
                  key={grp.id}
                  type="button"
                  onClick={() => select(grp.id)}
                  className={cn(
                    'w-full text-left p-3 rounded-xl transition-all cursor-pointer flex flex-col gap-1 border',
                    grp.id === activeGroup?.id
                      ? 'bg-primary-container/40 border-primary shadow-xs'
                      : 'bg-surface-container hover:bg-surface-container-high border-outline-variant/20',
                  )}
                >
                  <span className="text-sm font-bold text-on-surface">{grp.name}</span>
                  <span className="text-[11px] text-on-surface-variant">
                    {rule} | {tg.optionCount.replace('{count}', String(grp.options?.length ?? 0))}
                  </span>
                </button>
              )
            })}
          </div>

          <GroupEditor
            key={activeGroup?.id ?? 'new'}
            group={activeGroup}
            nextOrder={nextOrder}
            onSaved={select}
            onArchived={() => select(null)}
          />
        </div>
      )}
    </div>
  )
}

export default OptionGroupsTab
