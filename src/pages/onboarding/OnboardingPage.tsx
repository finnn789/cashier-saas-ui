import React from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, ArrowLeftRight, Building2, Info, LogOut, MapPin, Phone, Store, UserRound, Utensils, Mail } from 'lucide-react'
import { Button } from '@/components/common/Button'
import { Input } from '@/components/common/Input'
import { Select } from '@/components/common/Select'
import { LoadingSpinner } from '@/components/feedback/LoadingSpinner'
import { useAuth } from '@/context/AuthContext'
import { useLocale } from '@/context/LocaleContext'
import { nextRouteFor } from '@/api/auth.api'
import { getErrorMessage } from '@/api/client'
import {
  ONBOARDING_STATUS_KEY,
  chooseOnboardingIntent,
  claimCashierInvitation,
  completeBusinessProfile,
  startFreeTier,
  useOnboardingStatusQuery,
  type OnboardingIntent,
  type OnboardingStatusResponse,
} from '@/api/onboarding.api'
import {
  createBusinessProfileSchema,
  applyServerFieldErrors,
  TIME_ZONES,
  type BusinessProfileFormValues,
} from '@/schema/auth.schema'
import { cn } from '@/utils/cn'
import { AuthShell, AuthAlert, RadioCard } from '../auth/AuthShell'

type OnboardingStep = 'intent' | 'profile' | 'cashier' | 'select'

function stepFor(status: OnboardingStatusResponse): OnboardingStep {
  switch (status.nextStep) {
    case 'CHOOSE_INTENT':
      return 'intent'
    case 'START_FREETIER':
    case 'COMPLETE_BUSINESS_PROFILE':
      return status.intent === 'CASHIER_ONLY' ? 'cashier' : 'profile'
    case 'CLAIM_INVITATION':
      return 'cashier'
    case 'SELECT_MERCHANT_OUTLET':
      return 'select'
    default:
      return status.accountStatus === 'ACTIVE' ? 'select' : 'intent'
  }
}

const INTENT_OPTIONS: ReadonlyArray<{
  value: OnboardingIntent
  titleKey: 'ownerTitle' | 'cashierTitle'
  descKey: 'ownerDesc' | 'cashierDesc'
  icon: React.ReactNode
}> = [
  {
    value: 'OWNER',
    titleKey: 'ownerTitle',
    descKey: 'ownerDesc',
    icon: <Store className="h-5 w-5" aria-hidden="true" />,
  },
  {
    value: 'CASHIER_ONLY',
    titleKey: 'cashierTitle',
    descKey: 'cashierDesc',
    icon: <UserRound className="h-5 w-5" aria-hidden="true" />,
  },
]

const fieldClass =
  'block w-full rounded-xl border bg-surface-container-low px-3.5 py-2.5 text-sm text-on-surface placeholder:text-outline transition duration-150 outline-none focus:bg-surface-card'

const footerLinkClass =
  'rounded font-semibold text-primary transition-colors hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-60 disabled:no-underline'

// Aksi sekunder di footer AuthShell sebagai tombol outline: "Ganti peran" (opsional) kiri, "Keluar" kanan.
export const SecondaryActionsFooter: React.FC<{ onChangeRole?: () => void }> = ({ onChangeRole }) => {
  const { t } = useLocale()
  const navigate = useNavigate()
  const { logout } = useAuth()
  const [loggingOut, setLoggingOut] = React.useState(false)

  return (
    <div className={cn('grid grid-cols-1 gap-3', onChangeRole && 'sm:grid-cols-2')}>
      {onChangeRole && (
        <Button
          type="button"
          variant="outline"
          leftIcon={<ArrowLeftRight className="h-4 w-4" aria-hidden="true" />}
          onClick={onChangeRole}
        >
          {t.onboarding.changeRole}
        </Button>
      )}
      <Button
        type="button"
        variant="outline"
        isLoading={loggingOut}
        leftIcon={<LogOut className="h-4 w-4" aria-hidden="true" />}
        onClick={async () => {
          setLoggingOut(true)
          try {
            await logout()
            navigate('/login', { replace: true })
          } finally {
            setLoggingOut(false)
          }
        }}
      >
        {t.onboarding.logoutLater}
      </Button>
    </div>
  )
}

