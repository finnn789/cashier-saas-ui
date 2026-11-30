import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { useTheme } from '@/context/ThemeContext'
import { useLocale } from '@/context/LocaleContext'
import { PRODUCT_TITLE } from '@/constants/brand'
import { SidebarTrigger } from '@/components/animate-ui/components/radix/sidebar'
import { OutletSwitcherModal } from '@/components/common/OutletSwitcherModal'
import { LanguageSwitcher } from '@/components/common/LanguageSwitcher'

export const Header: React.FC = () => {
  const { user } = useAuth()
  const { resolvedTheme, toggleTheme } = useTheme()
  const { t } = useLocale()
  const [isOutletModalOpen, setIsOutletModalOpen] = useState(false)

  return (
    <header className="sticky top-0 h-16 w-full bg-surface/80 backdrop-blur-xl shadow-[0_1px_8px_rgba(0,0,0,0.04)] border-b border-outline-variant/40 z-40 flex items-center justify-between px-3 sm:px-4 md:px-6 transition-colors">
      {/* Left Info: Sidebar Toggle, Central Dashboard Badge & Active Outlet Pill */}
      <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
        <SidebarTrigger className="text-on-surface-variant hover:text-on-surface hover:bg-surface-container shrink-0" />
        <span className="hidden xl:inline-block text-xs font-semibold text-on-surface-variant bg-surface-container px-2.5 py-1 rounded shrink-0">
          {PRODUCT_TITLE} {t.header.centralDashboard}
        </span>

        {/* Active Store / Outlet Pill Widget */}
        <button
          type="button"
          onClick={() => setIsOutletModalOpen(true)}
          title={t.header.selectOutletHint}
          className="flex items-center gap-1.5 sm:gap-2 bg-surface-container-low hover:bg-surface-container text-on-surface px-2 sm:px-2.5 py-1.5 rounded-xl text-left border border-outline-variant/30 transition-colors cursor-pointer shrink min-w-0"
        >
          <div className="w-6 h-6 rounded-lg bg-secondary-container flex items-center justify-center text-on-secondary-container shrink-0">
            <span className="material-symbols-outlined text-[15px]">storefront</span>
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-[10px] text-on-surface-variant leading-none hidden sm:inline">{t.header.activeOutlet}</span>
            <span className="text-xs font-semibold text-on-surface truncate max-w-[110px] sm:max-w-[160px] md:max-w-[200px] leading-tight">
              {user?.storeName}
            </span>
          </div>
          <span className="material-symbols-outlined text-[16px] text-on-surface-variant shrink-0">unfold_more</span>
        </button>
      </div>

      {/* Right Controls: Shift Status, Language, Theme & Profile Avatar */}
      <div className="flex items-center gap-1.5 sm:gap-2 md:gap-2.5 shrink-0">
        {/* Active Cashier Status Pill */}
        <div className="flex items-center gap-1.5 text-on-surface-variant bg-surface-container-low px-2 sm:px-2.5 py-1 rounded-full border border-outline-variant/30 shrink-0">
          <span className="w-2 h-2 rounded-full bg-primary animate-pulse shrink-0" />
          <span className="text-[11px] font-medium text-on-surface hidden md:inline">{t.header.cashierOpen}</span>
        </div>

        {/* Language Switcher */}
        <LanguageSwitcher />

        {/* Theme Toggle Button */}
        <button
          type="button"
          onClick={toggleTheme}
          title={resolvedTheme === 'dark' ? t.header.switchToLight : t.header.switchToDark}
          className="p-1.5 rounded-lg border border-outline-variant/30 hover:bg-surface-container text-on-surface-variant hover:text-on-surface transition-colors cursor-pointer shrink-0"
        >
          <span className="material-symbols-outlined text-[18px]">
            {resolvedTheme === 'dark' ? 'light_mode' : 'dark_mode'}
          </span>
        </button>

        {/* Help Link */}
        <Link
          to="/landing#faq"
          className="hidden md:flex p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors cursor-pointer shrink-0"
          title={t.header.helpCenter}
        >
          <span className="material-symbols-outlined text-[20px]">help_outline</span>
        </Link>

        {/* Profile Avatar Quick Link */}
        <Link
          to="/profile"
          title={t.header.openProfile}
          className="w-8 h-8 rounded-full bg-primary text-on-primary flex items-center justify-center hover:opacity-90 transition-opacity ml-0.5 sm:ml-1 shadow-xs shrink-0 cursor-pointer"
        >
          <span className="material-symbols-outlined text-[18px]">person</span>
        </Link>
      </div>

      <OutletSwitcherModal
        isOpen={isOutletModalOpen}
        onClose={() => setIsOutletModalOpen(false)}
      />
    </header>
  )
}

export default Header
