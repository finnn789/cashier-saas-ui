import React from 'react'
import { useLocale } from '@/context/LocaleContext'
import { cn } from '@/utils/cn'

/** Tombol ganti bahasa ID <-> EN; dipakai di landing, auth, 404, dan Header dashboard. */
export const LanguageSwitcher: React.FC<{ className?: string }> = ({ className }) => {
  const { locale, setLocale, t } = useLocale()
  return (
    <button
      type="button"
      onClick={() => setLocale(locale === 'id-ID' ? 'en-US' : 'id-ID')}
      title={t.header.switchLanguage}
      aria-label={t.header.switchLanguage}
      className={cn(
        'flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-outline-variant/30 px-2 py-1 text-xs font-semibold text-on-surface-variant transition-colors hover:bg-surface-container hover:text-on-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
        className,
      )}
    >
      <span aria-hidden className="material-symbols-outlined text-[16px] text-primary">translate</span>
      {locale === 'id-ID' ? 'ID' : 'EN'}
    </button>
  )
}