interface IntentStepProps {
  onDone: (status: OnboardingStatusResponse) => void
  initialIntent?: OnboardingIntent | null
  onCancel?: () => void
}

const IntentStep: React.FC<IntentStepProps> = ({ onDone, initialIntent = null, onCancel }) => {
  const { t } = useLocale()
  const [intent, setIntent] = React.useState<OnboardingIntent | null>(initialIntent)
  const mutation = useMutation({
    mutationFn: chooseOnboardingIntent,
    onSuccess: onDone,
  })

  return (
    <AuthShell
      step={2}
      title={t.onboarding.intent.title}
      subtitle={t.onboarding.intent.subtitle}
      footer={<SecondaryActionsFooter />}
    >
      {onCancel && (
        <button
          type="button"
          className={cn(footerLinkClass, 'mb-4 inline-flex items-center gap-1 text-sm')}
          onClick={onCancel}
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {t.onboarding.intent.back}
        </button>
      )}
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault()
          if (intent) mutation.mutate(intent)
        }}
      >
        <AuthAlert message={mutation.isError ? getErrorMessage(mutation.error) : null} />
        <div role="radiogroup" aria-label={t.onboarding.intent.groupLabel} className="space-y-3">
          {INTENT_OPTIONS.map((option) => (
            <RadioCard
              key={option.value}
              name="intent"
              value={option.value}
              checked={intent === option.value}
              onChange={() => setIntent(option.value)}
              icon={option.icon}
              title={t.onboarding.intent[option.titleKey]}
              description={t.onboarding.intent[option.descKey]}
            />
          ))}
        </div>
        <Button type="submit" size="lg" className="h-11 w-full" disabled={!intent} isLoading={mutation.isPending}>
          {t.onboarding.intent.continue}
        </Button>
      </form>
    </AuthShell>
  )
}

interface ProfileStepProps {
  status: OnboardingStatusResponse
  onChangeRole: () => void
}

