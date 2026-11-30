import React from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { CheckCircle2 } from 'lucide-react'
import { Button } from '@/components/common/Button'
import { LoadingSpinner } from '@/components/feedback/LoadingSpinner'
import { useAuth } from '@/context/AuthContext'
import { useLocale } from '@/context/LocaleContext'
import { SecondaryActionsFooter } from '../onboarding/OnboardingPage'
import { AuthShell } from './AuthShell'

interface RegisterSuccessState {
  fullName: string
  email: string
  phoneNumber: string
}

export const RegisterSuccessPage: React.FC = () => {
  const { t } = useLocale()
  const navigate = useNavigate()
  const { isAuthenticated, isLoading } = useAuth()
  const state = useLocation().state as RegisterSuccessState | null

  if (!state) return <Navigate to="/register" replace />
  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface p-4">
        <LoadingSpinner variant="minimal" message={t.auth.checkingSession} />
      </div>
    )
  }
  if (!isAuthenticated) return <Navigate to="/login" replace />

  return (
    <AuthShell title={t.auth.accountCreatedTitle} footer={<SecondaryActionsFooter />}>
      <div className="space-y-5 text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-primary-fixed text-on-primary-fixed">
          <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
        </span>
        <dl className="space-y-3 rounded-xl bg-surface-container-low px-4 py-3 text-left">
          <div>
            <dt className="text-xs text-on-surface-variant">{t.auth.fullNameShortLabel}</dt>
            <dd className="break-words text-sm font-semibold text-on-surface">{state.fullName}</dd>
          </div>
          <div>
            <dt className="text-xs text-on-surface-variant">{t.auth.emailLabel}</dt>
            <dd className="break-all text-sm font-semibold text-on-surface">{state.email}</dd>
          </div>
        </dl>
        <div className="space-y-3">
          <Button
            type="button"
            size="lg"
            className="h-11 w-full"
            onClick={() => navigate('/onboarding', { state: { phoneNumber: state.phoneNumber } })}
          >
            {t.auth.continueBusinessSetup}
          </Button>
        </div>
      </div>
    </AuthShell>
  )
}
