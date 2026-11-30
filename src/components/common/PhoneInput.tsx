import React, { forwardRef, useId } from 'react'

export interface PhoneInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label?: string
  error?: string
  helperText?: string
  countryCode?: string
}

/**
 * Format string nomor telepon seluler Indonesia menjadi format bersegmen XXX-XXXX-XXXX
 * Contoh: 81234567890 -> 812-3456-7890
 */
export function formatPhoneNumber(value: string, countryCode: string = '+62'): string {
  let digits = value.replace(/\D/g, '')

  // Bersihkan awalan kode negara atau 0 jika diketik atau disalin dari clipboard
  const rawCode = countryCode.replace(/\D/g, '')
  if (rawCode && digits.startsWith(rawCode)) {
    digits = digits.slice(rawCode.length)
  }
  if (digits.startsWith('0')) {
    digits = digits.slice(1)
  }

  // Maksimal 12 digit (panjang standar nomor seluler Indonesia tanpa awalan 0)
  digits = digits.slice(0, 12)

  // Pola format placeholder: 812-3456-7890
  if (digits.length <= 3) return digits
  if (digits.length <= 7) return `${digits.slice(0, 3)}-${digits.slice(3)}`
  return `${digits.slice(0, 3)}-${digits.slice(3, 7)}-${digits.slice(7)}`
}

export const PhoneInput = forwardRef<HTMLInputElement, PhoneInputProps>(
  (
    {
      label,
      error,
      helperText,
      countryCode = '+62',
      id,
      className = '',
      placeholder = '812-3456-7890',
      onChange,
      ...rest
    },
    ref,
  ) => {
    const generatedId = useId()
    const inputId = id || generatedId

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const formatted = formatPhoneNumber(e.target.value, countryCode)
      e.target.value = formatted
      onChange?.(e)
    }

    return (
      <div className="flex flex-col gap-1.5 w-full">
        {label && (
          <label className="text-xs font-semibold text-on-surface" htmlFor={inputId}>
            {label}
          </label>
        )}
        <div className="relative flex items-center">
          <div className="absolute left-3.5 flex items-center gap-1 text-xs font-semibold text-on-surface-variant pointer-events-none">
            <span className="material-symbols-outlined text-[18px] text-outline">chat</span>
            <span>{countryCode}</span>
          </div>
          <input
            {...rest}
            ref={ref}
            id={inputId}
            type="tel"
            inputMode="numeric"
            maxLength={14}
            placeholder={placeholder}
            onChange={handleChange}
            className={`w-full pl-17 pr-4 py-2.5 bg-surface-container-low text-on-surface border text-sm rounded-xl outline-none transition duration-150 placeholder:text-outline ${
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

PhoneInput.displayName = 'PhoneInput'
