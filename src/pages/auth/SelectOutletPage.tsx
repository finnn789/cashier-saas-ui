import React from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { MapPin, ShieldCheck } from 'lucide-react'
import { Button } from '@/components/common/Button'
import { Badge } from '@/components/common/Badge'
import { LoadingSpinner } from '@/components/feedback/LoadingSpinner'
import { useAuth } from '@/context/AuthContext'
import {
  useOutletsQuery,
  useSelectMerchantMutation,
  usePlatformLoginMutation,
  landingPathFor,
  PLATFORM_LANDING_PATH,
} from '@/api/auth.api'
import { getErrorMessage } from '@/api/client'
import type { MerchantOutletChoice } from '@/types/auth'
import { useLocale } from '@/context/LocaleContext'
import { env } from '@/config/env'
import { AuthShell, AuthAlert, RadioCard } from './AuthShell'

const outletKey = (o: MerchantOutletChoice) => `${o.tenantId}:${o.outletId}`

export const SelectOutletPage: React.FC = () => {
  const { t } = useLocale()
  const navigate = useNavigate()
  const { isAuthenticated, isLoading: isAuthLoading, token, user, logout, platformAdmin } = useAuth()
  const platformLogin = usePlatformLoginMutation()
  // Token MERCHANT (outlet sudah dipilih) tidak boleh memanggil /auth/outlets (selalu 403), juga tidak setelah select-merchant.
  const hasOutletSession = env.apiMode !== 'mock' && !!user?.outletId
  const outletsQuery = useOutletsQuery(isAuthenticated && !hasOutletSession, token ?? undefined)
  const selectMutation = useSelectMerchantMutation()
  const [selectedKey, setSelectedKey] = React.useState<string | null>(null)

  if (isAuthLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface p-4">
        <LoadingSpinner variant="minimal" message={t.auth.checkingSession} />
      </div>
    )
  }
  if (!isAuthenticated) return <Navigate to="/login" replace />

  const outlets = outletsQuery.data ?? []
  // Otomatis terpilih bila hanya ada satu outlet
  const activeKey = selectedKey ?? (outlets.length === 1 ? outletKey(outlets[0]) : null)
  const selected = outlets.find((o) => outletKey(o) === activeKey)

  const handleLogout = () => {
    logout()
    navigate('/login', { replace: true })
  }

  const enterPlatform = () =>
    platformLogin.mutate(undefined, { onSuccess: () => navigate(PLATFORM_LANDING_PATH, { replace: true }) })

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    if (!selected) return
    selectMutation.mutate(
      {
        tenantId: selected.tenantId,
        outletId: selected.outletId,
      },
      { onSuccess: () => navigate(landingPathFor(selected.role), { replace: true }) },
    )
  }

  const renderBody = () => {
    if (hasOutletSession) {
      // Setelah select sukses navigasi segera berjalan; hindari kedip pesan.
      if (selectMutation.isSuccess) return <LoadingSpinner variant="minimal" message={t.auth.loadingOutlets} />
      return <p className="text-center text-sm text-on-surface-variant">{t.auth.outletAlreadySelected}</p>
    }
    if (outletsQuery.isLoading) {
      return <LoadingSpinner variant="minimal" message={t.auth.loadingOutlets} />
    }
    if (outletsQuery.isError) {
      return (
        <div className="space-y-4">
          <AuthAlert message={getErrorMessage(outletsQuery.error) || t.auth.outletLoadFailed} />
          <Button type="button" variant="outline" size="lg" className="h-11 w-full" onClick={() => void outletsQuery.refetch()}>
            {t.auth.retry}
          </Button>
        </div>
      )
    }
    if (outlets.length === 0) {
      return (
        <div className="space-y-4 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-surface-container-high text-on-surface-variant">
            <MapPin className="h-6 w-6" aria-hidden="true" />
          </span>
          <p className="text-sm text-on-surface-variant">
            {t.auth.noOutletAccess}
          </p>
          <Button type="button" variant="outline" size="lg" className="h-11 w-full" onClick={() => navigate('/onboarding')}>
            {t.auth.completeBusinessProfile}
          </Button>
        </div>
      )
    }
    return (
      <form onSubmit={handleSubmit} className="space-y-4">
        <AuthAlert message={selectMutation.isError ? getErrorMessage(selectMutation.error) : null} />
        <div role="radiogroup" aria-label={t.auth.selectOutletAria} className="space-y-3">
          {outlets.map((outlet) => {
            const key = outletKey(outlet)
            return (
              <RadioCard
                key={key}
                name="outlet"
                value={key}
                checked={key === activeKey}
                onChange={setSelectedKey}
                icon={<MapPin className="h-5 w-5" aria-hidden="true" />}
                title={outlet.businessName}
                description={outlet.outletName}
                trailing={
                  <Badge variant={outlet.role === 'OWNERMERCHANT' ? 'success' : 'info'} size="sm">
                    {outlet.role === 'OWNERMERCHANT' ? t.auth.roleOwner : t.auth.roleCashier}
                  </Badge>
                }
              />
            )
          })}
        </div>
        <Button
          type="submit"
          size="lg"
          className="h-11 w-full"
          disabled={!selected}
          isLoading={selectMutation.isPending}
        >
          {t.auth.enterOutlet}
        </Button>
      </form>
    )
  }

  return (
    <AuthShell
      title={t.auth.selectOutletPageTitle}
      subtitle={t.auth.selectOutletPageSubtitle}
      footer={
        <button type="button" onClick={handleLogout} className="cursor-pointer font-semibold text-primary hover:underline">
          {t.auth.switchAccount}
        </button>
      }
    >
      {platformAdmin && !hasOutletSession && (
        <div className="mb-4 space-y-2">
          <AuthAlert message={platformLogin.isError ? getErrorMessage(platformLogin.error) || t.platform.enterFailed : null} />
          <Button
            type="button"
            variant="outline"
            size="lg"
            className="h-11 w-full"
            leftIcon={<ShieldCheck className="h-4 w-4" aria-hidden="true" />}
            isLoading={platformLogin.isPending}
            onClick={enterPlatform}
          >
            {t.platform.enter}
          </Button>
        </div>
      )}
      {renderBody()}
    </AuthShell>
  )
}
