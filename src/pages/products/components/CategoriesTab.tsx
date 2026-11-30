import React, { useState } from 'react'
import { Plus, Check, Edit2, Trash2 } from 'lucide-react'
import { useToast } from '@/components/notification'
import { useAuth } from '@/context/AuthContext'
import { useLocale } from '@/context/LocaleContext'
import { Modal } from '@/components/common/Modal'
import { Button } from '@/components/common/Button'
import { LoadingSpinner } from '@/components/feedback/LoadingSpinner'
import { EmptyState } from '@/components/feedback/EmptyState'
import { getErrorMessage } from '@/api/client'
import {
  useCategoriesQuery,
  useCreateCategoryMutation,
  useUpdateCategoryMutation,
  useArchiveCategoryMutation,
} from '@/api/product.api'
import type { FnbCategory } from '@/types/product'

export const CategoriesTab: React.FC = () => {
  const { t } = useLocale()
  const { can } = useAuth()
  const tc = t.products.categoriesTab
  const toast = useToast()
  const categoriesQuery = useCategoriesQuery()
  const createCategory = useCreateCategoryMutation()
  const updateCategory = useUpdateCategoryMutation()
  const archiveCategory = useArchiveCategoryMutation()

  const [modalOpen, setModalOpen] = useState(false)
  const [editingCategory, setEditingCategory] = useState<FnbCategory | null>(null)
  const [categoryName, setCategoryName] = useState('')
  const [archiveTarget, setArchiveTarget] = useState<FnbCategory | null>(null)

  const categories = categoriesQuery.data ?? []
  const isSaving = createCategory.isPending || updateCategory.isPending

  const closeModal = () => setModalOpen(false)

  const handleOpenAdd = () => {
    setEditingCategory(null)
    setCategoryName('')
    setModalOpen(true)
  }

  const handleOpenEdit = (c: FnbCategory) => {
    setEditingCategory(c)
    setCategoryName(c.name)
    setModalOpen(true)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    const name = categoryName.trim()
    if (!name) return

    try {
      if (editingCategory) {
        // PUT is a full replace: keep the current displayOrder
        await updateCategory.mutateAsync({
          id: editingCategory.id,
          data: { name, displayOrder: editingCategory.displayOrder },
        })
      } else {
        const nextOrder = categories.reduce((max, c) => Math.max(max, c.displayOrder), 0) + 1
        await createCategory.mutateAsync({ name, displayOrder: nextOrder })
      }
      toast.success(tc.toastTitle, tc.saveSuccess)
      closeModal()
    } catch (error) {
      toast.error(tc.toastTitle, getErrorMessage(error))
    }
  }

  const handleConfirmArchive = async () => {
    if (!archiveTarget) return
    try {
      await archiveCategory.mutateAsync(archiveTarget.id)
      toast.success(tc.toastTitle, tc.archiveSuccess)
    } catch (error) {
      toast.error(tc.toastTitle, getErrorMessage(error))
    } finally {
      setArchiveTarget(null)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <span className="text-xs text-on-surface-variant font-medium">{tc.subtitle}</span>
        <Button size="sm" onClick={handleOpenAdd} leftIcon={<Plus className="h-4 w-4" />}>
          {tc.addCategoryBtn}
        </Button>
      </div>

      {categoriesQuery.isLoading ? (
        <LoadingSpinner variant="inline" />
      ) : categoriesQuery.isError ? (
        <div role="alert" className="text-xs text-error font-medium">
          {tc.loadError} {getErrorMessage(categoriesQuery.error)}
        </div>
      ) : categories.length === 0 ? (
        <EmptyState title={tc.emptyTitle} description={tc.emptyDesc} />
      ) : (
        <div className="rounded-2xl border border-outline-variant/40 bg-surface-container-low overflow-hidden shadow-xs">
          <table className="w-full text-left text-sm">
            <thead className="bg-surface-container text-on-surface-variant font-bold uppercase tracking-wider text-[11px]">
              <tr>
                <th className="py-3.5 px-6">{tc.colName}</th>
                <th className="py-3.5 px-4">{tc.colOrder}</th>
                <th className="py-3.5 px-6 text-right">{tc.colActions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/20">
              {categories.map((cat) => (
                <tr key={cat.id} className="hover:bg-surface-container/40 transition-colors">
                  <td className="py-4 px-6 font-semibold text-on-surface">{cat.name}</td>
                  <td className="py-4 px-4 text-xs font-mono">{cat.displayOrder}</td>
                  <td className="py-4 px-6 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => handleOpenEdit(cat)}
                        className="p-1.5 rounded-lg border border-outline-variant/30 text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-colors cursor-pointer"
                        title={tc.editAction}
                        aria-label={tc.editAction}
                      >
                        <Edit2 className="h-3.5 w-3.5" />
                      </button>
                      {can('CATALOG_ARCHIVE') && (
                        <button
                          type="button"
                          onClick={() => setArchiveTarget(cat)}
                          className="p-1.5 rounded-lg border border-outline-variant/30 text-on-surface-variant hover:text-error hover:bg-error-container/20 transition-colors cursor-pointer"
                          title={tc.archiveAction}
                          aria-label={tc.archiveAction}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={closeModal}
        title={editingCategory ? tc.editTitle : tc.addCategoryBtn}
        maxWidth="sm"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="space-y-1">
            <label htmlFor="category-name" className="text-xs font-bold text-on-surface">
              {tc.categoryName}
            </label>
            <input
              id="category-name"
              type="text"
              required
              maxLength={120}
              value={categoryName}
              onChange={(e) => setCategoryName(e.target.value)}
              placeholder={tc.placeholder}
              className="w-full px-3 py-2 rounded-xl bg-surface-container border border-outline-variant/40 text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/40"
            />
          </div>
          <div className="flex items-center justify-end gap-2.5 pt-2">
            <Button type="button" variant="outline" size="sm" onClick={closeModal}>
              {tc.cancel}
            </Button>
            <Button type="submit" size="sm" isLoading={isSaving} leftIcon={<Check className="h-3.5 w-3.5" />}>
              {tc.save}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={archiveTarget !== null}
        onClose={() => setArchiveTarget(null)}
        title={tc.archiveCategory}
        maxWidth="sm"
      >
        <p className="text-sm text-on-surface-variant">
          {tc.archiveConfirm.replace('{name}', archiveTarget?.name ?? '')}
        </p>
        <div className="flex items-center justify-end gap-2.5 pt-4">
          <Button type="button" variant="outline" size="sm" onClick={() => setArchiveTarget(null)}>
            {tc.cancel}
          </Button>
          <Button
            type="button"
            variant="danger"
            size="sm"
            isLoading={archiveCategory.isPending}
            onClick={handleConfirmArchive}
          >
            {tc.archiveCategory}
          </Button>
        </div>
      </Modal>
    </div>
  )
}

export default CategoriesTab
