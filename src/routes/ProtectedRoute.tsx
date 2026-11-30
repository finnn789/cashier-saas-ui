import React from 'react'
import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { LoadingSpinner } from '@/components/feedback/LoadingSpinner'
import { env } from '@/config/env'
import { useOnboardingStatusQuery } from '@/api/onboarding.api'

export const ProtectedRoute: React.FC = () => {
  const { isAuthenticated, isLoading: isAuthLoading, user } = useAuth()

  // Hanya periksa status onboarding dari server jika dalam mode remote, terautentikasi, dan belum ada role eksplisit di token
  const needsStatusCheck = env.apiMode === 'remote' && isAuthenticated && !user?.role
  const { data: statusData, isLoading: isStatusLoading, isError: isStatusError } = useOnboardingStatusQuery(needsStatusCheck)

  if (isAuthLoading || (needsStatusCheck && isStatusLoading)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-surface p-4 transition-colors">
        <LoadingSpinner
          message="Memeriksa sesi kasir..."
          submessage="Sinkronisasi kredensial otorisasi outlet aktif..."
        />
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  if (needsStatusCheck) {
    // Jika status akun ACTIVE atau nextStep SELECT_MERCHANT_OUTLET, user langsung berhak membuka dashboard
    const isCompleted =
      statusData?.accountStatus === 'ACTIVE' ||
      statusData?.nextStep === 'SELECT_MERCHANT_OUTLET'

    if (!isCompleted && !isStatusError) {
      return <Navigate to="/onboarding" replace />
    }
  }

  return <Outlet />
}
