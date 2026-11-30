import React from 'react'
import type { OfflineBannerProps } from './types'
import { useLocale } from '@/context/LocaleContext'

export const OfflineBanner: React.FC<OfflineBannerProps> = ({
  cachedTransactionsCount = 0,
  onSync,
  isSyncing = false,
  className = '',
}) => {
  const { t } = useLocale()
  const n = t.components.notification.offlineBanner

  return (
    <div
      role="status"
      className={`bg-surface-container-highest p-3.5 rounded-xl border border-outline-variant/30 flex items-center justify-between gap-3 shadow-xs ${className}`}
    >
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-9 h-9 rounded-lg bg-tertiary-container text-on-tertiary-container flex items-center justify-center shrink-0">
          <span className="material-symbols-outlined text-[20px]">cloud_off</span>
        </div>
        <div className="flex flex-col min-w-0">
          <span className="font-bold text-xs text-on-surface truncate">
            {n.title}
          </span>
          <span className="text-[11px] text-on-surface-variant truncate">
            {cachedTransactionsCount > 0
              ? n.cachedTransactions.replace('{count}', String(cachedTransactionsCount))
              : n.localHint}
          </span>
        </div>
      </div>

      {onSync && (
        <button
          type="button"
          disabled={isSyncing}
          onClick={onSync}
          className="shrink-0 px-3 py-1.5 rounded-lg bg-primary hover:bg-primary-hover active:bg-primary-active text-on-primary text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
        >
          <span
            className={`material-symbols-outlined text-[15px] ${isSyncing ? 'animate-spin' : ''}`}
          >
            sync
          </span>
          <span>{isSyncing ? n.connecting : n.sync}</span>
        </button>
      )}
    </div>
  )
}
