import React from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { Building2, LayoutDashboard, LogOut, Receipt, ScrollText, ShieldCheck } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { useLocale } from '@/context/LocaleContext'
import { LanguageSwitcher } from '@/components/common/LanguageSwitcher'
import { Button } from '@/components/common/Button'
import { cn } from '@/utils/cn'

export const PlatformLayout: React.FC = () => {
  const { t } = useLocale()
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const p = t.platform

  const items = [
    { to: '/platform', end: true, label: p.nav.overview, icon: LayoutDashboard },
    { to: '/platform/tenants', end: false, label: p.nav.tenants, icon: Building2 },
    { to: '/platform/invoices', end: false, label: p.nav.invoices, icon: Receipt },
    { to: '/platform/audit', end: false, label: p.nav.audit, icon: ScrollText },
  ]

  const handleLogout = async () => {
    await logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className="flex min-h-screen w-full flex-col bg-surface text-on-surface md:flex-row">
      <aside className="border-b border-outline-variant/40 bg-surface-container-low md:w-60 md:shrink-0 md:border-b-0 md:border-r">
        <div className="flex items-center gap-2 px-5 py-4">
          <ShieldCheck className="h-5 w-5 text-primary" aria-hidden="true" />
          <span className="text-sm font-bold">{p.layout.title}</span>
        </div>
        <nav aria-label={p.layout.navLabel} className="flex gap-1 overflow-x-auto px-3 pb-3 md:flex-col md:pb-0">
          {items.map(({ to, end, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-2.5 whitespace-nowrap rounded-xl px-3 py-2 text-sm font-semibold transition-colors',
                  isActive
                    ? 'bg-primary/10 text-primary'
                    : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface',
                )
              }
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              {label}
            </NavLink>
          ))}
        </nav>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 items-center justify-end gap-3 border-b border-outline-variant/40 px-4 md:px-6">
          <span className="truncate text-xs text-on-surface-variant">{user?.email}</span>
          <LanguageSwitcher />
          <Button variant="outline" size="sm" leftIcon={<LogOut className="h-4 w-4" aria-hidden="true" />} onClick={() => void handleLogout()}>
            {p.layout.logout}
          </Button>
        </header>
        <main className="mx-auto w-full max-w-[1400px] flex-1 p-4 md:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
