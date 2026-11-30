import React, { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { PRODUCT_TITLE, BRAND_CONFIG } from '@/constants/brand'
import type { ErrorModalProps } from './types'
import { useLocale } from '@/context/LocaleContext'

export const ErrorModal: React.FC<ErrorModalProps> = ({
  isOpen,
  onClose,
  variant = 'auth',
  title,
  description,
  errorCode,
  attemptInfo,
  diagnostics,
  offlineFeatures,
  primaryAction,
  secondaryAction,
  children,
}) => {
  const { t } = useLocale()
  const em = t.components.notification.errorModal
  const shouldReduceMotion = useReducedMotion()

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    if (isOpen) {
      document.body.style.overflow = 'hidden'
      window.addEventListener('keydown', handleKeyDown)
    }
    return () => {
      document.body.style.overflow = 'unset'
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen, onClose])

  // Defaults based on variant
  const getVariantDefaults = () => {
    switch (variant) {
      case 'server':
        return {
          icon: 'dns',
          iconFill: true,
          iconBg: 'bg-tertiary-fixed text-on-tertiary-fixed-variant',
          badge: em.server.badge,
          badgeClass: 'text-tertiary bg-tertiary-fixed/60',
          title: title || em.server.title,
          description:
            description ||
            em.server.description.replace('{brand}', PRODUCT_TITLE),
          code: errorCode || 'REQ-98214-KMB',
          diagnostics:
            diagnostics ||
            em.server.diagnostics,
          primaryAction: primaryAction || {
            label: em.server.reload,
            icon: 'sync',
            onClick: () => window.location.reload(),
          },
          secondaryAction: secondaryAction || {
            label: em.server.whatsapp.replace('{brand}', PRODUCT_TITLE),
            icon: 'chat',
            href: `https://wa.me/${BRAND_CONFIG.supportPhone.replace(/[^0-9]/g, '')}`,
            target: '_blank',
          },
        }
      case 'offline':
        return {
          icon: 'wifi_off',
          iconFill: false,
          iconBg: 'bg-secondary-container text-on-secondary-container',
          badge: em.offline.badge,
          badgeClass: 'text-secondary bg-secondary-fixed',
          title: title || em.offline.title,
          description:
            description ||
            em.offline.description,
          code: errorCode,
          diagnostics,
          primaryAction: primaryAction || {
            label: em.offline.continueOffline,
            icon: 'check_circle',
            onClick: onClose,
          },
          secondaryAction: secondaryAction || {
            label: em.offline.checkWifi,
            onClick: onClose,
          },
        }
      case 'sync':
        return {
          icon: 'cloud_off',
          iconFill: true,
          iconBg: 'bg-error-container text-error',
          badge: em.sync.badge,
          badgeClass: 'text-error uppercase tracking-wider',
          title: title || em.sync.title,
          description:
            description ||
            em.sync.description.replace('{brand}', PRODUCT_TITLE),
          code: errorCode || 'HTTP_GATEWAY_TIMEOUT_504',
          diagnostics:
            diagnostics ||
            em.sync.diagnostics,
          primaryAction: primaryAction || {
            label: em.sync.forceSync,
            icon: 'sync',
            onClick: onClose,
          },
          secondaryAction: secondaryAction || {
            label: em.sync.closeAndSave,
            onClick: onClose,
          },
        }
      case 'custom':
        return {
          icon: 'error',
          iconFill: true,
          iconBg: 'bg-error-container text-error',
          badge: em.custom.badge,
          badgeClass: 'text-error bg-error-container/40',
          title: title || em.custom.title,
          description: description || em.custom.description,
          code: errorCode,
          diagnostics,
          primaryAction: primaryAction || {
            label: t.common.close,
            onClick: onClose,
          },
          secondaryAction,
        }
      case 'auth':
      default:
        return {
          icon: 'lock_person',
          iconFill: true,
          iconBg: 'bg-error-container text-error',
          badge: em.auth.badge,
          badgeClass: 'text-error bg-error-container/40',
          title: title || em.auth.title.replace('{brand}', PRODUCT_TITLE),
          description:
            description ||
            em.auth.description,
          code: errorCode || 'AUTH_INVALID_CREDENTIALS',
          diagnostics,
          primaryAction: primaryAction || {
            label: em.auth.retry,
            icon: 'refresh',
            onClick: onClose,
          },
          secondaryAction: secondaryAction || {
            label: em.auth.forgotPassword,
            onClick: onClose,
          },
        }
    }
  }

  const currentVariant = getVariantDefaults()

  if (typeof document === 'undefined') return null

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose()
          }}
        >
          {/* Backdrop */}
          <motion.div
            aria-hidden="true"
            onClick={onClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.18 }}
            className="fixed inset-0 bg-inverse-surface/50 backdrop-blur-xs"
          />

          {/* Modal with Spring Pop-Up */}
          <motion.div
            initial={
              shouldReduceMotion
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.88, y: 24 }
            }
            animate={
              shouldReduceMotion
                ? { opacity: 1 }
                : { opacity: 1, scale: 1, y: 0 }
            }
            exit={
              shouldReduceMotion
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.9, y: 12 }
            }
            transition={
              shouldReduceMotion
                ? { duration: 0 }
                : {
                    type: 'spring',
                    damping: 24,
                    stiffness: 350,
                    mass: 0.8,
                  }
            }
            className="relative z-10 bg-surface-container-lowest rounded-2xl max-w-lg w-full p-6 shadow-2xl flex flex-col gap-5 border border-outline-variant/30 text-on-surface will-change-[transform,opacity]"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <motion.div
                  initial={
                    shouldReduceMotion
                      ? { scale: 1 }
                      : { scale: 0.3, rotate: 12, opacity: 0 }
                  }
                  animate={
                    shouldReduceMotion
                      ? { scale: 1 }
                      : { scale: 1, rotate: 0, opacity: 1 }
                  }
                  transition={{
                    type: 'spring',
                    damping: 15,
                    stiffness: 400,
                    delay: 0.08,
                  }}
                  className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 shadow-xs ${currentVariant.iconBg}`}
                >
                  <span
                    className="material-symbols-outlined text-[28px]"
                    style={
                      currentVariant.iconFill ? { fontVariationSettings: "'FILL' 1" } : undefined
                    }
                  >
                    {currentVariant.icon}
                  </span>
                </motion.div>
                <div className="flex flex-col">
                  <span
                    className={`text-xs px-2.5 py-0.5 rounded-full font-semibold w-fit leading-normal ${currentVariant.badgeClass}`}
                  >
                    {currentVariant.badge}
                  </span>
                  <h3 className="text-lg font-bold text-on-surface mt-1 leading-tight">
                    {currentVariant.title}
                  </h3>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="p-1.5 text-on-surface-variant hover:text-on-surface hover:bg-surface-container rounded-lg transition-colors cursor-pointer"
                aria-label={t.components.notification.closeDialog}
              >
                <span className="material-symbols-outlined text-[20px] block">close</span>
              </button>
            </div>

            {/* Description Body */}
            <p className="text-sm text-on-surface-variant leading-relaxed">
              {currentVariant.description}
            </p>

            {/* Metadata / Diagnostic Block */}
            {(currentVariant.code ||
              attemptInfo ||
              currentVariant.diagnostics ||
              offlineFeatures) && (
              <div className="bg-surface-container-low p-3.5 rounded-xl flex flex-col gap-2 border border-outline-variant/20">
                {/* Error Code & Attempts */}
                {currentVariant.code && (
                  <div className="flex items-center justify-between text-xs text-on-surface-variant">
                    <span className="font-mono font-semibold text-[11px] text-on-surface">
                      {currentVariant.code}
                    </span>
                    {attemptInfo && (
                      <span className="text-error font-medium">
                        {em.attempt
                          .replace('{current}', String(attemptInfo.current))
                          .replace('{max}', String(attemptInfo.max))}
                      </span>
                    )}
                  </div>
                )}

                {/* Progress bar for attempts if available */}
                {attemptInfo && (
                  <div className="w-full bg-surface-variant h-1.5 rounded-full overflow-hidden">
                    <div
                      className="bg-error h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.min(
                          100,
                          (attemptInfo.current / attemptInfo.max) * 100,
                        )}%`,
                      }}
                    />
                  </div>
                )}

                {/* Offline Features Pill */}
                {offlineFeatures && (
                  <div className="flex items-center justify-between text-xs pt-1">
                    <div className="flex items-center gap-1.5 text-on-surface">
                      <span className="material-symbols-outlined text-[16px] text-primary">
                        print
                      </span>
                      <span>
                        {em.printReceipt.replace(
                          '{status}',
                          offlineFeatures.printReceiptReady ? em.ready : em.waiting,
                        )}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 text-on-surface">
                      <span className="material-symbols-outlined text-[16px] text-primary">
                        payments
                      </span>
                      <span>
                        {em.cash.replace(
                          '{status}',
                          offlineFeatures.cashActive ? t.common.active : t.common.inactive,
                        )}
                      </span>
                    </div>
                  </div>
                )}

                {/* Diagnostics Text */}
                {currentVariant.diagnostics && (
                  <div className="flex items-center gap-2 text-xs text-on-surface-variant pt-0.5">
                    <span className="w-2 h-2 rounded-full bg-tertiary animate-pulse shrink-0" />
                    <span>{currentVariant.diagnostics}</span>
                  </div>
                )}
              </div>
            )}

            {children}

            {/* Actions */}
            <div className="flex flex-col gap-2 pt-2">
              {currentVariant.primaryAction && (
                <button
                  type="button"
                  disabled={currentVariant.primaryAction.isLoading}
                  onClick={currentVariant.primaryAction.onClick}
                  className="w-full py-2.5 px-4 rounded-lg bg-primary hover:bg-primary-hover active:bg-primary-active text-on-primary font-semibold transition-colors flex items-center justify-center gap-2 shadow-sm cursor-pointer disabled:opacity-60"
                >
                  {currentVariant.primaryAction.isLoading ? (
                    <span className="material-symbols-outlined text-[18px] animate-spin">
                      sync
                    </span>
                  ) : (
                    currentVariant.primaryAction.icon && (
                      <span className="material-symbols-outlined text-[18px]">
                        {currentVariant.primaryAction.icon}
                      </span>
                    )
                  )}
                  <span>{currentVariant.primaryAction.label}</span>
                </button>
              )}

              {currentVariant.secondaryAction &&
                (currentVariant.secondaryAction.href ? (
                  <a
                    href={currentVariant.secondaryAction.href}
                    target={currentVariant.secondaryAction.target}
                    rel="noreferrer"
                    className="w-full py-2.5 px-4 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface font-semibold transition-colors flex items-center justify-center gap-2 text-center cursor-pointer text-sm"
                  >
                    {currentVariant.secondaryAction.icon && (
                      <span className="material-symbols-outlined text-[18px]">
                        {currentVariant.secondaryAction.icon}
                      </span>
                    )}
                    <span>{currentVariant.secondaryAction.label}</span>
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={currentVariant.secondaryAction.onClick}
                    className="w-full py-2.5 px-4 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface font-semibold transition-colors text-center cursor-pointer text-sm"
                  >
                    {currentVariant.secondaryAction.icon && (
                      <span className="material-symbols-outlined text-[18px] mr-1.5 align-middle">
                        {currentVariant.secondaryAction.icon}
                      </span>
                    )}
                    <span>{currentVariant.secondaryAction.label}</span>
                  </button>
                ))}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  )
}
