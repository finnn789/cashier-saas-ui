import React from 'react'
import { AlertCircle, Check, CheckCircle2, Eye, EyeOff, Lock, Sparkles } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { BrandLogo } from '@/components/common/BrandLogo'
import { Input, type InputProps } from '@/components/common/Input'
import { LanguageSwitcher } from '@/components/common/LanguageSwitcher'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/utils/cn'
import { formatCurrency } from '@/utils/formatCurrency'
import { useLocale } from '@/context/LocaleContext'

const STEP_LABEL_KEYS = ['stepAccount', 'stepPath', 'stepBusinessProfile'] as const
const BRAND_BULLET_KEYS = ['brandBulletPos', 'brandBulletStock', 'brandBulletAi'] as const

const LOGO_ON_PRIMARY = '[&_span.tracking-tight]:text-on-primary'
const LOGO_ICON_ON_PRIMARY = 'bg-on-primary text-primary shadow-none'

interface AuthShellProps {
  title: string
  subtitle?: string
  /** 1 = Akun, 2 = Jalur, 3 = Profil Usaha. Kosongkan untuk Masuk / Pilih Outlet. */
  step?: 1 | 2 | 3
  headerNav?: React.ReactNode
  children: React.ReactNode
  footer?: React.ReactNode
}

const StepIndicator: React.FC<{ current: 1 | 2 | 3 }> = ({ current }) => {
  const { t } = useLocale()
  return (
    <ol aria-label={t.auth.stepsAria} className="mb-6 flex items-center">
      {STEP_LABEL_KEYS.map((labelKey, index) => {
        const label = t.auth[labelKey]
        const number = index + 1
        const isDone = number < current
        const isCurrent = number === current
        return (
          <li
            key={label}
            aria-current={isCurrent ? 'step' : undefined}
            className={cn('flex items-center', number < STEP_LABEL_KEYS.length && 'flex-1')}
          >
            <div className="flex items-center gap-2">
              <span
                className={cn(
                  'relative flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold transition-all duration-300',
                  isDone || isCurrent
                    ? 'bg-primary text-on-primary shadow-sm shadow-primary/30'
                    : 'bg-surface-container-high text-on-surface-variant',
                )}
              >
                {isDone ? <Check className="h-4 w-4" aria-hidden="true" /> : number}
              </span>
              <span
                className={cn(
                  'text-xs font-semibold transition-colors duration-200',
                  isCurrent ? 'text-on-surface font-bold' : 'text-on-surface-variant',
                )}
              >
                {label}
              </span>
            </div>
            {number < STEP_LABEL_KEYS.length && (
              <div
                aria-hidden="true"
                className="relative mx-3 h-1 flex-1 overflow-hidden rounded-full bg-outline-variant/40"
              >
                <div
                  className={cn(
                    'h-full transition-all duration-500 ease-out',
                    isDone ? 'w-full bg-primary' : 'w-0',
                  )}
                />
              </div>
            )}
          </li>
        )
      })}
    </ol>
  )
}

