import React, { useState } from 'react'
import { ChevronLeft, ChevronRight, Plus, Search } from 'lucide-react'
import { useCategoriesQuery, useProductsQuery } from '@/api/product.api'
import { getErrorMessage } from '@/api/client'
import { Button } from '@/components/common/Button'
import { EmptyState } from '@/components/feedback/EmptyState'
import { LoadingSpinner } from '@/components/feedback/LoadingSpinner'
import { useAuth } from '@/context/AuthContext'
import { useLocale } from '@/context/LocaleContext'
import { useDebounce } from '@/hooks/useDebounce'
import { cn } from '@/utils/cn'
import type { Product, ProductFilterParams } from '@/types/product'
import { ProductFormPanel } from './components/ProductFormPanel'
import { OptionGroupsTab } from './components/OptionGroupsTab'
import { CategoriesTab } from './components/CategoriesTab'

const PAGE_SIZE = 8
type StatusFilter = NonNullable<ProductFilterParams['status']>
type MainTab = 'products' | 'categories' | 'optionGroups'

const chipClass = (active: boolean) =>
  cn(
    'cursor-pointer rounded-full border px-4 py-1.5 text-sm font-medium transition-colors',
    active
      ? 'border-primary bg-primary-fixed text-on-primary-fixed'
      : 'border-outline-variant bg-surface-card text-on-surface-variant hover:bg-surface-container',
  )

const statusChip = (active: boolean) =>
  cn(
    'inline-flex rounded-full px-3 py-1 text-xs font-medium',
    active ? 'bg-primary-fixed text-on-primary-fixed' : 'bg-surface-container-high text-on-surface-variant',
  )

const marginOf = (p: Product) => (p.price > 0 && p.costPrice > 0 ? Math.round(((p.price - p.costPrice) / p.price) * 100) : null)

