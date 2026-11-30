import React from 'react'
import { Button } from '@/components/common/Button'
import { Input } from '@/components/common/Input'
import { Select } from '@/components/common/Select'
import { useAuth } from '@/context/AuthContext'
import { useLocale } from '@/context/LocaleContext'
import type { LocaleKey } from '@/language'

const Card: React.FC<{ title: string; desc: string; children: React.ReactNode }> = ({ title, desc, children }) => (
  <section className="rounded-2xl border border-outline-variant/40 bg-surface-card p-6 shadow-[0_8px_30px_rgba(0,0,0,0.06)]">
    <h2 className="text-base font-bold text-on-surface">{title}</h2>
    <p className="mt-1 mb-5 text-sm text-on-surface-variant">{desc}</p>
    {children}
  </section>
)

/** No profile-update endpoint exists in src/api, so name/phone stay read-only; language applies instantly. */
export const AccountForm: React.FC = () => {
  const { user } = useAuth()
  const { t, locale, setLocale } = useLocale()
  const p = t.profile.page
  return (
    <Card title={p.accountTitle} desc={p.accountDesc}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label={p.fullName} id="profile-name" value={user?.name ?? ''} disabled readOnly />
        <Input label={p.email} id="profile-email" value={user?.email ?? ''} disabled readOnly helperText={p.emailLocked} />
        <Input label={p.phone} id="profile-phone" value="" disabled readOnly />
        <Select
          label={p.language}
          id="profile-language"
          value={locale}
          onChange={(e) => setLocale(e.target.value as LocaleKey)}
          options={[
            { value: 'id-ID', label: p.languageId },
            { value: 'en-US', label: p.languageEn },
          ]}
        />
      </div>
      <div className="mt-5 flex flex-col items-end gap-2">
        <Button disabled>{p.saveChanges}</Button>
        <p className="text-xs text-on-surface-variant">{p.comingSoon}</p>
      </div>
    </Card>
  )
}

/** No change-password endpoint exists in src/api, so the form is disabled. */
export const SecurityForm: React.FC = () => {
  const { t } = useLocale()
  const p = t.profile.page
  return (
    <Card title={p.securityTitle} desc={p.securityDesc}>
      <div className="grid gap-4 md:grid-cols-3">
        <Input label={p.currentPassword} id="pw-current" type="password" autoComplete="current-password" disabled />
        <Input
          label={p.newPassword}
          id="pw-new"
          type="password"
          autoComplete="new-password"
          placeholder={p.newPasswordPlaceholder}
          disabled
        />
        <Input
          label={p.confirmPassword}
          id="pw-confirm"
          type="password"
          autoComplete="new-password"
          placeholder={p.confirmPasswordPlaceholder}
          disabled
        />
      </div>
      <div className="mt-5 flex flex-col items-end gap-2">
        <Button disabled>{p.changePassword}</Button>
        <p className="text-xs text-on-surface-variant">{p.comingSoon}</p>
      </div>
    </Card>
  )
}