/** Layout bersama layar auth: panel brand (desktop) + kartu form dengan motion dan nuansa shadcn-ui. */
export const AuthShell: React.FC<AuthShellProps> = ({
  title,
  subtitle,
  step,
  headerNav,
  children,
  footer,
}) => {
  const { t } = useLocale()
  const shouldReduceMotion = useReducedMotion()

  return (
    <div className="relative min-h-screen bg-surface text-on-surface antialiased lg:grid lg:grid-cols-[5fr_6fr]">
      {/* Brand Panel Desktop */}
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-primary p-12 text-on-primary lg:flex">
        {/* Animated background gradient orbs */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -top-32 -left-32 h-96 w-96 rounded-full bg-primary-container/30 blur-3xl" />
          <motion.div
            animate={
              shouldReduceMotion
                ? undefined
                : {
                    x: [0, 20, 0],
                    y: [0, -25, 0],
                    scale: [1, 1.1, 1],
                  }
            }
            transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute top-1/3 -right-24 h-96 w-96 rounded-full bg-primary-fixed/20 blur-3xl"
          />
          <div className="absolute -bottom-32 left-1/4 h-80 w-80 rounded-full bg-tertiary-container/15 blur-3xl" />
        </div>

        {/* Top Logo */}
        <div className="relative z-10">
          <BrandLogo to="/" size="lg" className={LOGO_ON_PRIMARY} iconClassName={LOGO_ICON_ON_PRIMARY} />
        </div>

        {/* Center Content & Live Preview Card */}
        <div className="relative z-10 max-w-md">
          <motion.div
            initial={shouldReduceMotion ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: 'easeOut' }}
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-medium text-on-primary backdrop-blur-md mb-4 shadow-sm">
              <Sparkles className="h-3.5 w-3.5 text-primary-fixed" />
              <span>SaaS Kasir F&B Generasi Baru</span>
            </div>
            <h2 className="text-4xl font-extrabold leading-[1.18] tracking-tight text-white drop-shadow-sm">
              {t.auth.brandHeadline}
            </h2>
          </motion.div>

          {/* Interactive Preview Card */}
          <motion.div
            initial={shouldReduceMotion ? false : { opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.6, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
            role="img"
            aria-label={t.auth.previewAria}
            className="group relative mt-8 overflow-hidden rounded-2xl border border-white/15 bg-surface-card/95 p-6 text-on-surface shadow-2xl shadow-black/25 backdrop-blur-lg transition-transform duration-300 hover:-translate-y-1"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-medium text-on-surface-variant flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                  {t.auth.previewSalesToday}
                </p>
                <p className="mt-1 text-2xl font-extrabold tracking-tight text-on-surface">
                  {formatCurrency(2450000)}
                </p>
              </div>
              <Badge variant="success" className="px-2.5 py-1 text-xs font-semibold shadow-xs">
                {t.auth.previewTransactions}
              </Badge>
            </div>

            {/* Dynamic Animated Chart Bars */}
            <div aria-hidden="true" className="mt-5 flex h-16 items-end gap-2">
              {[45, 60, 38, 72, 55, 90, 80].map((h, i) => (
                <motion.div
                  key={i}
                  initial={shouldReduceMotion ? false : { height: 0 }}
                  animate={{ height: `${h}%` }}
                  transition={{
                    duration: 0.6,
                    delay: 0.25 + i * 0.08,
                    ease: [0.34, 1.56, 0.64, 1],
                  }}
                  className={cn(
                    'flex-1 rounded-t-md transition-colors duration-200 group-hover:brightness-105',
                    i === 5
                      ? 'bg-primary shadow-sm shadow-primary/40'
                      : 'bg-primary-container/35 hover:bg-primary-container/60',
                  )}
                />
              ))}
            </div>

            <p className="mt-4 flex items-center gap-2 border-t border-outline-variant/30 pt-3 text-xs text-on-surface-variant">
              <AlertCircle className="h-3.5 w-3.5 text-tertiary shrink-0" aria-hidden="true" />
              <span>{t.auth.previewLowStock}</span>
            </p>
          </motion.div>

          {/* Bullet Features with Stagger */}
          <ul className="mt-8 space-y-3.5">
            {BRAND_BULLET_KEYS.map((key, idx) => (
              <motion.li
                key={key}
                initial={shouldReduceMotion ? false : { opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.4, delay: 0.35 + idx * 0.1 }}
                className="flex items-center gap-3 text-sm font-semibold tracking-wide text-white/95"
              >
                <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/20 text-white">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                </div>
                <span>{t.auth[key]}</span>
              </motion.li>
            ))}
          </ul>
        </div>

        <span aria-hidden="true" className="h-2" />
      </aside>

      {/* Mobile Header */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-white/10 bg-primary px-5 py-4 text-on-primary shadow-md lg:hidden">
        <BrandLogo to="/" size="md" className={LOGO_ON_PRIMARY} iconClassName={LOGO_ICON_ON_PRIMARY} />
        <LanguageSwitcher />
      </header>

      {/* Right Main Content */}
      <main className="flex justify-center px-4 py-8 sm:px-6 sm:py-12 lg:items-center lg:py-16">
        <motion.div
          initial={shouldReduceMotion ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="w-full max-w-110"
        >
          <div className="mb-4 hidden justify-end lg:flex">
            <LanguageSwitcher />
          </div>

          {step && <StepIndicator current={step} />}

          {/* Form Card (Shadcn UI style with subtle elevation and motion) */}
          <Card className="overflow-hidden border border-outline-variant/50 bg-surface-card p-6 shadow-[0_8px_30px_rgba(0,0,0,0.06)] backdrop-blur-sm sm:p-8">
            {headerNav && <div className="mb-6">{headerNav}</div>}

            <div className="mb-6">
              <h1 className="text-2xl font-bold tracking-tight text-on-surface sm:text-[1.7rem]">
                {title}
              </h1>
              {subtitle && (
                <p className="mt-1.5 text-sm leading-relaxed text-on-surface-variant">
                  {subtitle}
                </p>
              )}
            </div>

            <CardContent className="p-0">{children}</CardContent>
          </Card>

          {footer && (
            <motion.div
              initial={shouldReduceMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.3, duration: 0.4 }}
              className="mt-6 text-center text-sm text-on-surface-variant"
            >
              {footer}
            </motion.div>
          )}
        </motion.div>
      </main>
    </div>
  )
}

/** Banner galat form (role=alert) dengan motion slide-in halus. */
export const AuthAlert: React.FC<{ message: string | null | undefined; className?: string }> = ({
  message,
  className,
}) =>
  message ? (
    <motion.div
      initial={{ opacity: 0, y: -6, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.2 }}
      role="alert"
      className={cn(
        'flex items-start gap-2.5 rounded-xl border border-error/20 bg-error-container/80 px-4 py-3 text-sm font-medium text-on-error-container shadow-xs',
        className,
      )}
    >
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-error" aria-hidden="true" />
      <span className="flex-1 text-xs sm:text-sm">{message}</span>
    </motion.div>
  ) : null

/** Input kata sandi dengan ikon kunci dan tombol tampilkan/sembunyikan dengan animasi interaktif. */
export const PasswordField = React.forwardRef<
  HTMLInputElement,
  Omit<InputProps, 'type' | 'leftIcon' | 'rightIcon'>
>(({ className, ...props }, ref) => {
  const { t } = useLocale()
  const [visible, setVisible] = React.useState(false)
  return (
    <Input
      {...props}
      ref={ref}
      type={visible ? 'text' : 'password'}
      className={cn('h-11 transition-all duration-150', className)}
      leftIcon={<Lock className="h-5 w-5 text-on-surface-variant/70" aria-hidden="true" />}
      rightIcon={
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? t.auth.hidePassword : t.auth.showPassword}
          aria-pressed={visible}
          className="cursor-pointer rounded-lg p-1 text-on-surface-variant/70 transition-colors hover:bg-surface-container hover:text-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          {visible ? (
            <EyeOff className="h-5 w-5" aria-hidden="true" />
          ) : (
            <Eye className="h-5 w-5" aria-hidden="true" />
          )}
        </button>
      }
    />
  )
})
PasswordField.displayName = 'PasswordField'