export const ProductsPage: React.FC = () => {
  const { t, formatCurrency } = useLocale()
  const l = t.products.listPage
  const { can } = useAuth()
  const showCost = can('RECIPE_MANAGE')
  const [mainTab, setMainTab] = useState<MainTab>('products')
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('ALL')
  const [status, setStatus] = useState<StatusFilter>('ACTIVE')
  const [page, setPage] = useState(1)
  // undefined = closed, null = create, Product = edit
  const [editing, setEditing] = useState<Product | null | undefined>(undefined)

  const debouncedSearch = useDebounce(search.trim(), 300)
  const categories = useCategoriesQuery()
  const products = useProductsQuery({
    page,
    limit: PAGE_SIZE,
    search: debouncedSearch || undefined,
    category,
    status,
  })

  const activeCategories = (categories.data ?? []).filter((c) => !c.archived)
  const items = products.data?.items ?? []
  const meta = products.data?.meta
  const totalPages = meta?.totalPages ?? 1

  const resetPage = <T,>(setter: (v: T) => void) => (v: T) => {
    setter(v)
    setPage(1)
  }

  const categoryName = (p: Product) =>
    activeCategories.find((c) => c.id === p.categoryId)?.name ?? p.categoryName ?? p.category ?? '-'
  const cost = (p: Product) => (p.costPrice > 0 ? formatCurrency(p.costPrice) : '-')
  const margin = (p: Product) => {
    const m = marginOf(p)
    return m === null ? (
      '-'
    ) : (
      <span className={cn('font-semibold', m < 50 ? 'text-error' : 'text-primary')}>{m}%</span>
    )
  }
  const chip = (p: Product) => (
    <span className={statusChip(p.isActive)}>{p.isActive ? l.chipActive : l.chipInactive}</span>
  )

  let body: React.ReactNode
  if (products.isLoading) {
    body = <LoadingSpinner variant="minimal" />
  } else if (products.error) {
    body = (
      <div role="alert" className="m-4 rounded-xl bg-error-container px-3.5 py-3 text-sm font-medium text-on-error-container">
        {getErrorMessage(products.error)}
      </div>
    )
  } else if (items.length === 0) {
    body = (
      <div className="p-4">
        <EmptyState title={l.emptyTitle} description={l.emptyDescription} />
      </div>
    )
  } else {
    body = (
      <>
        <table className="hidden w-full text-left text-sm md:table">
          <thead className="bg-surface-container-low text-xs text-on-surface-variant">
            <tr>
              {(showCost
                ? [l.colProduct, l.colCategory, l.colPrice, l.colCost, l.colMargin, l.colStatus]
                : [l.colProduct, l.colCategory, l.colPrice, l.colStatus]
              ).map((h) => (
                <th key={h} scope="col" className="px-5 py-3 font-normal">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-surface-container-high">
            {items.map((p) => (
              <tr
                key={p.id}
                onClick={() => setEditing(p)}
                className={cn('cursor-pointer hover:bg-surface-container-low', !p.isActive && 'text-on-surface-variant')}
              >
                <td className="px-5 py-3 font-semibold">
                  <button type="button" className="cursor-pointer text-left" onClick={() => setEditing(p)}>
                    {p.name}
                  </button>
                </td>
                <td className="px-5 py-3 text-on-surface-variant">{categoryName(p)}</td>
                <td className="px-5 py-3">{formatCurrency(p.price)}</td>
                {showCost && <td className="px-5 py-3">{cost(p)}</td>}
                {showCost && <td className="px-5 py-3">{margin(p)}</td>}
                <td className="px-5 py-3">{chip(p)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <ul className="divide-y divide-surface-container-high md:hidden">
          {items.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => setEditing(p)}
                className="flex w-full cursor-pointer flex-col gap-1 px-4 py-3 text-left"
              >
                <span className="flex items-start justify-between gap-2">
                  <span className="font-semibold text-on-surface">{p.name}</span>
                  {chip(p)}
                </span>
                <span className="text-xs text-on-surface-variant">{categoryName(p)}</span>
                <span className="flex items-center justify-between text-sm">
                  <span>{formatCurrency(p.price)}</span>
                  {showCost && (
                    <span className="text-xs text-on-surface-variant">
                      {l.colCost} {cost(p)} · {l.colMargin} {margin(p)}
                    </span>
                  )}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </>
    )
  }

  const pageNumbers = Array.from({ length: totalPages }, (_, i) => i + 1).filter(
    (n) => n === 1 || n === totalPages || Math.abs(n - page) <= 1,
  )

  return (
    <div className="space-y-4 p-4 sm:p-6 max-w-[1400px] mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" className="inline-flex rounded-xl bg-surface-container p-1 border border-outline-variant/30">
          <button
            role="tab"
            aria-selected={mainTab === 'products'}
            onClick={() => setMainTab('products')}
            className={cn(
              'rounded-lg px-4 py-1.5 text-xs font-bold transition-all cursor-pointer',
              mainTab === 'products'
                ? 'bg-primary text-on-primary shadow-xs'
                : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high/50',
            )}
          >
            {t.products.listPage.tabProducts}
          </button>
          <button
            role="tab"
            aria-selected={mainTab === 'categories'}
            onClick={() => setMainTab('categories')}
            className={cn(
              'rounded-lg px-4 py-1.5 text-xs font-bold transition-all cursor-pointer',
              mainTab === 'categories'
                ? 'bg-primary text-on-primary shadow-xs'
                : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high/50',
            )}
          >
            {l.tabCategories}
          </button>
          <button
            role="tab"
            aria-selected={mainTab === 'optionGroups'}
            onClick={() => setMainTab('optionGroups')}
            className={cn(
              'rounded-lg px-4 py-1.5 text-xs font-bold transition-all cursor-pointer',
              mainTab === 'optionGroups'
                ? 'bg-primary text-on-primary shadow-xs'
                : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high/50',
            )}
          >
            {l.tabOptionGroups}
          </button>
        </div>
        {mainTab === 'products' && can('CATALOG_PRICE') && (
          <Button onClick={() => setEditing(null)} leftIcon={<Plus className="h-4 w-4" />}>
            {l.addProduct}
          </Button>
        )}
      </div>

      {mainTab === 'categories' && <CategoriesTab />}
      {mainTab === 'optionGroups' && <OptionGroupsTab />}

      {mainTab === 'products' && (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-outline" />
              <input
                type="search"
                value={search}
                onChange={(e) => resetPage(setSearch)(e.target.value)}
                placeholder={l.searchPlaceholder}
                aria-label={l.searchPlaceholder}
                className="block w-full rounded-xl border border-outline-variant bg-surface-card py-2.5 pl-10 pr-3.5 text-sm text-on-surface outline-none placeholder:text-outline focus:border-primary"
              />
            </div>
            <div role="group" aria-label={l.categoryFilterLabel} className="flex flex-wrap gap-2">
              <button type="button" aria-pressed={category === 'ALL'} className={chipClass(category === 'ALL')} onClick={() => resetPage(setCategory)('ALL')}>
                {l.allCategories}
              </button>
              {activeCategories.map((c) => (
                <button key={c.id} type="button" aria-pressed={category === c.id} className={chipClass(category === c.id)} onClick={() => resetPage(setCategory)(c.id)}>
                  {c.name}
                </button>
              ))}
            </div>
            <select
              aria-label={l.statusFilterLabel}
              value={status}
              onChange={(e) => resetPage(setStatus)(e.target.value as StatusFilter)}
              className="cursor-pointer rounded-xl border border-outline-variant bg-surface-card px-3.5 py-2.5 text-sm text-on-surface outline-none focus:border-primary sm:ml-auto"
            >
              <option value="ACTIVE">{l.statusActive}</option>
              <option value="INACTIVE">{l.statusInactive}</option>
              <option value="ALL">{l.statusAll}</option>
            </select>
          </div>

          <div className="overflow-hidden rounded-2xl border border-outline-variant bg-surface-card">
            {body}
            {meta && items.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-surface-container-high px-5 py-3 text-xs text-on-surface-variant">
                <span>{l.showing.replace('{shown}', String(items.length)).replace('{total}', String(meta.totalItems))}</span>
                <nav aria-label="pagination" className="flex items-center gap-1">
                  <button type="button" aria-label={l.prevPage} disabled={page <= 1} onClick={() => setPage(page - 1)} className="cursor-pointer rounded-lg p-1.5 hover:bg-surface-container disabled:opacity-40">
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  {pageNumbers.map((n, i) => (
                    <React.Fragment key={n}>
                      {i > 0 && n - pageNumbers[i - 1] > 1 && <span>…</span>}
                      <button
                        type="button"
                        aria-current={n === page ? 'page' : undefined}
                        onClick={() => setPage(n)}
                        className={cn('min-w-7 cursor-pointer rounded-lg px-2 py-1', n === page ? 'bg-primary-fixed font-semibold text-on-primary-fixed' : 'hover:bg-surface-container')}
                      >
                        {n}
                      </button>
                    </React.Fragment>
                  ))}
                  <button type="button" aria-label={l.nextPage} disabled={page >= totalPages} onClick={() => setPage(page + 1)} className="cursor-pointer rounded-lg p-1.5 hover:bg-surface-container disabled:opacity-40">
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </nav>
              </div>
            )}
          </div>

          {editing !== undefined && (
            <ProductFormPanel
              key={editing?.id ?? 'new'}
              product={editing}
              categories={activeCategories}
              onClose={() => setEditing(undefined)}
            />
          )}
        </>
      )}
    </div>
  )
}
