import React from 'react'
import { cn } from '@/utils/cn'
import { useLocale } from '@/context/LocaleContext'
import {
  PRODUCT_TITLE,
  PRODUCT_BADGE,
  PRODUCT_TAGLINE,
} from '@/constants/brand'

export interface LoadingSpinnerProps {
  message?: string
  submessage?: string
  variant?: 'card' | 'minimal' | 'inline'
  className?: string
}

export const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({
  message: messageProp,
  submessage: submessageProp,
  variant = 'card',
  className,
}) => {
  const { t } = useLocale()
  const message = messageProp ?? t.components.loadingSpinner.message.replace('{brand}', PRODUCT_TITLE)
  const submessage = submessageProp ?? t.components.loadingSpinner.submessage

  if (variant === 'inline') {
    return (
      <div
        className={cn(
          'inline-flex items-center gap-2 text-xs font-medium text-on-surface-variant',
          className
        )}
      >
        <svg className="w-4 h-4 animate-spin text-primary" viewBox="0 0 24 24" fill="none">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
        </svg>
        <span>{message}</span>
      </div>
    )
  }

  if (variant === 'minimal') {
    return (
      <div className={cn('flex flex-col items-center justify-center p-8 gap-3 text-center', className)}>
        <div className="relative w-10 h-10 flex items-center justify-center">
          <svg className="w-10 h-10 animate-spin text-primary" viewBox="0 0 24 24" fill="none">
            <circle
              className="opacity-20 text-outline-variant"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="3"
            />
            <path className="opacity-90" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
        </div>
        <span className="text-xs font-semibold text-on-surface">{message}</span>
      </div>
    )
  }

  // Default: variant === 'card' (Branded KedaiMbo Loading Screen)
  return (
    <div className={cn('relative flex flex-col items-center justify-center text-center', className)}>
      {/* Soft Ambient Glow */}
      <div className="absolute -inset-4 bg-primary/10 rounded-3xl blur-2xl pointer-events-none" />

      {/* Main Card Container */}
      <div className="relative bg-surface-card/95 backdrop-blur-xl border border-outline-variant/60 rounded-3xl shadow-[0_12px_40px_rgb(0,0,0,0.06)] p-8 sm:p-10 flex flex-col items-center gap-5 max-w-[360px] w-full transition-all">
        {/* Animated Brand Emblem & Spinner Ring */}
        <div className="relative flex items-center justify-center my-1">
          {/* Outer Pulsing Aura */}
          <div className="absolute w-20 h-20 rounded-full bg-primary/15 animate-ping opacity-40" />

          {/* Smooth Rotating Outer Ring */}
          <svg
            className="w-20 h-20 animate-spin text-primary"
            viewBox="0 0 80 80"
            fill="none"
          >
            <circle
              cx="40"
              cy="40"
              r="34"
              stroke="currentColor"
              strokeWidth="4"
              className="text-outline-variant opacity-40"
            />
            <path
              d="M40 6 A 34 34 0 0 1 74 40"
              stroke="currentColor"
              strokeWidth="4.5"
              strokeLinecap="round"
            />
          </svg>

          {/* Center Brand Icon */}
          <div className="absolute w-12 h-12 rounded-2xl bg-primary text-on-primary flex items-center justify-center shadow-md shadow-primary/30">
            <span className="material-symbols-outlined text-[26px] animate-pulse">storefront</span>
          </div>
        </div>

        {/* Brand Title & Subtitle */}
        <div className="flex flex-col items-center gap-1">
          <div className="flex items-center gap-2">
            <span className="text-xl font-bold tracking-tight text-on-surface">
              {PRODUCT_TITLE}
            </span>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-secondary-container text-on-secondary-container uppercase tracking-wider">
              {PRODUCT_BADGE}
            </span>
          </div>
          <h3 className="text-sm font-semibold text-on-surface mt-1">
            {message}
          </h3>
          {submessage && (
            <p className="text-[11px] text-on-surface-variant leading-relaxed max-w-[250px]">
              {submessage}
            </p>
          )}
        </div>

        {/* Indeterminate Horizontal Progress Bar */}
        <div className="w-full bg-surface-container h-1.5 rounded-full overflow-hidden relative mt-1">
          <div className="absolute top-0 bottom-0 bg-primary rounded-full animate-indeterminate" />
        </div>

        {/* Security & Offline-Ready Pill */}
        <div className="pt-1 flex items-center gap-2 text-[10px] font-medium text-outline">
          <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
          <span>{PRODUCT_TAGLINE} • {t.components.loadingSpinner.taglineSuffix}</span>
        </div>
      </div>
    </div>
  )
}
export default LoadingSpinner
