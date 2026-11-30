import React from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from './Button'
import { useLocale } from '@/context/LocaleContext'

export interface PaginationProps {
  currentPage: number
  totalPages: number
  totalItems: number
  pageSize: number
  onPageChange: (page: number) => void
}

export const Pagination: React.FC<PaginationProps> = ({
  currentPage,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
}) => {
  const { t } = useLocale()
  const p = t.components.pagination
  const startItem = totalItems === 0 ? 0 : (currentPage - 1) * pageSize + 1
  const endItem = Math.min(currentPage * pageSize, totalItems)

  if (totalPages <= 1 && totalItems <= pageSize) {
    return (
      <div className="flex items-center justify-between text-xs text-slate-500 py-3">
        <span>{p.showing} {totalItems} {p.totalItems}</span>
      </div>
    )
  }

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 py-3 px-1 text-sm text-slate-600 dark:text-slate-400">
      <span className="text-xs">
        {p.showing} <strong className="text-slate-900 dark:text-slate-100">{startItem}</strong> -{' '}
        <strong className="text-slate-900 dark:text-slate-100">{endItem}</strong> {p.of}{' '}
        <strong className="text-slate-900 dark:text-slate-100">{totalItems}</strong> {p.items}
      </span>

      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={currentPage <= 1}
          onClick={() => onPageChange(currentPage - 1)}
          leftIcon={<ChevronLeft className="w-4 h-4" />}
        >
          {p.previous}
        </Button>

        <span className="text-xs font-semibold px-2 text-slate-700 dark:text-slate-300">
          {p.page} {currentPage} / {totalPages || 1}
        </span>

        <Button
          variant="outline"
          size="sm"
          disabled={currentPage >= totalPages}
          onClick={() => onPageChange(currentPage + 1)}
          rightIcon={<ChevronRight className="w-4 h-4" />}
        >
          {p.next}
        </Button>
      </div>
    </div>
  )
}
