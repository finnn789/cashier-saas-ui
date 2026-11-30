import React, { lazy, Suspense } from 'react'
import { Routes, Route, Outlet, Navigate } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { landingPathFor } from '@/api/auth.api'
import type { Permission } from '@/constants/permissions'
import { LoadingSpinner } from '@/components/feedback/LoadingSpinner'
import { ProtectedRoute } from './ProtectedRoute'
import { AppLayout } from '@/components/layout/AppLayout'

// Lazy-loaded pages for code splitting
const LandingPage = lazy(() => import('@/pages/landing/LandingPage').then((m) => ({ default: m.LandingPage })))
const LoginPage = lazy(() => import('@/pages/auth/LoginPage').then((m) => ({ default: m.LoginPage })))
const RegisterPage = lazy(() => import('@/pages/auth/RegisterPage').then((m) => ({ default: m.RegisterPage })))
const RegisterSuccessPage = lazy(() => import('@/pages/auth/RegisterSuccessPage').then((m) => ({ default: m.RegisterSuccessPage })))
const SelectOutletPage = lazy(() => import('@/pages/auth/SelectOutletPage').then((m) => ({ default: m.SelectOutletPage })))
const OnboardingPage = lazy(() => import('@/pages/onboarding/OnboardingPage').then((m) => ({ default: m.OnboardingPage })))
const DashboardPage = lazy(() => import('@/pages/dashboard/DashboardPage').then((m) => ({ default: m.DashboardPage })))
const ProductsPage = lazy(() => import('@/pages/products/ProductsPage').then((m) => ({ default: m.ProductsPage })))
const TransactionsPage = lazy(() => import('@/pages/transactions/TransactionsPage').then((m) => ({ default: m.TransactionsPage })))
const StockPage = lazy(() => import('@/pages/stock/StockPage').then((m) => ({ default: m.StockPage })))
const PurchasesPage = lazy(() => import('@/pages/purchases/PurchasesPage').then((m) => ({ default: m.PurchasesPage })))
const ReportsPage = lazy(() => import('@/pages/reports/ReportsPage').then((m) => ({ default: m.ReportsPage })))
const OutletsPage = lazy(() => import('@/pages/outlets/OutletsPage').then((m) => ({ default: m.OutletsPage })))
const StaffPage = lazy(() => import('@/pages/staff/StaffPage').then((m) => ({ default: m.StaffPage })))
const SettingsPage = lazy(() => import('@/pages/settings/SettingsPage').then((m) => ({ default: m.SettingsPage })))
const SubscriptionPage = lazy(() => import('@/pages/subscription/SubscriptionPage').then((m) => ({ default: m.SubscriptionPage })))
const PosPage = lazy(() => import('@/pages/pos/PosPage').then((m) => ({ default: m.PosPage })))
const ProfilePage = lazy(() => import('@/pages/profile/ProfilePage').then((m) => ({ default: m.ProfilePage })))
const NotFoundPage = lazy(() => import('@/pages/not-found/NotFoundPage').then((m) => ({ default: m.NotFoundPage })))

const PlatformLayout = lazy(() => import('@/pages/platform/PlatformLayout').then((m) => ({ default: m.PlatformLayout })))
const PlatformOverviewPage = lazy(() => import('@/pages/platform/PlatformOverviewPage').then((m) => ({ default: m.PlatformOverviewPage })))
const PlatformTenantsPage = lazy(() => import('@/pages/platform/PlatformTenantsPage').then((m) => ({ default: m.PlatformTenantsPage })))
const PlatformTenantDetailPage = lazy(() => import('@/pages/platform/PlatformTenantDetailPage').then((m) => ({ default: m.PlatformTenantDetailPage })))
const PlatformInvoicesPage = lazy(() => import('@/pages/platform/PlatformInvoicesPage').then((m) => ({ default: m.PlatformInvoicesPage })))
const PlatformAuditPage = lazy(() => import('@/pages/platform/PlatformAuditPage').then((m) => ({ default: m.PlatformAuditPage })))

// SUPERADMIN hanya boleh /platform/*; peran lain tidak boleh masuk ke sana (server tetap menolak).
const AreaRoute: React.FC<{ platform: boolean }> = ({ platform }) => {
  const { user, can } = useAuth()
  return can('PLATFORM_MANAGE') === platform ? <Outlet /> : <Navigate to={landingPathFor(user?.role)} replace />
}

// Backend tetap menolak tanpa izin (404), ini hanya mencegah halaman kosong.
const PermissionRoute: React.FC<{ permission: Permission }> = ({ permission }) => {
  const { user, can } = useAuth()
  return can(permission) ? <Outlet /> : <Navigate to={landingPathFor(user?.role)} replace />
}

export const AppRoutes: React.FC = () => {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-surface p-4 transition-colors">
          <LoadingSpinner />
        </div>
      }
    >
      <Routes>
        {/* Public SaaS Landing Page */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/landing" element={<LandingPage />} />

        {/* Auth & Onboarding */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/register/success" element={<RegisterSuccessPage />} />
        <Route path="/select-outlet" element={<SelectOutletPage />} />
        <Route path="/onboarding" element={<OnboardingPage />} />

        {/* Protected app shell */}
        <Route element={<ProtectedRoute />}>
          <Route element={<AreaRoute platform />}>
            <Route path="/platform" element={<PlatformLayout />}>
              <Route index element={<PlatformOverviewPage />} />
              <Route path="tenants" element={<PlatformTenantsPage />} />
              <Route path="tenants/:tenantId" element={<PlatformTenantDetailPage />} />
              <Route path="invoices" element={<PlatformInvoicesPage />} />
              <Route path="audit" element={<PlatformAuditPage />} />
            </Route>
          </Route>
          <Route element={<AreaRoute platform={false} />}>
          <Route element={<AppLayout />}>
            <Route path="/pos" element={<PosPage />} />
            <Route path="/stock" element={<StockPage />} />
            <Route element={<PermissionRoute permission="DASHBOARD_VIEW" />}>
              <Route path="/dashboard" element={<DashboardPage />} />
            </Route>
            <Route element={<PermissionRoute permission="CATALOG_EDIT" />}>
              <Route path="/products" element={<ProductsPage />} />
            </Route>
            <Route element={<PermissionRoute permission="PURCHASE_RECORD" />}>
              <Route path="/purchases" element={<PurchasesPage />} />
            </Route>
            <Route element={<PermissionRoute permission="REPORT_VIEW" />}>
              <Route path="/reports" element={<ReportsPage />} />
            </Route>
            <Route element={<PermissionRoute permission="OUTLET_MANAGE" />}>
              <Route path="/outlets" element={<OutletsPage />} />
            </Route>
            <Route element={<PermissionRoute permission="STAFF_MANAGE" />}>
              <Route path="/staff" element={<StaffPage />} />
            </Route>
            <Route element={<PermissionRoute permission="SETTINGS_MANAGE" />}>
              <Route path="/settings" element={<SettingsPage />} />
            </Route>
            <Route element={<PermissionRoute permission="SUBSCRIPTION_MANAGE" />}>
              <Route path="/subscription" element={<SubscriptionPage />} />
            </Route>
            <Route path="/transactions" element={<TransactionsPage />} />
            <Route path="/profile" element={<ProfilePage />} />
          </Route>
          </Route>
        </Route>

        {/* 404 Route */}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  )
}
