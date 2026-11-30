import React from 'react'
import { BrowserRouter } from 'react-router-dom'
import { QueryClientProvider } from '@tanstack/react-query'
import { ReactQueryDevtools } from '@tanstack/react-query-devtools'
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client'
import { queryClient } from '@/api/queryClient'
import { publicCacheOptions } from '@/api/queryPersistence'
import { env } from '@/config/env'
import { ThemeProvider } from './ThemeContext'
import { LocaleProvider } from './LocaleContext'
import { AuthProvider } from './AuthContext'

import { ToastProvider } from '@/components/notification'

export * from './ThemeContext'
export * from './LocaleContext'
export * from './AuthContext'

/**
 * AppProviders:
 * - QueryClientProvider: Server state (TanStack Query)
 * - BrowserRouter: URL router & search params
 * - ThemeProvider: UI Dark/Light/System theme context
 * - LocaleProvider: Language & currency localization context
 * - AuthProvider: User login session & JWT context
 * - ToastProvider: Global notification toast system
 */
export const AppProviders: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const content = (
    <>
      <BrowserRouter>
        <ThemeProvider>
          <LocaleProvider>
            <AuthProvider>
              <ToastProvider>
                {children}
              </ToastProvider>
            </AuthProvider>
          </LocaleProvider>
        </ThemeProvider>
      </BrowserRouter>
      {import.meta.env.DEV && <ReactQueryDevtools initialIsOpen={false} />}
    </>
  )

  if (env.persistPublicCache) {
    return <PersistQueryClientProvider client={queryClient} persistOptions={publicCacheOptions}>{content}</PersistQueryClientProvider>
  }

  return <QueryClientProvider client={queryClient}>{content}</QueryClientProvider>
}
