import React, { useState } from 'react'
import { ArrowDown, ArrowUp } from 'lucide-react'
import {
  useAttachProductOptionGroupsMutation,
  useOptionGroupsQuery,
  useOutletOptionGroupsQuery,
} from '@/api/inventory.api'
import { getErrorMessage } from '@/api/client'
import { Button } from '@/components/common/Button'
import { useToast } from '@/components/notification/useToast'
import { useLocale } from '@/context/LocaleContext'

/** Attach/detach/reorder outlet option groups for an existing product (full replace on save). */
export const ProductOptionGroupsSection: React.FC<{ productId: string | null }> = ({ productId }) => {
  const { t } = useLocale()
  const f = t.products.formPanel
  const toast = useToast()
  const outletGroups = useOutletOptionGroupsQuery()
  const attached = useOptionGroupsQuery(productId ?? '')
  const attach = useAttachProductOptionGroupsMutation()
  // null = untouched, follow the server
  const [edited, setEdited] = useState<string[] | null>(null)

  const all = outletGroups.data ?? []
  const selected = edited ?? (attached.data ?? []).map((g) => g.id)
  const ordered = [
    ...selected.flatMap((id) => all.filter((g) => g.id === id)),
    ...all.filter((g) => !selected.includes(g.id)),
  ]

  const toggle = (id: string) =>
    setEdited(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id])

  const move = (id: string, delta: number) => {
    const next = [...selected]
    const i = next.indexOf(id)
    const j = i + delta
    if (j < 0 || j >= next.length) return
    ;[next[i], next[j]] = [next[j], next[i]]
    setEdited(next)
  }

  const save = () => {
    if (!productId) return
    attach.mutate(
      { productId, groupIds: selected },
      {
        onSuccess: () => {
          setEdited(null)
          toast.success(f.groupsToastTitle, f.groupsSaved)
        },
        onError: (err) => toast.error(f.groupsToastTitle, getErrorMessage(err)),
      },
    )
  }

  return (
    <div className="space-y-3 rounded-2xl border border-outline-variant/30 bg-surface-container-low p-4">
      <div>
        <h4 className="text-xs font-bold uppercase tracking-wider text-on-surface">{f.groupsTitle}</h4>
        <p className="text-[11px] text-on-surface-variant">{f.groupsHint}</p>
      </div>

      {!productId ? (
        <p className="py-2 text-center text-xs italic text-on-surface-variant">{f.groupsSaveFirst}</p>
      ) : all.length === 0 ? (
        <p className="py-2 text-center text-xs italic text-on-surface-variant">{f.groupsEmpty}</p>
      ) : (
        <>
          <ul className="space-y-2">
            {ordered.map((g) => {
              const pos = selected.indexOf(g.id)
              const checked = pos >= 0
              return (
                <li
                  key={g.id}
                  className="flex items-center gap-2 rounded-xl border border-outline-variant/30 bg-surface p-2 text-xs"
                >
                  <input
                    id={`product-group-${g.id}`}
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggle(g.id)}
                    className="h-4 w-4 cursor-pointer accent-primary"
                  />
                  <label htmlFor={`product-group-${g.id}`} className="min-w-0 flex-1 cursor-pointer">
                    <span className="block truncate font-semibold text-on-surface">{g.name}</span>
                    <span className="block text-[11px] text-on-surface-variant">
                      {g.required ? f.groupsRequired : f.groupsOptional}
                      {' · '}
                      {f.groupsMinMax
                        .replace('{min}', String(g.minimumSelections))
                        .replace('{max}', String(g.maximumSelections))}
                      {' · '}
                      {f.groupsOptionCount.replace('{count}', String(g.options?.length ?? 0))}
                    </span>
                  </label>
                  {checked && (
                    <>
                      <button
                        type="button"
                        disabled={pos === 0}
                        onClick={() => move(g.id, -1)}
                        aria-label={f.groupsMoveUp.replace('{name}', g.name)}
                        className="cursor-pointer rounded-lg p-1 text-on-surface-variant hover:bg-surface-container disabled:opacity-40"
                      >
                        <ArrowUp className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        disabled={pos === selected.length - 1}
                        onClick={() => move(g.id, 1)}
                        aria-label={f.groupsMoveDown.replace('{name}', g.name)}
                        className="cursor-pointer rounded-lg p-1 text-on-surface-variant hover:bg-surface-container disabled:opacity-40"
                      >
                        <ArrowDown className="h-4 w-4" />
                      </button>
                    </>
                  )}
                </li>
              )
            })}
          </ul>
          <Button type="button" variant="secondary" isLoading={attach.isPending} onClick={save}>
            {f.groupsSave}
          </Button>
        </>
      )}
    </div>
  )
}
