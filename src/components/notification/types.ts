import React from 'react'

export type ToastType = 'error' | 'success' | 'warning' | 'info' | 'qris'

export interface ToastAction {
  label: string
  onClick: () => void
}

export interface ToastItem {
  id: string
  type: ToastType
  title: string
  message: string
  badge?: string
  timestamp?: string
  action?: ToastAction
  duration?: number
}

export type ErrorModalVariant = 'auth' | 'server' | 'offline' | 'sync' | 'custom'

export interface ModalAction {
  label: string
  onClick?: () => void
  href?: string
  target?: string
  icon?: string
  isLoading?: boolean
}

export interface ErrorModalProps {
  isOpen: boolean
  onClose: () => void
  variant?: ErrorModalVariant
  title?: string
  description?: string
  errorCode?: string
  attemptInfo?: {
    current: number
    max: number
  }
  diagnostics?: string
  offlineFeatures?: {
    printReceiptReady?: boolean
    cashActive?: boolean
  }
  primaryAction?: ModalAction
  secondaryAction?: ModalAction
  children?: React.ReactNode
}

export interface SuccessModalProps {
  isOpen: boolean
  onClose: () => void
  title?: string
  description?: string
  badge?: string
  metaItems?: Array<{
    label: string
    value: string
    isHighlight?: boolean
  }>
  primaryAction?: ModalAction
  secondaryAction?: ModalAction
  children?: React.ReactNode
}

export interface SystemBannerProps {
  variant?: 'maintenance' | 'warning' | 'info' | 'error' | 'success'
  title: string
  description: string
  badge?: string
  icon?: string
  action?: {
    label: string
    onClick?: () => void
    href?: string
  }
  onClose?: () => void
  className?: string
}

export interface OfflineBannerProps {
  cachedTransactionsCount?: number
  onSync?: () => void
  isSyncing?: boolean
  className?: string
}

export interface InlineMessageProps {
  message?: string
  icon?: string
  className?: string
}
