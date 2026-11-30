import React from 'react'
import { useAuth } from '@/context/AuthContext'
import { useLocale } from '@/context/LocaleContext'
import { useOutletsQuery } from '@/api/auth.api'
import { ProfileSummaryCard } from './components/ProfileSummaryCard'
import { AccountForm, SecurityForm } from './components/ProfileForms'
import { OutletAccessCard, type OutletRow } from './components/OutletAccessCard'

export const ProfilePage: React.FC = () => {
  const { user } = useAuth()
  const { t } = useLocale()
  const p = t.profile.page
  const outlets = useOutletsQuery(true)

  const roleLabel =
    user?.role === 'OWNERMERCHANT' ? p.roleOwner : user?.role === 'CASHIER' ? p.roleCashier : p.roleAdmin
  let rows: OutletRow[] = (outlets.data ?? []).map((o) => ({
    id: o.outletId,
    name: o.outletName,
    role: roleLabel,
    active: o.outletId === user?.outletId,
  }))
  // 403 / empty list: fall back to the active outlet taken from the session.
  if (rows.length === 0 && user?.outletId && user.storeName) {
    rows = [{ id: user.outletId, name: user.storeName, role: roleLabel, active: true }]
  }
  const activeName = rows.find((r) => r.active)?.name ?? user?.storeName ?? ''

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold tracking-tight text-on-surface">{p.title}</h1>
      <div className="grid items-start gap-6 lg:grid-cols-[320px_1fr]">
        <ProfileSummaryCard outletName={activeName} />
        <div className="min-w-0 space-y-6">
          <AccountForm />
          <SecurityForm />
          <OutletAccessCard rows={rows} isLoading={outlets.isLoading} error={outlets.error} />
        </div>
      </div>
    </div>
  )
}
