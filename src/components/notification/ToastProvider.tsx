import React, { useState, useCallback } from 'react'
import { ToastContext } from './ToastContext'
import type { ToastItem, ToastType } from './types'
import { ToastContainer } from './ToastContainer'
import { useLocale } from '@/context/LocaleContext'

export interface ToastProviderProps {
  children: React.ReactNode
}

export const ToastProvider: React.FC<ToastProviderProps> = ({ children }) => {
  const { t } = useLocale()
  const [toasts, setToasts] = useState<ToastItem[]>([])

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id))
  }, [])

  const showToast = useCallback(
    (toast: Omit<ToastItem, 'id'>) => {
      const id = 'toast_' + Math.random().toString(36).substring(2, 9) + '_' + Date.now()
      const newToast: ToastItem = { ...toast, id }

      setToasts((prev) => [...prev, newToast])

      const duration = toast.duration ?? 4500
      if (duration > 0) {
        setTimeout(() => {
          removeToast(id)
        }, duration)
      }

      return id
    },
    [removeToast],
  )

  const helper = useCallback(
    (
      type: ToastType,
      title: string,
      message: string,
      options?: Partial<Omit<ToastItem, 'id' | 'type' | 'title' | 'message'>>,
    ) => {
      return showToast({
        type,
        title,
        message,
        ...options,
      })
    },
    [showToast],
  )

  const error = useCallback(
    (
      title: string,
      message: string,
      options?: Partial<Omit<ToastItem, 'id' | 'type' | 'title' | 'message'>>,
    ) => helper('error', title, message, { badge: t.components.notification.toastBadgeValidation, ...options }),
    [helper, t],
  )

  const success = useCallback(
    (
      title: string,
      message: string,
      options?: Partial<Omit<ToastItem, 'id' | 'type' | 'title' | 'message'>>,
    ) => helper('success', title, message, { timestamp: t.components.notification.toastJustNow, ...options }),
    [helper, t],
  )

  const warning = useCallback(
    (
      title: string,
      message: string,
      options?: Partial<Omit<ToastItem, 'id' | 'type' | 'title' | 'message'>>,
    ) => helper('warning', title, message, { badge: t.components.notification.toastBadgeWarning, ...options }),
    [helper, t],
  )

  const info = useCallback(
    (
      title: string,
      message: string,
      options?: Partial<Omit<ToastItem, 'id' | 'type' | 'title' | 'message'>>,
    ) => helper('info', title, message, options),
    [helper],
  )

  const qris = useCallback(
    (
      title: string,
      message: string,
      options?: Partial<Omit<ToastItem, 'id' | 'type' | 'title' | 'message'>>,
    ) => helper('qris', title, message, { badge: 'QRIS', ...options }),
    [helper],
  )

  return (
    <ToastContext.Provider
      value={{
        toasts,
        showToast,
        removeToast,
        error,
        success,
        warning,
        info,
        qris,
      }}
    >
      {children}
      <ToastContainer toasts={toasts} onClose={removeToast} />
    </ToastContext.Provider>
  )
}
