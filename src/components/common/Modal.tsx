import React, { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { X } from 'lucide-react'
import { cn } from '@/utils/cn'
import { useLocale } from '@/context/LocaleContext'

export interface ModalProps {
  isOpen: boolean
  onClose: () => void
  title: string
  description?: string
  children: React.ReactNode
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl'
  icon?: React.ReactNode
}

/**
 * Reusable Modal component with Stitch Design Tokens and Motion animations.
 * Rendered into document.body via createPortal to prevent stacking context clipping.
 */
export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  description,
  children,
  maxWidth = 'md',
  icon,
}) => {
  const { t } = useLocale()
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

  const maxWidths = {
    sm: 'max-w-sm',
    md: 'max-w-md',
    lg: 'max-w-lg',
    xl: 'max-w-xl',
    '2xl': 'max-w-2xl',
    '3xl': 'max-w-3xl',
  }

  if (typeof document === 'undefined') return null

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto p-4"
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
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
          />

          {/* Modal dialog with energetic spring pop-up effect */}
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby={title ? 'modal-title' : undefined}
            aria-describedby={description ? 'modal-description' : undefined}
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
                : { opacity: 0, scale: 0.9, y: 14 }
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
            className={cn(
              'relative z-10 w-full bg-surface-card border border-outline-variant/60 text-on-surface shadow-[0_25px_60px_rgba(0,0,0,0.22)] rounded-2xl overflow-hidden will-change-[transform,opacity]',
              maxWidths[maxWidth],
            )}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4.5 border-b border-outline-variant/40 bg-surface-container-low/30">
              <div className="flex items-center gap-3.5 min-w-0">
                {icon && (
                  <motion.div
                    initial={
                      shouldReduceMotion
                        ? { scale: 1 }
                        : { scale: 0.3, rotate: -12, opacity: 0 }
                    }
                    animate={
                      shouldReduceMotion
                        ? { scale: 1 }
                        : { scale: 1, rotate: 0, opacity: 1 }
                    }
                    transition={{
                      type: 'spring',
                      damping: 14,
                      stiffness: 400,
                      delay: 0.06,
                    }}
                    className="shrink-0"
                  >
                    {icon}
                  </motion.div>
                )}
                <div className="min-w-0">
                  <h3 id="modal-title" className="text-lg font-bold text-on-surface tracking-tight truncate">
                    {title}
                  </h3>
                  {description && (
                    <p id="modal-description" className="text-xs text-on-surface-variant mt-0.5 leading-relaxed">
                      {description}
                    </p>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label={t.components.modal.close}
                className="p-1.5 rounded-xl text-on-surface-variant hover:text-on-surface hover:bg-surface-container active:scale-90 transition-all cursor-pointer shrink-0 ml-2"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="p-6">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  )
}