const ProfileStep: React.FC<ProfileStepProps> = ({ status, onChangeRole }) => {
  const { t, locale } = useLocale()
  const p = t.onboarding.profile
  const timeZoneLabels: Record<(typeof TIME_ZONES)[number], string> = {
    'Asia/Jakarta': p.timeZoneWib,
    'Asia/Makassar': p.timeZoneWita,
    'Asia/Jayapura': p.timeZoneWit,
  }
  const timeZoneOptions = TIME_ZONES.map((value) => ({ value, label: timeZoneLabels[value] }))
  const navigate = useNavigate()
  const location = useLocation()
  const queryClient = useQueryClient()
  const { login } = useAuth()
  const [formError, setFormError] = React.useState<string | null>(null)
  // Satu kunci idempotensi per percobaan; dipakai ulang saat retry sampai tenant berhasil dibuat.
  const idempotencyKey = React.useRef<string | null>(null)
  const {
    register,
    handleSubmit,
    setError,
    trigger,
    formState: { errors },
  } = useForm<BusinessProfileFormValues>({
    resolver: zodResolver(createBusinessProfileSchema(t.validation)),
    defaultValues: {
      businessName: '',
      outletName: '',
      address: '',
      // Diisi dari halaman sukses registrasi; kosong bila datang dari jalur lain.
      phoneNumber: (location.state as { phoneNumber?: string } | null)?.phoneNumber ?? '',
      timeZone: 'Asia/Jakarta',
    },
  })

  // Pesan validasi lama disimpan RHF; validasi ulang agar ikut bahasa baru (hanya bila sudah ada error).
  React.useEffect(() => {
    if (Object.keys(errors).length > 0) void trigger()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locale])

  const mutation = useMutation({
    mutationFn: async (values: BusinessProfileFormValues) => {
      let tenantId = status.pendingTenantId
      if (!tenantId) {
        idempotencyKey.current ??= crypto.randomUUID()
        tenantId = (await startFreeTier('FNB', idempotencyKey.current)).tenantId
        // Simpan agar retry langsung ke langkah profil tanpa membuat tenant lagi
        queryClient.setQueryData<OnboardingStatusResponse>(ONBOARDING_STATUS_KEY, {
          ...status,
          pendingTenantId: tenantId,
        })
      }
      return completeBusinessProfile(tenantId, { ...values, phoneNumber: values.phoneNumber || undefined })
    },
    onSuccess: (session) => {
      login(session)
      navigate(nextRouteFor(session), { replace: true })
    },
    onError: (error) => {
      const applied = applyServerFieldErrors(error, setError, [
        'businessName',
        'outletName',
        'address',
        'phoneNumber',
        'timeZone',
      ])
      setFormError(applied ? null : getErrorMessage(error))
    },
  })

  return (
    <AuthShell
      step={3}
      title={p.title}
      subtitle={p.subtitle}
      // Server menolak ganti peran setelah bisnis sementara dibuat.
      footer={<SecondaryActionsFooter onChangeRole={status.pendingTenantId ? undefined : onChangeRole} />}
    >
      <form
        noValidate
        className="space-y-4"
        onSubmit={handleSubmit((values) => {
          setFormError(null)
          mutation.mutate(values)
        })}
      >
        <AuthAlert message={formError} />

        <p className="inline-flex items-center gap-2 rounded-full bg-surface-container-high px-3 py-1.5 text-xs font-semibold text-on-surface">
          <Utensils className="h-4 w-4 text-primary" aria-hidden="true" />
          {p.businessType}
        </p>

        <Input
          id="profile-business-name"
          label={p.businessName}
          placeholder={p.businessNamePlaceholder}
          className="h-11"
          required
          leftIcon={<Building2 className="h-5 w-5" aria-hidden="true" />}
          error={errors.businessName?.message}
          aria-invalid={!!errors.businessName}
          {...register('businessName')}
        />

        <Input
          id="profile-outlet-name"
          label={p.outletName}
          placeholder={p.outletNamePlaceholder}
          className="h-11"
          required
          leftIcon={<Store className="h-5 w-5" aria-hidden="true" />}
          error={errors.outletName?.message}
          aria-invalid={!!errors.outletName}
          {...register('outletName')}
        />

        <div className="space-y-1.5">
          <label htmlFor="profile-address" className="block text-xs font-semibold text-on-surface">
            {p.address}<span className="ml-0.5 text-error">*</span>
          </label>
          <div className="relative">
            <MapPin className="pointer-events-none absolute left-3.5 top-3 h-5 w-5 text-outline" aria-hidden="true" />
            <textarea
              id="profile-address"
              rows={3}
              placeholder={p.addressPlaceholder}
              aria-invalid={!!errors.address}
              aria-describedby={errors.address ? 'profile-address-error' : undefined}
              className={cn(
                fieldClass,
                'resize-none pl-10',
                errors.address
                  ? 'border-error focus:border-error'
                  : 'border-outline-variant hover:border-outline focus:border-primary',
              )}
              {...register('address')}
            />
          </div>
          {errors.address && (
            <p id="profile-address-error" className="text-xs text-error">
              {errors.address.message}
            </p>
          )}
        </div>

        <Input
          id="profile-phone"
          type="tel"
          inputMode="tel"
          label={p.phone}
          placeholder={p.phonePlaceholder}
          className="h-11"
          leftIcon={<Phone className="h-5 w-5" aria-hidden="true" />}
          error={errors.phoneNumber?.message}
          aria-invalid={!!errors.phoneNumber}
          {...register('phoneNumber')}
        />

        <Select
          id="profile-time-zone"
          label={p.timeZone}
          options={timeZoneOptions}
          error={errors.timeZone?.message}
          aria-invalid={!!errors.timeZone}
          {...register('timeZone')}
        />

        <div className="flex items-start gap-2 rounded-xl bg-primary-fixed/50 px-3.5 py-3 text-sm text-on-primary-fixed">
          <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{p.freeNotice}</span>
        </div>

        <Button type="submit" size="lg" className="h-11 w-full" isLoading={mutation.isPending}>
          {p.submit}
        </Button>
      </form>
    </AuthShell>
  )
}

