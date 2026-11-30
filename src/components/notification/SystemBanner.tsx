import React from 'react'
import type { SystemBannerProps } from './types'
import { useLocale } from '@/context/LocaleContext'

export const SystemBanner: React.FC<SystemBannerProps> = ({
  variant = 'maintenance',
  title,
  description,
  badge,
  icon,
  action,
  onClose,
  className = '',
}) => {
  const { t } = useLocale()
  const displayBadge = badge ?? t.components.notification.systemBannerBadge

  const getVariantStyles = () => {
    switch (variant) {
      case 'warning':
        return {
          iconBg: 'bg-tertiary-fixed text-on-tertiary-fixed-variant',
          defaultIcon: 'warning',
          badgeBg: 'bg-tertiary-fixed text-on-tertiary-fixed-variant',
          actionColor: 'text-tertiary',
        }
      case 'error':
        return {
          iconBg: 'bg-error-container text-error',
          defaultIcon: 'error',
          badgeBg: 'bg-error-container text-error',
          actionColor: 'text-error',
        }
      case 'success':
        return {
          iconBg: 'bg-primary-fixed text-on-primary-fixed',
          defaultIcon: 'check_circle',
          badgeBg: 'bg-primary-fixed text-on-primary-fixed',
          actionColor: 'text-primary',
        }
      case 'info':
        return {
          iconBg: 'bg-surface-container-high text-on-surface',
          defaultIcon: 'info',
          badgeBg: 'bg-surface-container text-on-surface',
          actionColor: 'text-primary',
        }
      case 'maintenance':
      default:
        return {
          iconBg: 'bg-tertiary-fixed text-on-tertiary-fixed-variant',
          defaultIcon: 'engineering',
          badgeBg: 'bg-tertiary-fixed text-on-tertiary-fixed-variant',
          actionColor: 'text-tertiary',
        }
    }
  }

  const styles = getVariantStyles()
  const displayIcon = icon || styles.defaultIcon

  return (
    <div
      role="region"
      aria-label={title}
      className={`bg-surface-container-lowest p-4 rounded-xl shadow-xs border border-outline-variant/30 flex items-start gap-4 transition-all ${className}`}
    >
      <div
        className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 shadow-xs ${styles.iconBg}`}
      >
        <span className="material-symbols-outlined text-[22px]">{displayIcon}</span>
      </div>

      <div className="flex flex-col flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-bold text-sm text-on-surface">{title}</span>
          {displayBadge && (
            <span
              className={`text-[10px] uppercase font-bold px-1.5 py-0.5 rounded leading-none ${styles.badgeBg}`}
            >
              {displayBadge}
            </span>
          )}
        </div>

        <p className="text-xs text-on-surface-variant leading-relaxed mt-1">{description}</p>

        {action && (
          <div className="pt-2">
            {action.href ? (
              <a
                href={action.href}
                className={`font-semibold text-xs hover:underline inline-flex items-center gap-1 ${styles.actionColor}`}
              >
                <span>{action.label}</span>
                <span className="material-symbols-outlined text-[15px]">arrow_forward</span>
              </a>
            ) : (
              <button
                type="button"
                onClick={action.onClick}
                className={`font-semibold text-xs hover:underline inline-flex items-center gap-1 cursor-pointer ${styles.actionColor}`}
              >
                <span>{action.label}</span>
                <span className="material-symbols-outlined text-[15px]">arrow_forward</span>
              </button>
            )}
          </div>
        )}
      </div>

      {onClose && (
        <button
          type="button"
          onClick={onClose}
          className="p-1 text-on-surface-variant hover:text-on-surface rounded transition-colors cursor-pointer"
          aria-label={t.components.notification.closeBanner}
        >
          <span className="material-symbols-outlined text-[18px] block">close</span>
        </button>
      )}
    </div>
  )
}
