import React from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { motion, useReducedMotion } from 'motion/react'
import { ArrowRight, Phone, ShieldCheck, User } from 'lucide-react'
import { Button } from '@/components/common/Button'
import { EmailInput } from '@/components/common/EmailInput'
import { Input } from '@/components/common/Input'
import { useRegisterMutation } from '@/api/auth.api'
import { getErrorMessage, isNetworkError } from '@/api/client'
import {
  createRegisterSchema,
  applyServerFieldErrors,
  type RegisterFormValues,
} from '@/schema/auth.schema'
import { cn } from '@/utils/cn'
import { useLocale } from '@/context/LocaleContext'
import { AuthShell, AuthAlert, PasswordField } from './AuthShell'

const STRENGTH_LEVELS = [
  { labelKey: 'strengthWeak', bar: 'bg-error' },
  { labelKey: 'strengthFair', bar: 'bg-tertiary' },
  { labelKey: 'strengthGood', bar: 'bg-primary-container' },
  { labelKey: 'strengthStrong', bar: 'bg-primary' },
] as const

/** Skor 0..4 dari panjang, huruf besar-kecil, angka, dan simbol. */
function passwordScore(password: string): number {
  if (!password) return 0
  const checks = [
    password.length >= 8,
    /[a-z]/.test(password) && /[A-Z]/.test(password),
    /\d/.test(password),
    /[^A-Za-z0-9]/.test(password) || password.length >= 12,
  ]
  return Math.max(1, checks.filter(Boolean).length)
}

