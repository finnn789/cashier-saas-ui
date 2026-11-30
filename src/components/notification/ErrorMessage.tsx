import React from 'react'
import type { InlineMessageProps } from './types'

/**
 * Inline Error Message Component
 * Styled following KedaiMbo Stitch Design System (Module 03 - Form Errors)
 */
export const ErrorMessage: React.FC<InlineMessageProps> = ({
  message,
  icon = 'info',
  className = '',
}) => {
  if (!message) return null

  return (
    <div
      role="alert"
      className={`flex items-center gap-1.5 text-error text-xs font-medium mt-1.5 transition-opacity duration-150 ${className}`}
    >
      <span className="material-symbols-outlined text-[15px] shrink-0">{icon}</span>
      <span>{message}</span>
    </div>
  )
}
