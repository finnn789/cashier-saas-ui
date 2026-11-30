import React, { createContext, useContext, useEffect, useState, useMemo } from 'react'
import { getDictionary, type LocaleKey, type TranslationDictionary } from '@/language'
import { formatCurrency as formatCurrencyUtil } from '@/utils/formatCurrency'
import { formatDate as formatDateUtil } from '@/utils/formatDate'

export type Currency = 'IDR' | 'USD'

interface LocaleContextType {
  locale: LocaleKey
  currency: Currency
  t: TranslationDictionary
  setLocale: (locale: LocaleKey) => void
  setCurrency: (currency: Currency) => void
  formatCurrency: (amount: number) => string
  formatDate: (date: string | Date | number, includeTime?: boolean) => string
}

const LOCALE_STORAGE_KEY = 'cashier_saas_locale'
const CURRENCY_STORAGE_KEY = 'cashier_saas_currency'

const LocaleContext = createContext<LocaleContextType | undefined>(undefined)

export const LocaleProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [locale, setLocaleState] = useState<LocaleKey>(() => {
    return (localStorage.getItem(LOCALE_STORAGE_KEY) as LocaleKey) || 'id-ID'
  })

  const [currency, setCurrencyState] = useState<Currency>(() => {
    return (localStorage.getItem(CURRENCY_STORAGE_KEY) as Currency) || 'IDR'
  })

  const t = useMemo(() => getDictionary(locale), [locale])

  useEffect(() => {
    document.documentElement.lang = locale.slice(0, 2)
  }, [locale])

  const setLocale = (newLocale: LocaleKey) => {
    setLocaleState(newLocale)
    localStorage.setItem(LOCALE_STORAGE_KEY, newLocale)
  }

  const setCurrency = (newCurrency: Currency) => {
    setCurrencyState(newCurrency)
    localStorage.setItem(CURRENCY_STORAGE_KEY, newCurrency)
  }

  const formatCurrency = (amount: number): string => {
    return formatCurrencyUtil(amount, currency, locale)
  }

  const formatDate = (date: string | Date | number, includeTime: boolean = true): string => {
    return formatDateUtil(date, locale, includeTime)
  }

  return (
    <LocaleContext.Provider
      value={{
        locale,
        currency,
        t,
        setLocale,
        setCurrency,
        formatCurrency,
        formatDate,
      }}
    >
      {children}
    </LocaleContext.Provider>
  )
}

export function useLocale(): LocaleContextType {
  const context = useContext(LocaleContext)
  if (!context) {
    throw new Error('useLocale must be used within a LocaleProvider')
  }
  return context
}