const PasswordStrength: React.FC<{ password: string }> = ({ password }) => {
  const { t } = useLocale()
  const score = passwordScore(password)
  const shouldReduceMotion = useReducedMotion()

  if (score === 0) return null
  const level = STRENGTH_LEVELS[score - 1]

  return (
    <motion.div
      initial={shouldReduceMotion ? false : { opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      className="mt-2.5 space-y-1.5"
      aria-live="polite"
    >
      <div className="flex items-center gap-1.5" aria-hidden="true">
        {STRENGTH_LEVELS.map((item, index) => (
          <div
            key={item.labelKey}
            className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-container-high"
          >
            <motion.div
              initial={shouldReduceMotion ? false : { width: '0%' }}
              animate={{ width: index < score ? '100%' : '0%' }}
              transition={{ duration: 0.3, ease: 'easeOut' }}
              className={cn('h-full rounded-full', index < score ? level.bar : 'bg-transparent')}
            />
          </div>
        ))}
      </div>
      <div className="flex items-center justify-between text-xs font-semibold text-on-surface-variant">
        <span className="flex items-center gap-1">
          <ShieldCheck className="h-3.5 w-3.5 text-primary" />
          <span>{t.auth.strengthLabel.replace('{level}', t.auth[level.labelKey])}</span>
        </span>
        <span className="text-[10px] text-on-surface-variant/70">8+ karakter, huruf & angka</span>
      </div>
    </motion.div>
  )
}

export const RegisterPage: React.FC = () => {
  const { t, locale } = useLocale()
  const navigate = useNavigate()
  const registerMutation = useRegisterMutation()
  const shouldReduceMotion = useReducedMotion()
  const [formError, setFormError] = React.useState<string | null>(null)

  const {
    register,
    handleSubmit,
    setError,
    watch,
    trigger,
    formState: { errors },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(createRegisterSchema(t.validation)),
    defaultValues: { fullName: '', email: '', phoneNumber: '', password: '', confirmPassword: '', termsCheckbox: false },
  })

  // Pesan validasi lama disimpan RHF; validasi ulang agar ikut bahasa baru (hanya bila sudah ada error).
  React.useEffect(() => {
    if (Object.keys(errors).length > 0) void trigger()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locale])

  const onSubmit = (values: RegisterFormValues) => {
    setFormError(null)
    registerMutation.mutate(values, {
      onSuccess: () =>
        navigate('/register/success', {
          replace: true,
          state: {
            fullName: values.fullName.trim(),
            email: values.email,
            phoneNumber: values.phoneNumber.trim(),
          },
        }),
      onError: (error) => {
        const applied = applyServerFieldErrors(error, setError, [
          'fullName',
          'email',
          'phoneNumber',
          'password',
        ])
        setFormError(
          applied ? null : isNetworkError(error) ? t.auth.offlineError : getErrorMessage(error),
        )
      },
    })
  }

  // Header Nav Switcher (Tab Masuk / Daftar)
  const headerNav = (
    <div className="relative flex rounded-xl bg-surface-container p-1 text-xs font-semibold">
      <div className="relative flex-1">
        <button
          type="button"
          onClick={() => navigate('/login')}
          className="relative z-10 w-full rounded-lg py-2 text-center text-on-surface-variant transition-colors hover:text-on-surface"
        >
          {t.auth.signInTitle}
        </button>
      </div>

      <div className="relative flex-1">
        <button
          type="button"
          aria-current="page"
          className="relative z-10 w-full rounded-lg py-2 text-center font-bold text-on-surface transition-colors"
        >
          {t.auth.createAccountTitle}
        </button>
        <motion.div
          layoutId="auth-tab-pill"
          className="absolute inset-0 rounded-lg bg-surface-card shadow-xs"
          transition={{ type: 'spring', stiffness: 450, damping: 35 }}
        />
      </div>
    </div>
  )

  return (
    <AuthShell
      step={1}
      title={t.auth.createAccountTitle}
      subtitle={t.auth.createAccountSubtitle}
      headerNav={headerNav}
      footer={
        <div className="flex items-center justify-center gap-1.5">
          <span>{t.auth.alreadyHaveAccount}</span>
          <Link
            to="/login"
            className="group inline-flex items-center gap-1 font-semibold text-primary transition-colors hover:underline"
          >
            <span>{t.auth.signInSubmit}</span>
            <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
          </Link>
        </div>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <AuthAlert message={formError} />

        <div className="space-y-4">
          <Input
            id="register-full-name"
            label={t.auth.fullNameShortLabel}
            placeholder={t.auth.fullNameShortPlaceholder}
            autoComplete="name"
            className="h-11"
            leftIcon={<User className="h-5 w-5 text-on-surface-variant/70" aria-hidden="true" />}
            error={errors.fullName?.message}
            aria-invalid={!!errors.fullName}
            {...register('fullName')}
          />

          <EmailInput
            id="register-email"
            label={t.auth.emailLabel}
            className="h-11"
            error={errors.email?.message}
            aria-invalid={!!errors.email}
            {...register('email')}
          />

          <Input
            id="register-phone"
            type="tel"
            inputMode="tel"
            label={t.auth.waShortLabel}
            placeholder={t.auth.phonePlaceholder}
            autoComplete="tel"
            className="h-11"
            leftIcon={<Phone className="h-5 w-5 text-on-surface-variant/70" aria-hidden="true" />}
            error={errors.phoneNumber?.message}
            aria-invalid={!!errors.phoneNumber}
            {...register('phoneNumber')}
          />

          <div>
            <PasswordField
              id="register-password"
              label={t.auth.passwordLabel}
              placeholder={t.auth.createPasswordPlaceholder}
              autoComplete="new-password"
              helperText={t.auth.passwordLengthHelper}
              error={errors.password?.message}
              aria-invalid={!!errors.password}
              {...register('password')}
            />
            <PasswordStrength password={watch('password')} />
          </div>

          <PasswordField
            id="register-confirm-password"
            label={t.auth.confirmPasswordLabel}
            placeholder={t.auth.confirmPasswordPlaceholder}
            autoComplete="new-password"
            error={errors.confirmPassword?.message}
            aria-invalid={!!errors.confirmPassword}
            {...register('confirmPassword')}
          />
        </div>

        <div className="pt-1">
          <label className="flex cursor-pointer items-start gap-2.5 text-xs text-on-surface-variant leading-relaxed select-none">
            <input
              type="checkbox"
              className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer rounded border-outline-variant text-primary focus:ring-primary accent-primary"
              aria-invalid={!!errors.termsCheckbox}
              {...register('termsCheckbox')}
            />
            <span>
              {t.auth.termsAgreementPrefix}{' '}
              <span className="font-semibold text-primary underline underline-offset-2">
                {t.auth.termsLink}
              </span>{' '}
              {t.auth.termsAndWord}{' '}
              <span className="font-semibold text-primary underline underline-offset-2">
                {t.auth.privacyLink}
              </span>
              .
            </span>
          </label>
          {errors.termsCheckbox && (
            <motion.p
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-1.5 text-xs text-error font-medium"
            >
              {errors.termsCheckbox.message}
            </motion.p>
          )}
        </div>

        <motion.div
          whileHover={shouldReduceMotion ? undefined : { scale: 1.01 }}
          whileTap={shouldReduceMotion ? undefined : { scale: 0.99 }}
          className="pt-2"
        >
          <Button
            type="submit"
            size="lg"
            className="h-11 w-full text-sm font-bold shadow-sm shadow-primary/25"
            isLoading={registerMutation.isPending}
          >
            {t.auth.signUpFree}
          </Button>
        </motion.div>
      </form>
    </AuthShell>
  )
}
