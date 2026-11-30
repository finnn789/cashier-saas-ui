import React, { useEffect } from 'react'
import axios from 'axios'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { motion, useReducedMotion } from 'motion/react'
import { ArrowRight, KeyRound, Sparkles } from 'lucide-react'
import { Button } from '@/components/common/Button'
import { EmailInput } from '@/components/common/EmailInput'
import { Badge } from '@/components/ui/badge'
import { useLoginMutation, nextRouteFor } from '@/api/auth.api'
import { getErrorMessage, isNetworkError } from '@/api/client'
import type { ApiResponse } from '@/types/common'
import { createLoginSchema, type LoginFormValues } from '@/schema/auth.schema'
import { useLocale } from '@/context/LocaleContext'
import { env } from '@/config/env'
import { AuthShell, AuthAlert, PasswordField } from './AuthShell'

function loginErrorMessage(error: unknown, fallback: string, offline: string): string {
  if (isNetworkError(error)) return offline
  if (axios.isAxiosError<ApiResponse<unknown>>(error) && error.response?.status === 401) {
    return error.response.data?.message || fallback
  }
  return getErrorMessage(error) || fallback
}

export const LoginPage: React.FC = () => {
  const { t, locale } = useLocale()
  const navigate = useNavigate()
  const loginMutation = useLoginMutation()
  const shouldReduceMotion = useReducedMotion()

  const {
    register,
    handleSubmit,
    setValue,
    trigger,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(createLoginSchema(t.validation)),
    defaultValues: { email: '', password: '' },
  })

  // Pesan validasi lama disimpan RHF; validasi ulang agar ikut bahasa baru (hanya bila sudah ada error).
  useEffect(() => {
    if (Object.keys(errors).length > 0) void trigger()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locale])

  const onSubmit = (values: LoginFormValues) =>
    loginMutation.mutate(values, {
      onSuccess: (session) => navigate(nextRouteFor(session), { replace: true }),
    })

  const fillDemoAccount = () => {
    setValue('email', 'budi.santoso@kedaimbo.id', { shouldValidate: true })
    setValue('password', 'Password123!', { shouldValidate: true })
  }

  // Header Nav Switcher (Tab Masuk / Daftar)
  const headerNav = (
    <div className="relative flex rounded-xl bg-surface-container p-1 text-xs font-semibold">
      <div className="relative flex-1">
        <button
          type="button"
          aria-current="page"
          className="relative z-10 w-full rounded-lg py-2 text-center font-bold text-on-surface transition-colors"
        >
          {t.auth.signInTitle}
        </button>
        <motion.div
          layoutId="auth-tab-pill"
          className="absolute inset-0 rounded-lg bg-surface-card shadow-xs"
          transition={{ type: 'spring', stiffness: 450, damping: 35 }}
        />
      </div>

      <div className="relative flex-1">
        <button
          type="button"
          onClick={() => navigate('/register')}
          className="relative z-10 w-full rounded-lg py-2 text-center text-on-surface-variant transition-colors hover:text-on-surface"
        >
          {t.auth.createAccountTitle}
        </button>
      </div>
    </div>
  )

  return (
    <AuthShell
      title={t.auth.signInTitle}
      subtitle={t.auth.signInSubtitle}
      headerNav={headerNav}
      footer={
        <div className="flex items-center justify-center gap-1.5">
          <span>{t.auth.dontHaveAccount}</span>
          <Link
            to="/register"
            className="group inline-flex items-center gap-1 font-semibold text-primary transition-colors hover:underline"
          >
            <span>{t.auth.signUpFree}</span>
            <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
          </Link>
        </div>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        {env.apiMode === 'mock' && (
          <motion.div
            initial={shouldReduceMotion ? false : { opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            className="relative overflow-hidden rounded-xl border border-primary/20 bg-primary-container/15 p-4 text-xs text-on-surface shadow-xs transition-colors hover:bg-primary-container/20"
          >
            <div className="mb-2 flex items-center justify-between gap-2">
              <Badge variant="outline" className="border-primary/40 bg-surface-card/80 text-primary">
                <span className="mr-1.5 h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                {t.auth.demoModeBadge}
              </Badge>
              <button
                type="button"
                onClick={fillDemoAccount}
                className="group inline-flex cursor-pointer items-center gap-1 font-bold text-primary transition-colors hover:underline"
              >
                <Sparkles className="h-3.5 w-3.5 transition-transform duration-200 group-hover:rotate-12" />
                <span>{t.auth.demoFillButton}</span>
              </button>
            </div>
            <div className="space-y-1 rounded-lg bg-surface-card/60 p-2.5 font-mono text-[11px] text-on-surface-variant backdrop-blur-xs">
              <div className="flex items-center justify-between">
                <span>{t.auth.demoEmailLabel}</span>
                <span className="font-semibold text-on-surface">budi.santoso@kedaimbo.id</span>
              </div>
              <div className="flex items-center justify-between">
                <span>{t.auth.demoPasswordLabel}</span>
                <span className="font-semibold text-on-surface flex items-center gap-1">
                  <KeyRound className="h-3 w-3 text-primary" />
                  Password123!
                </span>
              </div>
            </div>
          </motion.div>
        )}

        {loginMutation.isError && (
          <AuthAlert
            message={loginErrorMessage(
              loginMutation.error,
              t.auth.signInFallbackError,
              t.auth.offlineError,
            )}
          />
        )}

        <div className="space-y-4">
          <EmailInput
            id="login-email"
            label={t.auth.emailLabel}
            className="h-11"
            error={errors.email?.message}
            aria-invalid={!!errors.email}
            {...register('email')}
          />

          <PasswordField
            id="login-password"
            label={t.auth.passwordLabel}
            placeholder={t.auth.passwordPlaceholder}
            autoComplete="current-password"
            error={errors.password?.message}
            aria-invalid={!!errors.password}
            {...register('password')}
          />
        </div>

        <motion.div
          whileHover={shouldReduceMotion ? undefined : { scale: 1.01 }}
          whileTap={shouldReduceMotion ? undefined : { scale: 0.99 }}
          className="pt-1"
        >
          <Button
            type="submit"
            size="lg"
            className="h-11 w-full text-sm font-bold shadow-sm shadow-primary/25"
            isLoading={loginMutation.isPending}
          >
            {t.auth.signInSubmit}
          </Button>
        </motion.div>
      </form>
    </AuthShell>
  )
}
