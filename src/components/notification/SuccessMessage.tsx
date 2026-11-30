import React from 'react'
import type { InlineMessageProps } from './types'

/**
 * Inline Success Message Component
 * Styled following KedaiMbo Stitch Design System (Module 03 - Valid State)
 */
export const SuccessMessage: React.FC<InlineMessageProps> = ({
  message,
  icon = 'check_circle',
  className = '',
}) => {
  if (!message) return null

  return (
    <div
      role="status"
      className={`flex items-center gap-1.5 text-primary text-xs font-medium mt-1.5 transition-opacity duration-150 ${className}`}
    >
      <span className="material-symbols-outlined text-[15px] shrink-0">{icon}</span>
      <span>{message}</span>
    </div>
  )
}
