import React from 'react'
import { NavLink, Link, useLocation } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { useLocale } from '@/context/LocaleContext'
import { BrandLogo } from '@/components/common/BrandLogo'
import { BRAND_CONFIG } from '@/constants/brand'
import type { Permission } from '@/constants/permissions'
import { cn } from '@/lib/utils'
import {
  Sidebar as AnimateSidebar,
  SidebarHeader,
  SidebarContent,
  SidebarFooter,
  SidebarRail,
  SidebarGroup,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  useSidebar,
} from '@/components/animate-ui/components/radix/sidebar'

export const Sidebar: React.FC = () => {
  const { user, logout, can } = useAuth()
  const { t } = useLocale()
  const location = useLocation()
  const { state } = useSidebar()
  const isCollapsed = state === 'collapsed'

  const navItems: { to: string; label: string; iconName: string; badge?: string; permission?: Permission }[] = [
    {
      to: '/dashboard',
      label: t.nav.dashboard,
      iconName: 'space_dashboard',
      permission: 'DASHBOARD_VIEW',
    },
    {
      to: '/pos',
      label: t.nav.pos,
      iconName: 'point_of_sale',
      badge: t.nav.cashierBadge,
    },
    {
      to: '/transactions',
      label: t.nav.transactions,
      iconName: 'receipt_long',
    },
    {
      to: '/products',
      label: t.nav.products,
      iconName: 'inventory_2',
      permission: 'CATALOG_EDIT',
    },
    {
      to: '/stock',
      label: t.nav.stock,
      iconName: 'warehouse',
    },
    {
      to: '/purchases',
      label: t.nav.purchases,
      iconName: 'shopping_cart',
      permission: 'PURCHASE_RECORD',
    },
    {
      to: '/reports',
      label: t.nav.reports,
      iconName: 'bar_chart',
      permission: 'REPORT_VIEW',
    },
    {
      to: '/outlets',
      label: t.nav.outlets,
      iconName: 'storefront',
      permission: 'OUTLET_MANAGE',
    },
    {
      to: '/staff',
      label: t.nav.staff,
      iconName: 'group',
      permission: 'STAFF_MANAGE',
    },
    {
      to: '/settings',
      label: t.nav.settings,
      iconName: 'settings',
      permission: 'SETTINGS_MANAGE',
    },
    {
      to: '/subscription',
      label: t.nav.subscription,
      iconName: 'workspace_premium',
      permission: 'SUBSCRIPTION_MANAGE',
    },
    {
      to: '/profile',
      label: t.nav.profile,
      iconName: 'account_circle',
    },
    {
      to: '/landing',
      label: t.nav.landing,
      iconName: 'store',
    },
  ]

  return (
    <AnimateSidebar
      collapsible="icon"
      className="bg-surface-container-low border-r border-outline-variant/40 shadow-[0_1px_8px_rgba(0,0,0,0.04)] transition-colors"
    >
      {/* Brand Logo & SaaS Header */}
      <SidebarHeader className="h-16 px-4 flex items-center justify-between border-b border-outline-variant/20">
        <div className="flex items-center gap-2 overflow-hidden">
          <BrandLogo to="/" size={isCollapsed ? 'sm' : 'md'} showSubtitle={!isCollapsed} />
        </div>
      </SidebarHeader>

      <SidebarContent className="px-2 py-3 gap-3">
        {/* Active Store / Outlet Pill Widget */}
        <div
          className={cn(
            'p-2 rounded-lg bg-surface-container flex items-center border border-outline-variant/30 transition-all',
            isCollapsed ? 'justify-center mx-auto w-9 h-9 p-0' : 'gap-2.5 mx-2',
          )}
          title={user?.storeName || BRAND_CONFIG.defaultStoreName}
        >
          <div className="w-7 h-7 rounded bg-secondary-container flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-on-secondary-container text-[16px]">
              location_on
            </span>
          </div>
          {!isCollapsed && (
            <div className="flex flex-col min-w-0 flex-1">
              <span className="text-xs font-semibold text-on-surface truncate">
                {user?.storeName || BRAND_CONFIG.defaultStoreName}
              </span>
              <span className="text-[11px] text-on-surface-variant truncate">
                {t.common.active}
              </span>
            </div>
          )}
        </div>

        {/* Navigation Links with animated hover Highlight */}
        <SidebarGroup className="p-0">
          <SidebarMenu className="gap-1.5">
            {navItems.filter((item) => !item.permission || can(item.permission)).map((item) => {
              const isActive = location.pathname === item.to

              return (
                <SidebarMenuItem key={item.to}>
                  <SidebarMenuButton
                    asChild
                    tooltip={item.label}
                    isActive={isActive}
                    size="default"
                    className={cn(
                      'px-3 py-2.5 rounded-lg text-xs font-semibold transition-all',
                      isActive
                        ? 'bg-primary-container text-on-primary-container shadow-xs font-bold'
                        : 'text-on-surface-variant hover:text-on-surface',
                    )}
                  >
                    <NavLink
                      to={item.to}
                      className="flex items-center justify-between w-full"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="material-symbols-outlined text-[20px] shrink-0">
                          {item.iconName}
                        </span>
                        {!isCollapsed && <span className="truncate">{item.label}</span>}
                      </div>
                      {!isCollapsed && item.badge && (
                        <span
                          className={cn(
                            'text-[10px] px-2 py-0.5 rounded-full font-bold shrink-0 ml-auto',
                            isActive
                              ? 'bg-primary text-on-primary'
                              : 'bg-secondary-container text-on-secondary-container',
                          )}
                        >
                          {item.badge}
                        </span>
                      )}
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              )
            })}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>

      {/* User Profile & Logout Bottom Card */}
      <SidebarFooter className="p-3 border-t border-outline-variant/40">
        <div
          className={cn(
            'p-2 rounded-lg bg-surface-container flex items-center border border-outline-variant/20 transition-all',
            isCollapsed ? 'justify-center p-1.5' : 'justify-between',
          )}
        >
          <Link
            to="/profile"
            className="flex items-center gap-2.5 min-w-0 flex-1 hover:opacity-85 transition-opacity"
            title={t.header.openProfile}
          >
            <div className="w-8 h-8 rounded-full bg-primary text-on-primary flex items-center justify-center font-bold text-xs shrink-0 shadow-xs">
              <span className="material-symbols-outlined text-[18px]">person</span>
            </div>
            {!isCollapsed && (
              <div className="flex flex-col min-w-0">
                <span className="text-xs font-semibold text-on-surface truncate">
                  {user?.name}
                </span>
                <span className="text-[11px] text-on-surface-variant truncate">
                  {user?.role === 'CASHIER' ? t.auth.roleCashier : user?.role === 'OWNERMERCHANT' ? t.auth.roleOwner : ''}
                </span>
              </div>
            )}
          </Link>
          {!isCollapsed && (
            <button
              type="button"
              onClick={logout}
              title={t.nav.logout}
              className="p-1.5 rounded-md text-on-surface-variant hover:text-error hover:bg-error-container/30 transition-colors ml-1 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[20px]">logout</span>
            </button>
          )}
        </div>
      </SidebarFooter>

      {/* Interactive Rail for resizing/toggling sidebar */}
      <SidebarRail />
    </AnimateSidebar>
  )
}

export default Sidebar