const CashierWaitingStep: React.FC<{ onChangeRole: () => void }> = ({ onChangeRole }) => {
  const { t } = useLocale()
  const queryClient = useQueryClient()
  const [code, setCode] = React.useState('')
  const claim = useMutation({
    mutationFn: claimCashierInvitation,
    // Status berpindah ke pemilihan outlet setelah undangan diklaim.
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ONBOARDING_STATUS_KEY }),
  })

  return (
    <AuthShell
      step={2}
      title={t.onboarding.cashier.title}
      subtitle={t.onboarding.cashier.subtitle}
      footer={<SecondaryActionsFooter onChangeRole={onChangeRole} />}
    >
      <div className="space-y-5 text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-primary-fixed text-on-primary-fixed">
          <Mail className="h-7 w-7" aria-hidden="true" />
        </span>
        <p className="text-sm font-semibold text-on-surface">{t.onboarding.cashier.headline}</p>
        <p className="text-sm text-on-surface-variant">{t.onboarding.cashier.body}</p>
        <form
          className="space-y-3 text-left"
          onSubmit={(event) => {
            event.preventDefault()
            if (code.trim()) claim.mutate(code.trim())
          }}
        >
          <AuthAlert message={claim.isError ? getErrorMessage(claim.error) : null} />
          <Input
            id="claim-code"
            label={t.onboarding.cashier.codeLabel}
            placeholder={t.onboarding.cashier.codePlaceholder}
            className="h-11"
            autoComplete="off"
            value={code}
            onChange={(event) => setCode(event.target.value)}
          />
          <Button type="submit" size="lg" className="h-11 w-full" disabled={!code.trim()} isLoading={claim.isPending}>
            {t.onboarding.cashier.claim}
          </Button>
        </form>
      </div>
    </AuthShell>
  )
}

export const OnboardingPage: React.FC = () => {
  const { t } = useLocale()
  const queryClient = useQueryClient()
  const { isAuthenticated, isLoading: isAuthLoading } = useAuth()
  const statusQuery = useOnboardingStatusQuery(isAuthenticated)
  const [changingIntent, setChangingIntent] = React.useState(false)

  if (isAuthLoading || (isAuthenticated && statusQuery.isLoading)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface p-4">
        <LoadingSpinner variant="minimal" message={t.onboarding.loading} />
      </div>
    )
  }
  if (!isAuthenticated) return <Navigate to="/login" replace />

  if (statusQuery.isError || !statusQuery.data) {
    return (
      <AuthShell title={t.onboarding.error.title} subtitle={t.onboarding.error.subtitle}>
        <div className="space-y-4">
          <AuthAlert message={getErrorMessage(statusQuery.error)} />
          <Button type="button" variant="outline" size="lg" className="h-11 w-full" onClick={() => void statusQuery.refetch()}>
            {t.onboarding.error.retry}
          </Button>
        </div>
      </AuthShell>
    )
  }

  const status = statusQuery.data
  const step = stepFor(status)

  if (step === 'select') return <Navigate to="/select-outlet" replace />
  if (changingIntent && (step === 'cashier' || step === 'profile')) {
    return (
      <IntentStep
        initialIntent={status.intent}
        onCancel={() => setChangingIntent(false)}
        onDone={(next) => {
          queryClient.setQueryData(ONBOARDING_STATUS_KEY, next)
          setChangingIntent(false)
        }}
      />
    )
  }
  if (step === 'cashier') return <CashierWaitingStep onChangeRole={() => setChangingIntent(true)} />
  if (step === 'profile') return <ProfileStep status={status} onChangeRole={() => setChangingIntent(true)} />
  return <IntentStep onDone={(next) => queryClient.setQueryData(ONBOARDING_STATUS_KEY, next)} />
}
