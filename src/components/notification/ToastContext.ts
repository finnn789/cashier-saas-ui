import { createContext } from 'react'
import type { ToastItem } from './types'

export interface ToastContextType {
  toasts: ToastItem[]
  showToast: (toast: Omit<ToastItem, 'id'>) => string
  removeToast: (id: string) => void
  error: (title: string, message: string, options?: Partial<Omit<ToastItem, 'id' | 'type' | 'title' | 'message'>>) => string
  success: (title: string, message: string, options?: Partial<Omit<ToastItem, 'id' | 'type' | 'title' | 'message'>>) => string
  warning: (title: string, message: string, options?: Partial<Omit<ToastItem, 'id' | 'type' | 'title' | 'message'>>) => string
  info: (title: string, message: string, options?: Partial<Omit<ToastItem, 'id' | 'type' | 'title' | 'message'>>) => string
  qris: (title: string, message: string, options?: Partial<Omit<ToastItem, 'id' | 'type' | 'title' | 'message'>>) => string
}

export const ToastContext = createContext<ToastContextType | undefined>(undefined)
