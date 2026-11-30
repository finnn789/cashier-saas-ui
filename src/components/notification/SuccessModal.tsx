import React, { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import type { SuccessModalProps } from './types'
import { useLocale } from '@/context/LocaleContext'

export const SuccessModal: React.FC<SuccessModalProps> = ({
  isOpen,
  onClose,
  title: titleProp,
  description: descriptionProp,
  badge: badgeProp,
  metaItems,
  primaryAction,
  secondaryAction,
  children,
}) => {
  const { t } = useLocale()
  const shouldReduceMotion = useReducedMotion()
  const title = titleProp ?? t.components.notification.success.title
  const description = descriptionProp ?? t.components.notification.success.description
  const badge = badgeProp ?? t.components.notification.success.badge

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
          {/* Backdrop with subtle blur */}
          <motion.div
            aria-hidden="true"
            onClick={onClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.18 }}
            className="fixed inset-0 bg-inverse-surface/50 backdrop-blur-xs"
          />

          {/* Modal Container with Spring Pop-Up effect */}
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
                      : { scale: 0.3, rotate: -15, opacity: 0 }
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
                  className="w-12 h-12 rounded-xl bg-primary-fixed text-on-primary-fixed flex items-center justify-center shrink-0 shadow-xs"
                >
                  <span
                    className="material-symbols-outlined text-[28px]"
                    style={{ fontVariationSettings: "'FILL' 1" }}
                  >
                    check_circle
                  </span>
                </motion.div>
                <div className="flex flex-col">
                  <span className="text-xs px-2.5 py-0.5 rounded-full font-semibold w-fit leading-normal bg-primary-fixed text-on-primary-fixed">
                    {badge}
                  </span>
                  <h3 className="text-lg font-bold text-on-surface mt-1 leading-tight">
                    {title}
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
            <p className="text-sm text-on-surface-variant leading-relaxed">{description}</p>

            {/* Meta Items Card */}
            {metaItems && metaItems.length > 0 && (
              <div className="bg-surface-container-low p-3.5 rounded-xl flex flex-col gap-2 border border-outline-variant/20">
                {metaItems.map((item, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between text-xs text-on-surface-variant"
                  >
                    <span>{item.label}:</span>
                    <span
                      className={
                        item.isHighlight
                          ? 'text-primary font-bold font-mono text-sm'
                          : 'text-on-surface font-semibold font-mono'
                      }
                    >
                      {item.value}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {children}

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row items-center justify-end gap-2.5 pt-2">
              {secondaryAction && (
                <button
                  type="button"
                  onClick={secondaryAction.onClick || onClose}
                  className="w-full sm:w-auto px-5 py-2.5 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface font-semibold transition-colors text-center cursor-pointer text-sm"
                >
                  {secondaryAction.icon && (
                    <span className="material-symbols-outlined text-[18px] mr-1.5 align-middle">
                      {secondaryAction.icon}
                    </span>
                  )}
                  <span>{secondaryAction.label}</span>
                </button>
              )}

              {primaryAction ? (
                <button
                  type="button"
                  disabled={primaryAction.isLoading}
                  onClick={primaryAction.onClick}
                  className="w-full sm:w-auto px-5 py-2.5 rounded-lg bg-primary hover:bg-primary-hover active:bg-primary-active text-on-primary font-semibold transition-colors flex items-center justify-center gap-2 shadow-sm cursor-pointer text-sm disabled:opacity-60"
                >
                  {primaryAction.isLoading ? (
                    <span className="material-symbols-outlined text-[18px] animate-spin">
                      sync
                    </span>
                  ) : (
                    primaryAction.icon && (
                      <span className="material-symbols-outlined text-[18px]">
                        {primaryAction.icon}
                      </span>
                    )
                  )}
                  <span>{primaryAction.label}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onClose}
                  className="w-full sm:w-auto px-5 py-2.5 rounded-lg bg-primary hover:bg-primary-hover active:bg-primary-active text-on-primary font-semibold transition-colors text-center cursor-pointer text-sm"
                >
                  Selesai
                </button>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  )
}
