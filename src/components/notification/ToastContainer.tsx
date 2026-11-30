import React from 'react'
import { AnimatePresence } from 'motion/react'
import type { ToastItem } from './types'
import { NotificationToast } from './NotificationToast'

interface ToastContainerProps {
  toasts: ToastItem[]
  onClose: (id: string) => void
}

/**
 * Toast Container for Stacking Floating Notifications
 * Positioned fixed at top-right (top-20 right-6) as per Stitch Prototype.
 * Enhanced with AnimatePresence for smooth spring pop-up entrance and sliding exit.
 */
export const ToastContainer: React.FC<ToastContainerProps> = ({ toasts, onClose }) => {
  return (
    <div
      id="toast-live-container"
      className="fixed top-20 right-4 sm:right-6 z-50 flex flex-col gap-2.5 max-w-md w-full pointer-events-none"
      aria-live="polite"
    >
      <AnimatePresence mode="popLayout">
        {toasts.map((toast) => (
          <NotificationToast key={toast.id} toast={toast} onClose={onClose} />
        ))}
      </AnimatePresence>
    </div>
  )
}
