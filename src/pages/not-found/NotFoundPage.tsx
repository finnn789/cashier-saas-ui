import React from 'react'
import { Link } from 'react-router-dom'
import { BrandLogo } from '@/components/common/BrandLogo'
import { LanguageSwitcher } from '@/components/common/LanguageSwitcher'
import { useLocale } from '@/context/LocaleContext'

export const NotFoundPage: React.FC = () => {
  const { t } = useLocale()

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center gap-6 bg-surface px-4 text-center text-on-surface">
      <LanguageSwitcher className="absolute right-4 top-4" />
      <BrandLogo to="/" size="lg" />
      <div>
        <p className="text-5xl font-bold text-primary">404</p>
        <h1 className="mt-2 text-xl font-bold">{t.notFound.title}</h1>
        <p className="mt-1.5 text-sm text-on-surface-variant">{t.notFound.description}</p>
      </div>
      <Link
        to="/"
        className="inline-flex h-11 items-center justify-center rounded-xl bg-primary px-5 text-sm font-medium text-on-primary shadow-xs transition-colors hover:bg-primary-hover focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-1"
      >
        {t.notFound.backHome}
      </Link>
    </div>
  )
}
