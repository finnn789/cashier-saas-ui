import React from 'react'
import { Button } from '@/components/common/Button'
import { useAuth } from '@/context/AuthContext'
import { useLocale } from '@/context/LocaleContext'

const initials = (name: string) =>
  name.split(/[\s._-]+/).filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('') || '?'

export const ProfileSummaryCard: React.FC<{ outletName: string }> = ({ outletName }) => {
  const { user, logout } = useAuth()
  const { t } = useLocale()
  const [loggingOut, setLoggingOut] = React.useState(false)
  const p = t.profile.page
  const roleLabel =
    user?.role === 'OWNERMERCHANT' ? p.roleOwner : user?.role === 'CASHIER' ? p.roleCashier : user?.role ? p.roleAdmin : ''

  const handleLogout = async () => {
    setLoggingOut(true)
    try {
      await logout()
    } finally {
      setLoggingOut(false)
    }
  }

  return (
    <section className="rounded-2xl border border-outline-variant/40 bg-surface-card p-6 text-center shadow-[0_8px_30px_rgba(0,0,0,0.06)]">
      <div
        aria-hidden="true"
        className="mx-auto flex h-22 w-22 items-center justify-center rounded-full bg-primary-fixed text-3xl font-bold text-on-primary-fixed"
      >
        {initials(user?.name ?? '')}
      </div>
      <h2 className="mt-4 text-xl font-bold text-on-surface">{user?.name}</h2>
      <p className="mt-1 break-all text-sm text-on-surface-variant">{user?.email}</p>
      {roleLabel && (
        <span className="mt-3 inline-block rounded-full bg-primary-fixed px-3 py-1 text-xs font-semibold text-on-primary-fixed">
          {roleLabel}
        </span>
      )}
      <dl className="mt-5 space-y-3 border-t border-surface-container-high pt-5 text-left">
        <div className="flex items-center justify-between gap-3 text-sm">
          <dt className="text-on-surface-variant">{p.activeOutlet}</dt>
          <dd className="truncate text-right font-semibold text-on-surface">{outletName || '-'}</dd>
        </div>
      </dl>
      <Button
        variant="outline"
        isLoading={loggingOut}
        onClick={handleLogout}
        className="mt-5 w-full border-error text-error hover:bg-error-container/40"
      >
        {p.logout}
      </Button>
    </section>
  )
}
