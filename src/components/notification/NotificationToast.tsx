import React from 'react'
import { motion, useReducedMotion } from 'motion/react'
import type { ToastItem } from './types'
import { useLocale } from '@/context/LocaleContext'

interface NotificationToastProps {
  toast: ToastItem
  onClose: (id: string) => void
}

export const NotificationToast: React.FC<NotificationToastProps> = ({ toast, onClose }) => {
  const { id, type, title, message, badge, timestamp, action } = toast
  const { t } = useLocale()
  const shouldReduceMotion = useReducedMotion()

  const getTypeStyles = () => {
    switch (type) {
      case 'error':
        return {
          iconBg: 'bg-error-container',
          iconColor: 'text-error',
          icon: 'close',
          badgeBg: 'bg-error-container text-error',
          actionBtn:
            'bg-error-container text-error hover:bg-error hover:text-on-error',
        }
      case 'warning':
        return {
          iconBg: 'bg-tertiary-fixed',
          iconColor: 'text-on-tertiary-fixed-variant',
          icon: 'warning',
          badgeBg: 'bg-tertiary-fixed text-on-tertiary-fixed-variant',
          actionBtn:
            'bg-surface-container-high text-on-surface hover:bg-surface-container-highest',
        }
      case 'info':
        return {
          iconBg: 'bg-surface-container-high',
          iconColor: 'text-primary',
          icon: 'info',
          badgeBg: 'bg-surface-container-high text-on-surface',
          actionBtn: 'bg-primary text-on-primary hover:bg-primary-hover',
        }
      case 'qris':
        return {
          iconBg: 'bg-secondary-fixed',
          iconColor: 'text-on-secondary-fixed',
          icon: 'qr_code_scanner',
          badgeBg: 'bg-secondary-fixed text-on-secondary-fixed',
          actionBtn: 'bg-primary text-on-primary hover:bg-primary-hover shadow-xs',
        }
      case 'success':
      default:
        return {
          iconBg: 'bg-primary-fixed',
          iconColor: 'text-on-primary-fixed',
          icon: 'check',
          badgeBg: 'bg-primary-fixed text-on-primary-fixed',
          actionBtn: 'bg-primary text-on-primary hover:bg-primary-hover',
        }
    }
  }

  const styles = getTypeStyles()

  return (
    <motion.div
      layout
      role="status"
      aria-live="polite"
      initial={
        shouldReduceMotion
          ? { opacity: 0 }
          : { opacity: 0, y: -20, scale: 0.92 }
      }
      animate={
        shouldReduceMotion
          ? { opacity: 1 }
          : { opacity: 1, y: 0, scale: 1 }
      }
      exit={
        shouldReduceMotion
          ? { opacity: 0 }
          : { opacity: 0, x: 50, scale: 0.9, transition: { duration: 0.18 } }
      }
      transition={
        shouldReduceMotion
          ? { duration: 0 }
          : { type: 'spring', stiffness: 420, damping: 28 }
      }
      className="pointer-events-auto w-full bg-surface-card p-4 rounded-2xl shadow-[0_12px_32px_rgba(0,0,0,0.12)] border border-outline-variant/50 flex items-start justify-between gap-3 text-on-surface transition-colors hover:bg-surface-container-low"
    >
      <div className="flex items-start gap-3 min-w-0 flex-1">
        <motion.div
          initial={shouldReduceMotion ? false : { scale: 0.4 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', stiffness: 500, damping: 22, delay: 0.05 }}
          className={`w-9 h-9 rounded-xl ${styles.iconBg} ${styles.iconColor} flex items-center justify-center shrink-0 shadow-xs`}
        >
          <span
            className="material-symbols-outlined text-[18px]"
            style={{ fontVariationSettings: "'FILL' 1" }}
          >
            {styles.icon}
          </span>
        </motion.div>

        <div className="flex flex-col min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-bold text-sm text-on-surface leading-tight">
              {title}
            </span>
            {badge && (
              <span
                className={`text-[11px] px-2 py-0.5 rounded-full font-semibold leading-none ${styles.badgeBg}`}
              >
                {badge}
              </span>
            )}
          </div>
          <p className="text-xs text-on-surface-variant mt-1 leading-relaxed break-words">
            {message}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-1.5 shrink-0 self-start">
        {timestamp && (
          <span className="text-[11px] text-on-surface-variant font-medium">
            {timestamp}
          </span>
        )}
        {action && (
          <button
            type="button"
            onClick={action.onClick}
            className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${styles.actionBtn}`}
          >
            {action.label}
          </button>
        )}
        <button
          type="button"
          onClick={() => onClose(id)}
          className="p-1 text-on-surface-variant hover:text-on-surface hover:bg-surface-container rounded-lg transition-colors cursor-pointer"
          title={t.components.notification.closeToast}
          aria-label={t.common.close}
        >
          <span className="material-symbols-outlined text-[16px] block">close</span>
        </button>
      </div>
    </motion.div>
  )
}
