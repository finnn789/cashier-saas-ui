import React, { useEffect, useState } from 'react'
import { X, Plus, Trash2, Lock } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useCreateProductMutation, useDeleteProductMutation, useUpdateProductMutation } from '@/api/product.api'
import {
  useProductRecipeQuery,
  useUpdateProductRecipeMutation,
  useInventoryItemsQuery,
} from '@/api/inventory.api'
import { getErrorMessage } from '@/api/client'
import { applyServerFieldErrors } from '@/schema/auth.schema'
import { createProductSchema, type ProductFormValues } from '@/schema/product.schema'
import { Button } from '@/components/common/Button'
import { ImageUploadField } from '@/components/common/ImageUploadField'
import { Input } from '@/components/common/Input'
import { Modal } from '@/components/common/Modal'
import { Select } from '@/components/common/Select'
import { useAuth } from '@/context/AuthContext'
import { useLocale } from '@/context/LocaleContext'
import { cn } from '@/utils/cn'
import type { FnbCategory, Product } from '@/types/product'
import { ProductOptionGroupsSection } from './ProductOptionGroupsSection'

interface Props {
  /** null = create mode */
  product: Product | null
  categories: FnbCategory[]
  onClose: () => void
}

/** Right-side drawer. Mount with a `key` per product so state resets. */
export const ProductFormPanel: React.FC<Props> = ({ product, categories, onClose }) => {
  const { t, locale } = useLocale()
  const f = t.products.formPanel
  const { can } = useAuth()
  const canPrice = can('CATALOG_PRICE')
  const canRecipe = can('RECIPE_MANAGE')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [imageUrl, setImageUrl] = useState(product?.imageUrl ?? '')

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    setError,
    trigger,
    formState: { errors },
  } = useForm<ProductFormValues>({
    resolver: zodResolver(createProductSchema(f, { requireCategory: categories.length > 0 })),
    defaultValues: {
      name: product?.name ?? '',
      categoryId: product?.categoryId ?? '',
      price: product ? String(product.price) : '',
      description: product?.description ?? '',
      isActive: product?.isActive ?? true,
    },
  })

  // Sinkronisasi validasi saat bahasa diganti
  useEffect(() => {
    if (Object.keys(errors).length > 0) void trigger()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locale])

  const isActive = watch('isActive')
  const categoryId = watch('categoryId')

  const create = useCreateProductMutation()
  const update = useUpdateProductMutation()
  const remove = useDeleteProductMutation()
  const saving = create.isPending || update.isPending
  const apiError = create.error ?? update.error ?? remove.error

  // Recipe hooks & state
  const recipeQuery = useProductRecipeQuery(canRecipe ? (product?.id ?? '') : '')
  const inventoryQuery = useInventoryItemsQuery()
  const updateRecipe = useUpdateProductRecipeMutation()

  const initialRecipeLines = React.useMemo(() => {
    return (
      recipeQuery.data?.lines?.map((l) => ({
        inventoryItemId: l.inventoryItemId,
        quantityPerUnit: l.quantityPerUnit,
      })) ?? []
    )
  }, [recipeQuery.data])

  const [customRecipeLines, setCustomRecipeLines] = useState<
    Array<{ inventoryItemId: string; quantityPerUnit: number }> | null
  >(null)

  const recipeLines = customRecipeLines ?? initialRecipeLines
  const setRecipeLines = (
    updater:
      | Array<{ inventoryItemId: string; quantityPerUnit: number }>
      | ((
          prev: Array<{ inventoryItemId: string; quantityPerUnit: number }>,
        ) => Array<{ inventoryItemId: string; quantityPerUnit: number }>),
  ) => {
    setCustomRecipeLines((prev) => {
      const base = prev ?? initialRecipeLines
      return typeof updater === 'function' ? updater(base) : updater
    })
  }

  const availableItems = inventoryQuery.data?.filter((i) => i.active) ?? []

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && !confirmDelete && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose, confirmDelete])

  const onSubmit = (values: ProductFormValues) => {
    const data = {
      name: values.name.trim(),
      categoryId: values.categoryId?.trim() || (categories[0]?.id ?? ''),
      price: Number(values.price),
      description: values.description ? values.description.trim() : '',
      isActive: values.isActive,
      imageUrl,
    }
    const opts = {
      onSuccess: () => {
        if (product && recipeLines.length > 0) {
          updateRecipe.mutate({
            productId: product.id,
            lines: recipeLines.map((l) => ({
              inventoryItemId: l.inventoryItemId,
              quantityPerUnit: Number(l.quantityPerUnit),
            })),
          })
        }
        onClose()
      },
      onError: (err: unknown) => {
        applyServerFieldErrors(err, setError, ['name', 'categoryId', 'price', 'description'])
      },
    }
    if (product) update.mutate({ id: product.id, data }, opts)
    else create.mutate(data, opts)
  }

  return (
    <div className="fixed inset-0 z-40 flex justify-end">
      <div aria-hidden="true" className="absolute inset-0 bg-black/40" onClick={onClose} />
      <form
        role="dialog"
        aria-modal="true"
        aria-label={product ? f.editTitle : f.addTitle}
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="relative flex h-full w-full max-w-[520px] flex-col border-l border-outline-variant bg-surface-card text-on-surface shadow-2xl"
      >
        <header className="flex items-center justify-between border-b border-surface-container-high px-6 py-4">
          <h2 className="text-lg font-bold">{product ? f.editTitle : f.addTitle}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={f.close}
            className="cursor-pointer rounded-xl p-1.5 text-on-surface-variant hover:bg-surface-container"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
          <Input
            id="product-name"
            label={f.name}
            error={errors.name?.message}
            {...register('name')}
            autoFocus
          />

          <Select
            label={f.category}
            value={categoryId}
            onChange={(e) => setValue('categoryId', e.target.value, { shouldValidate: true })}
            options={categories.map((c) => ({ label: c.name, value: c.id }))}
            placeholder={f.categoryPlaceholder}
            error={errors.categoryId?.message}
          />

          <Input
            id="product-price"
            label={f.price}
            type="number"
            min={0}
            inputMode="numeric"
            error={errors.price?.message}
            readOnly={!canPrice}
            rightIcon={canPrice ? undefined : <Lock className="h-4 w-4" />}
            helperText={canPrice ? undefined : f.priceOwnerOnly}
            {...register('price')}
          />

          <ImageUploadField
            value={imageUrl}
            onChange={setImageUrl}
            label={t.products.drawer.imageUrlLabel}
            hint={t.products.drawer.imagePreviewDesc}
          />

          <div className="space-y-1.5">
            <label htmlFor="product-description" className="block text-xs font-semibold text-on-surface">
              {f.description}
            </label>
            <textarea
              id="product-description"
              rows={3}
              {...register('description')}
              className="block w-full rounded-xl border border-outline-variant bg-surface-container-low px-3.5 py-2.5 text-sm text-on-surface outline-none hover:border-outline focus:border-primary focus:bg-surface-card"
            />
            {errors.description?.message && (
              <p className="text-xs text-error">{errors.description.message}</p>
            )}
          </div>

          <div className="flex items-center justify-between gap-4">
            <div>
              <p id="product-active-label" className="text-sm font-semibold">{f.active}</p>
              <p className="text-xs text-on-surface-variant">{f.activeHint}</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={isActive}
              aria-labelledby="product-active-label"
              onClick={() => setValue('isActive', !isActive, { shouldValidate: true })}
              className={cn(
                'relative h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors',
                isActive ? 'bg-primary' : 'bg-outline-variant',
              )}
            >
              <span
                className={cn(
                  'absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all',
                  isActive ? 'left-[22px]' : 'left-0.5',
                )}
              />
            </button>
          </div>

          {/* Resep Bahan Baku (Recipe Mapping) */}
          {product && canRecipe && (
            <div className="space-y-3 rounded-2xl border border-outline-variant/30 bg-surface-container-low p-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-on-surface">
                    {f.recipeTitle}
                  </h4>
                  <p className="text-[11px] text-on-surface-variant">
                    {f.recipeHint}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (availableItems.length > 0) {
                      setRecipeLines((prev) => [
                        ...prev,
                        { inventoryItemId: availableItems[0].id, quantityPerUnit: 1 },
                      ])
                    }
                  }}
                  className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>{f.addIngredient}</span>
                </button>
              </div>

              {recipeLines.length === 0 ? (
                <p className="py-2 text-center text-xs italic text-on-surface-variant">
                  {f.noIngredients}
                </p>
              ) : (
                <div className="space-y-2">
                  {recipeLines.map((line, idx) => {
                    const selectedItem = availableItems.find((i) => i.id === line.inventoryItemId)
                    return (
                      <div
                        key={idx}
                        className="flex items-center gap-2 rounded-xl border border-outline-variant/30 bg-surface p-2 text-xs"
                      >
                        <select
                          value={line.inventoryItemId}
                          onChange={(e) => {
                            const newId = e.target.value
                            setRecipeLines((prev) =>
                              prev.map((l, i) => (i === idx ? { ...l, inventoryItemId: newId } : l)),
                            )
                          }}
                          className="flex-1 rounded-lg border border-outline-variant/30 bg-surface-container px-2 py-1.5 text-xs text-on-surface focus:outline-none"
                        >
                          {availableItems.map((item) => (
                            <option key={item.id} value={item.id}>
                              {item.name} ({item.unit})
                            </option>
                          ))}
                        </select>
                        <input
                          type="number"
                          min={0.001}
                          step="any"
                          value={line.quantityPerUnit}
                          onChange={(e) => {
                            const val = Number(e.target.value)
                            setRecipeLines((prev) =>
                              prev.map((l, i) => (i === idx ? { ...l, quantityPerUnit: val } : l)),
                            )
                          }}
                          className="w-20 rounded-lg border border-outline-variant/30 bg-surface-container px-2 py-1.5 text-right font-mono text-xs text-on-surface focus:outline-none"
                        />
                        <span className="w-10 text-xs font-medium text-on-surface-variant">
                          {selectedItem?.unit ?? ''}
                        </span>
                        <button
                          type="button"
                          onClick={() => setRecipeLines((prev) => prev.filter((_, i) => i !== idx))}
                          className="cursor-pointer rounded-lg p-1 text-on-surface-variant hover:bg-surface-container hover:text-error"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )}

          <ProductOptionGroupsSection productId={product?.id ?? null} />

          {apiError && (
            <div role="alert" className="rounded-xl bg-error-container px-3.5 py-3 text-sm font-medium text-on-error-container">
              {getErrorMessage(apiError)}
            </div>
          )}
        </div>

        <footer className="flex items-center gap-3 border-t border-surface-container-high px-6 py-4">
          {product && can('CATALOG_ARCHIVE') && (
            <Button type="button" variant="ghost" className="text-error" onClick={() => setConfirmDelete(true)}>
              {f.delete}
            </Button>
          )}
          <div className="ml-auto flex gap-3">
            <Button type="button" variant="secondary" onClick={onClose}>
              {f.cancel}
            </Button>
            <Button type="submit" isLoading={saving}>
              {f.save}
            </Button>
          </div>
        </footer>
      </form>

      <Modal isOpen={confirmDelete} onClose={() => setConfirmDelete(false)} title={f.deleteTitle} maxWidth="sm">
        <p className="text-sm text-on-surface-variant">{f.deleteConfirm.replace('{name}', product?.name ?? '')}</p>
        <div className="mt-5 flex justify-end gap-3">
          <Button variant="secondary" onClick={() => setConfirmDelete(false)}>
            {f.cancel}
          </Button>
          <Button
            variant="danger"
            isLoading={remove.isPending}
            onClick={() =>
              product &&
              remove.mutate(product.id, {
                onSuccess: onClose,
                onSettled: () => setConfirmDelete(false),
              })
            }
          >
            {f.delete}
          </Button>
        </div>
      </Modal>
    </div>
  )
}
