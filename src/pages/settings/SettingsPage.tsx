import React from 'react'
import { useLocale } from '@/context/LocaleContext'
import { Button } from '@/components/common/Button'
import { LoadingSpinner } from '@/components/feedback/LoadingSpinner'
import { getErrorMessage } from '@/api/client'
import { useBusinessSettingsQuery } from '@/api/settings.api'
import { SettingsForm } from './components/SettingsForm'

export const SettingsPage: React.FC = () => {
  const { t } = useLocale()
  const p = t.settingsPage
  const { data, isLoading, isError, error, refetch } = useBusinessSettingsQuery()

  return (
    <div className="space-y-6 max-w-[1000px] mx-auto pb-12">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-on-surface">{p.title}</h1>
        <p className="text-sm text-on-surface-variant mt-1">{p.subtitle}</p>
      </div>

      {isLoading && <LoadingSpinner variant="minimal" />}

      {isError && (
        <div role="alert" className="rounded-2xl border border-error/20 bg-error-container/20 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-sm text-on-surface">
            {p.loadError} {getErrorMessage(error)}
          </p>
          <Button variant="outline" size="sm" onClick={() => void refetch()} className="self-start sm:self-auto">
            {p.retry}
          </Button>
        </div>
      )}

      {data && <SettingsForm settings={data} />}
    </div>
  )
}

export default SettingsPage
