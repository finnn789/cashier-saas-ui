import React, { useEffect, useRef, useState } from 'react'
import { useOptionGroupsQuery } from '@/api/inventory.api'
import { getErrorMessage } from '@/api/client'
import { Button } from '@/components/common/Button'
import { Modal } from '@/components/common/Modal'
import { LoadingSpinner } from '@/components/feedback/LoadingSpinner'
import { useLocale } from '@/context/LocaleContext'
import { cn } from '@/utils/cn'
import type { Product } from '@/types/product'
import type { NewCartLine } from '../cart'

interface Props {
  product: Product
  onClose: () => void
  onConfirm: (line: NewCartLine) => void
}

/**
 * Loads the product's option groups. No (available) options: adds straight to the cart and renders nothing.
 */
export const OptionPickerModal: React.FC<Props> = ({ product, onClose, onConfirm }) => {
  const { t, formatCurrency } = useLocale()
  const p = t.pos.page
  const query = useOptionGroupsQuery(product.id)
  const [picked, setPicked] = useState<Record<string, string[]>>({})
  const autoAdded = useRef(false)

  const groups = (query.data ?? [])
    .map((g) => ({ ...g, options: (g.options ?? []).filter((o) => o.available) }))
    .filter((g) => g.options.length > 0)

  const plain: NewCartLine = {
    productId: product.id,
    name: product.name,
    unitPrice: product.price,
    optionIds: [],
    optionNames: [],
  }

  useEffect(() => {
    if (query.isSuccess && groups.length === 0 && !autoAdded.current) {
      autoAdded.current = true
      onConfirm(plain)
    }
  })

  const max = (g: (typeof groups)[number]) => (g.maximumSelections > 0 ? g.maximumSelections : Infinity)
  const min = (g: (typeof groups)[number]) => Math.max(g.minimumSelections, g.required ? 1 : 0)
  const valid = groups.every((g) => {
    const n = picked[g.id]?.length ?? 0
    return n >= min(g) && n <= max(g)
  })

  const toggle = (gid: string, oid: string, limit: number) =>
    setPicked((cur) => {
      const sel = cur[gid] ?? []
      if (sel.includes(oid)) return { ...cur, [gid]: sel.filter((x) => x !== oid) }
      // Single-choice groups swap; multi-choice groups stop at the maximum.
      if (limit === 1) return { ...cur, [gid]: [oid] }
      return sel.length >= limit ? cur : { ...cur, [gid]: [...sel, oid] }
    })

  const confirm = () => {
    const chosen = groups.flatMap((g) => g.options.filter((o) => picked[g.id]?.includes(o.id)))
    onConfirm({
      ...plain,
      unitPrice: product.price + chosen.reduce((s, o) => s + o.priceAdjustment, 0),
      optionIds: chosen.map((o) => o.id),
      optionNames: chosen.map((o) => o.name),
    })
  }

  if (query.isSuccess && groups.length === 0) return null

  return (
    <Modal isOpen onClose={onClose} title={p.optionsTitle.replace('{name}', product.name)} maxWidth="md">
      {query.isLoading ? (
        <LoadingSpinner variant="inline" message={p.optionsLoading} />
      ) : query.error ? (
        <div className="space-y-4">
          <div role="alert" className="rounded-xl bg-error-container px-3.5 py-3 text-sm font-medium text-on-error-container">
            {p.optionsError}: {getErrorMessage(query.error)}
          </div>
          <Button variant="secondary" className="w-full" isLoading={query.isFetching} onClick={() => void query.refetch()}>
            {p.optionsRetry}
          </Button>
        </div>
      ) : (
        <div className="space-y-5">
          {groups.map((g) => {
            const limit = max(g)
            return (
              <fieldset key={g.id} className="space-y-2">
                <legend className="flex w-full items-baseline justify-between text-sm font-semibold text-on-surface">
                  {g.name}
                  <span className="text-xs font-medium text-on-surface-variant">
                    {g.required && `${p.optionsRequired} · `}
                    {limit === Infinity ? '' : p.optionsPick.replace('{min}', String(min(g))).replace('{max}', String(limit))}
                  </span>
                </legend>
                {g.options.map((o) => {
                  const on = picked[g.id]?.includes(o.id) ?? false
                  return (
                    <label
                      key={o.id}
                      className={cn(
                        'flex cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-2.5 text-sm',
                        on ? 'border-primary bg-primary-fixed text-on-primary-fixed' : 'border-outline-variant bg-surface-card text-on-surface',
                      )}
                    >
                      <input
                        type={limit === 1 ? 'radio' : 'checkbox'}
                        name={g.id}
                        checked={on}
                        onChange={() => toggle(g.id, o.id, limit)}
                        className="accent-primary"
                      />
                      <span className="flex-1">{o.name}</span>
                      {o.priceAdjustment !== 0 && (
                        <span className="text-xs font-semibold">
                          {o.priceAdjustment > 0 ? '+' : ''}
                          {formatCurrency(o.priceAdjustment)}
                        </span>
                      )}
                    </label>
                  )
                })}
              </fieldset>
            )
          })}
          <Button className="w-full" disabled={!valid} onClick={confirm}>
            {p.optionsAdd}
          </Button>
        </div>
      )}
    </Modal>
  )
}
