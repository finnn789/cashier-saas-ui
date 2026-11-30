import React, { forwardRef, useId } from 'react'
import { useLocale } from '@/context/LocaleContext'

export interface EmailInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label?: string
  error?: string
  helperText?: string
}

export const EmailInput = forwardRef<HTMLInputElement, EmailInputProps>(
  (
    {
      label,
      error,
      helperText,
      id,
      className = '',
      placeholder,
      ...rest
    },
    ref,
  ) => {
    const { t } = useLocale()
    const generatedId = useId()
    const inputId = id || generatedId

    return (
      <div className="flex flex-col gap-1.5 w-full">
        {label && (
          <label className="text-xs font-semibold text-on-surface" htmlFor={inputId}>
            {label}
          </label>
        )}
        <div className="relative flex items-center">
          <span className="material-symbols-outlined absolute left-3.5 text-outline text-[20px] pointer-events-none">
            mail
          </span>
          <input
            {...rest}
            ref={ref}
            id={inputId}
            type="email"
            autoComplete="email"
            placeholder={placeholder ?? t.common.emailPlaceholder}
            className={`w-full pl-10 pr-4 py-2.5 bg-surface-container-low text-on-surface border text-sm rounded-xl outline-none transition duration-150 placeholder:text-outline ${
              error
                ? 'border-error focus:border-error focus:bg-surface-card'
                : 'border-outline-variant hover:border-outline focus:border-primary focus:bg-surface-card'
            } ${className}`}
          />
        </div>
        {helperText && !error && (
          <p className="text-[11px] text-on-surface-variant">{helperText}</p>
        )}
        {error && <p className="text-xs text-error">{error}</p>}
      </div>
    )
  },
)

EmailInput.displayName = 'EmailInput'
