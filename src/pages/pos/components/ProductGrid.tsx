import React, { useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import { useProductsQuery, useCategoriesQuery } from '@/api/product.api'
import { getErrorMessage } from '@/api/client'
import { LoadingSpinner } from '@/components/feedback/LoadingSpinner'
import { EmptyState } from '@/components/feedback/EmptyState'
import { useLocale } from '@/context/LocaleContext'
import { cn } from '@/utils/cn'
import type { Product } from '@/types/product'

const PLACEHOLDER_BG = ['bg-secondary-container', 'bg-primary-fixed', 'bg-surface-container']

// The product hook paginates client-side (default 10), so ask for everything and filter locally.
const ALL = { limit: 500 }

export const ProductGrid: React.FC<{ onSelect: (p: Product) => void }> = ({ onSelect }) => {
  const { t, formatCurrency } = useLocale()
  const p = t.pos.page
  const [search, setSearch] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const products = useProductsQuery(ALL)
  const categories = useCategoriesQuery()

  const visible = useMemo(() => {
    const s = search.trim().toLowerCase()
    return (products.data?.items ?? []).filter(
      (x) => (!categoryId || x.categoryId === categoryId) && (!s || x.name.toLowerCase().includes(s)),
    )
  }, [products.data, search, categoryId])

  let body: React.ReactNode
  if (products.isLoading) {
    body = <LoadingSpinner variant="inline" />
  } else if (products.error) {
    body = (
      <div role="alert" className="rounded-xl bg-error-container px-3.5 py-3 text-sm font-medium text-on-error-container">
        {p.productsError}: {getErrorMessage(products.error)}
      </div>
    )
  } else if (visible.length === 0) {
    body = <EmptyState title={p.productsEmptyTitle} description={p.productsEmptyDesc} />
  } else {
    body = (
      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4">
        {visible.map((x, i) => (
          <li key={x.id}>
            <button
              type="button"
              disabled={!x.isActive}
              onClick={() => onSelect(x)}
              className="flex h-full w-full cursor-pointer flex-col overflow-hidden rounded-2xl border border-outline-variant/60 bg-surface-card text-left transition hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:border-outline-variant/60"
            >
              {x.imageUrl ? (
                <img src={x.imageUrl} alt="" loading="lazy" className="aspect-[4/3] w-full object-cover" />
              ) : (
                <div
                  aria-hidden="true"
                  className={cn(
                    'flex aspect-[4/3] w-full items-center justify-center text-3xl font-bold text-on-surface-variant/60',
                    PLACEHOLDER_BG[i % PLACEHOLDER_BG.length],
                  )}
                >
                  {x.name.charAt(0).toUpperCase()}
                </div>
              )}
              <div className="space-y-1 p-3">
                <p className="line-clamp-2 text-sm font-semibold text-on-surface">{x.name}</p>
                <p className="text-sm font-bold text-primary">{formatCurrency(x.price)}</p>
                {!x.isActive && (
                  <span className="inline-block rounded-full bg-error-container px-2 py-0.5 text-[11px] font-semibold text-on-error-container">
                    {p.unavailable}
                  </span>
                )}
              </div>
            </button>
          </li>
        ))}
      </ul>
    )
  }

  const chip = (active: boolean) =>
    cn(
      'shrink-0 cursor-pointer rounded-full border px-4 py-1.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
      active
        ? 'border-primary bg-primary text-on-primary'
        : 'border-outline-variant bg-surface-card text-on-surface hover:bg-surface-container',
    )

  return (
    <div className="min-w-0 space-y-4">
      <div className="relative">
        <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-outline" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={p.searchPlaceholder}
          aria-label={p.searchPlaceholder}
          className="block w-full rounded-xl border border-outline-variant bg-surface-card py-2.5 pr-3.5 pl-10 text-sm text-on-surface outline-none placeholder:text-outline focus:border-primary"
        />
      </div>
      <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label={p.title}>
        <button type="button" className={chip(categoryId === '')} onClick={() => setCategoryId('')}>
          {p.allCategories}
        </button>
        {(categories.data ?? [])
          .filter((c) => !c.archived)
          .map((c) => (
            <button key={c.id} type="button" className={chip(categoryId === c.id)} onClick={() => setCategoryId(c.id)}>
              {c.name}
            </button>
          ))}
      </div>
      {body}
    </div>
  )
}
