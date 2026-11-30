import React from 'react'
import { useNavigate } from 'react-router-dom'
import { Lock } from 'lucide-react'
import { getErrorMessage } from '@/api/client'
import { isApiErrorResponse } from '@/api/response'
import { Button } from '@/components/common/Button'
import { useLocale } from '@/context/LocaleContext'

interface ReportErrorProps {
  error: unknown
}

/** 402 (plan) becomes an upgrade card with the server message; any other error is an inline alert. */
export const ReportError: React.FC<ReportErrorProps> = ({ error }) => {
  const { t } = useLocale()
  const navigate = useNavigate()
  const p = t.reportsPage

  if (isApiErrorResponse(error) && error.status === 402) {
    return (
      <div className="rounded-2xl border border-primary/20 bg-primary/5 p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <Lock className="w-5 h-5 text-primary shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <h3 className="text-sm font-bold text-on-surface">{p.upgrade.title}</h3>
            <p className="text-xs text-on-surface-variant mt-0.5">{getErrorMessage(error)}</p>
          </div>
        </div>
        <Button variant="secondary" size="sm" onClick={() => navigate('/subscription')} className="shrink-0 self-start md:self-auto">
          {p.upgrade.action}
        </Button>
      </div>
    )
  }

  return (
    <div role="alert" className="rounded-xl bg-error-container px-3.5 py-3 text-sm font-medium text-on-error-container">
      {getErrorMessage(error)}
    </div>
  )
}