interface RadioCardProps {
  name: string
  value: string
  checked: boolean
  onChange: (value: string) => void
  icon: React.ReactNode
  title: string
  description?: string
  trailing?: React.ReactNode
  disabled?: boolean
}

/** Kartu pilihan bersemantik radio asli dengan efek hover/tap tactile dan shadcn card style. */
export const RadioCard: React.FC<RadioCardProps> = ({
  name,
  value,
  checked,
  onChange,
  icon,
  title,
  description,
  trailing,
  disabled,
}) => (
  <label
    className={cn(
      'relative flex cursor-pointer items-center gap-3.5 rounded-xl border-2 p-4 transition-all duration-150 has-focus-visible:ring-2 has-focus-visible:ring-primary has-focus-visible:ring-offset-1',
      checked
        ? 'border-primary bg-primary-container/15 shadow-sm shadow-primary/10'
        : 'border-outline-variant/60 bg-surface-card hover:border-outline hover:shadow-xs',
      disabled && 'cursor-not-allowed opacity-50',
    )}
  >
    <input
      type="radio"
      name={name}
      value={value}
      checked={checked}
      disabled={disabled}
      onChange={() => onChange(value)}
      className="sr-only"
    />
    <span
      className={cn(
        'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors duration-200',
        checked ? 'bg-primary text-on-primary' : 'bg-surface-container-high text-on-surface-variant',
      )}
    >
      {icon}
    </span>
    <span className="min-w-0 flex-1">
      <span className="block text-sm font-semibold text-on-surface">{title}</span>
      {description && (
        <span className="mt-0.5 block text-xs text-on-surface-variant">{description}</span>
      )}
    </span>
    {trailing}
    <span
      aria-hidden="true"
      className={cn(
        'flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition-all duration-200',
        checked ? 'border-primary bg-primary text-on-primary scale-105' : 'border-outline-variant',
      )}
    >
      {checked && <Check className="h-3 w-3" strokeWidth={3} />}
    </span>
  </label>
)
