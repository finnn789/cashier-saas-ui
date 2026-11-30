import React from 'react'
import { LoadingSpinner } from '@/components/feedback/LoadingSpinner'
import { getErrorMessage } from '@/api/client'
import { useLocale } from '@/context/LocaleContext'
import { cn } from '@/utils/cn'

export interface OutletRow {
  id: string
  name: string
  role: string
  active: boolean
}

interface Props {
  rows: OutletRow[]
  isLoading: boolean
  error: unknown
}

export const OutletAccessCard: React.FC<Props> = ({ rows, isLoading, error }) => {
  const { t } = useLocale()
  const p = t.profile.page
  return (
    <section className="rounded-2xl border border-outline-variant/40 bg-surface-card p-6 shadow-[0_8px_30px_rgba(0,0,0,0.06)]">
      <h2 className="text-base font-bold text-on-surface">{p.accessTitle}</h2>
      <p className="mt-1 mb-5 text-sm text-on-surface-variant">{p.accessDesc}</p>
      {isLoading ? (
        <LoadingSpinner variant="inline" message={p.accessLoading} />
      ) : (
        <>
          {error != null && (
            // Outlet-scoped tokens may get 403 on the outlet list; the active outlet row is still shown below.
            <div role="alert" className="mb-3 rounded-xl bg-error-container px-3.5 py-3 text-sm font-medium text-on-error-container">
              {p.accessError}: {getErrorMessage(error)}
            </div>
          )}
          {rows.length === 0 ? (
            <p className="text-sm text-on-surface-variant">{p.accessEmpty}</p>
          ) : (
            <ul className="space-y-3">
              {rows.map((o) => (
                <li
                  key={o.id}
                  className={cn(
                    'flex items-center gap-3 rounded-xl border border-outline-variant/40 px-4 py-3',
                    o.active && 'bg-surface-container-low',
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      'flex h-10 w-10 shrink-0 items-center justify-center rounded-lg font-bold',
                      o.active ? 'bg-primary text-on-primary' : 'bg-surface-container text-on-surface-variant',
                    )}
                  >
                    {o.name.charAt(0).toUpperCase()}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-on-surface">{o.name}</p>
                    {o.active && <p className="text-xs text-on-surface-variant">{p.currentBadge}</p>}
                  </div>
                  <span
                    className={cn(
                      'shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold',
                      o.active ? 'bg-primary-fixed text-on-primary-fixed' : 'bg-surface-container-high text-on-surface-variant',
                    )}
                  >
                    {o.role}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  )
}
