import React, { useState } from 'react'
import { motion } from 'motion/react'
import { Modal } from '@/components/common/Modal'
import { Button } from '@/components/common/Button'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { useOutletsQuery, useSelectMerchantMutation, useLogoutMutation } from '@/api/auth.api'
import { clearLastOutletSelection } from '@/api/lastOutlet'
import { env } from '@/config/env'
import type { MerchantOutletChoice } from '@/types/auth'

import { useToast } from '@/components/notification'
import { useLocale } from '@/context/LocaleContext'

interface OutletSwitcherModalProps {
  isOpen: boolean
  onClose: () => void
}

export const OutletSwitcherModal: React.FC<OutletSwitcherModalProps> = ({ isOpen, onClose }) => {
  const { user } = useAuth()
  const { t } = useLocale()
  const { error: toastError, success: toastSuccess } = useToast()
  const { data: outlets = [], isLoading, error } = useOutletsQuery(isOpen)
  const navigate = useNavigate()
  const selectMerchantMutation = useSelectMerchantMutation()
  const logoutMutation = useLogoutMutation()
  const [switchingOutletId, setSwitchingOutletId] = useState<string | null>(null)
  const isBusy = selectMerchantMutation.isPending || logoutMutation.isPending
  const isMock = env.apiMode === 'mock'

  // Sesi MERCHANT tidak bisa select-merchant (403): ganti outlet = login ulang lalu pilih outlet.
  const handleRelogin = async () => {
    try {
      clearLastOutletSelection()
      await logoutMutation.mutateAsync()
      onClose()
      navigate('/login', { replace: true })
    } catch (err) {
      console.error('Gagal keluar untuk ganti outlet:', err)
      toastError(t.outletSwitcher.switchErrorTitle, t.outletSwitcher.switchErrorDesc)
    }
  }

  const handleSelect = async (choice: MerchantOutletChoice) => {
    if (user?.outletId === choice.outletId) {
      onClose()
      return
    }
    if (!isMock) {
      await handleRelogin()
      return
    }

    try {
      setSwitchingOutletId(choice.outletId)
      await selectMerchantMutation.mutateAsync({
        tenantId: choice.tenantId,
        outletId: choice.outletId,
      })
      toastSuccess(t.outletSwitcher.switchSuccessTitle, `${t.outletSwitcher.switchSuccessDesc} ${choice.outletName}.`)
      onClose()
    } catch (err) {
      console.error('Gagal beralih outlet:', err)
      toastError(t.outletSwitcher.switchErrorTitle, t.outletSwitcher.switchErrorDesc)
    } finally {
      setSwitchingOutletId(null)
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => {
        if (!isBusy) {
          onClose()
        }
      }}
      title={t.outletSwitcher.title}
      description={t.outletSwitcher.description}
      maxWidth="md"
    >
      <div className="space-y-4">
        {isLoading && (
          <div className="py-8 text-center text-on-surface-variant flex flex-col items-center justify-center gap-2">
            <span className="material-symbols-outlined text-[28px] animate-spin text-primary">
              progress_activity
            </span>
            <span className="text-xs">{t.outletSwitcher.loading}</span>
          </div>
        )}

        {error && (
          <div className="p-3 rounded-xl bg-error-container text-on-error-container text-xs">
            {t.outletSwitcher.fetchError} {error.message}
          </div>
        )}

        {!isLoading && !error && outlets.length === 0 && (
          <div className="py-8 text-center text-on-surface-variant">
            <span className="material-symbols-outlined text-[32px] text-outline mb-1">
              storefront
            </span>
            <p className="text-xs font-semibold text-on-surface">{t.outletSwitcher.emptyTitle}</p>
            <p className="text-[11px] text-on-surface-variant mt-0.5">
              {t.outletSwitcher.emptyDesc}
            </p>
          </div>
        )}

        {!isLoading && outlets.length > 0 && (
          <motion.div
            initial="hidden"
            animate="visible"
            variants={{
              hidden: { opacity: 0 },
              visible: {
                opacity: 1,
                transition: {
                  staggerChildren: 0.06,
                },
              },
            }}
            className="grid grid-cols-1 gap-2.5 max-h-[360px] overflow-y-auto pr-1"
          >
            {outlets.map((choice) => {
              const isCurrent =
                Boolean(user?.outletId && user.outletId === choice.outletId) ||
                (!user?.outletId && (user?.storeName === choice.outletName || choice.outletId === 'outlet_demo'))
              const isPendingThis = switchingOutletId === choice.outletId

              return (
                <motion.button
                  key={`${choice.tenantId}-${choice.outletId}`}
                  variants={{
                    hidden: { opacity: 0, y: 12, scale: 0.96 },
                    visible: {
                      opacity: 1,
                      y: 0,
                      scale: 1,
                      transition: { type: 'spring', stiffness: 380, damping: 26 },
                    },
                  }}
                  whileHover={{ scale: 1.012 }}
                  whileTap={{ scale: 0.985 }}
                  type="button"
                  onClick={() => handleSelect(choice)}
                  disabled={isBusy}
                  className={`w-full p-3.5 rounded-xl text-left border transition-colors flex items-center justify-between gap-3 ${
                    isCurrent
                      ? 'bg-primary/5 border-primary ring-1 ring-primary/30'
                      : 'bg-surface-container-low hover:bg-surface-container border-outline-variant/30 hover:border-outline-variant'
                  } ${isBusy ? 'cursor-wait opacity-80' : 'cursor-pointer'}`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        isCurrent
                          ? 'bg-primary text-on-primary shadow-xs'
                          : 'bg-surface-container text-on-surface-variant'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[20px]">storefront</span>
                    </div>

                    <div className="flex flex-col min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-sm text-on-surface truncate">
                          {choice.outletName}
                        </span>
                        {isCurrent && (
                          <span className="px-2 py-0.5 rounded-full bg-primary text-on-primary text-[10px] font-bold">
                            {t.outletSwitcher.activeBadge}
                          </span>
                        )}
                      </div>
                      <span className="text-xs text-on-surface-variant truncate mt-0.5">
                        {choice.businessName}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[11px] font-mono bg-surface-container px-2 py-0.5 rounded text-on-surface-variant">
                      {choice.role === 'OWNERMERCHANT' ? t.outletSwitcher.ownerRole : t.outletSwitcher.cashierRole}
                    </span>
                    {isPendingThis ? (
                      <span className="material-symbols-outlined text-[18px] animate-spin text-primary">
                        progress_activity
                      </span>
                    ) : (
                      <span className="material-symbols-outlined text-[18px] text-outline">
                        chevron_right
                      </span>
                    )}
                  </div>
                </motion.button>
              )
            })}
          </motion.div>
        )}

        {!isMock && (
          <div className="space-y-2 rounded-xl bg-surface-container-low p-3.5">
            <p className="text-xs text-on-surface-variant">{t.outletSwitcher.reloginHint}</p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void handleRelogin()}
              isLoading={logoutMutation.isPending}
              disabled={isBusy}
            >
              {t.outletSwitcher.reloginAction}
            </Button>
          </div>
        )}

        <div className="flex items-center justify-end pt-3 border-t border-outline-variant/30">
          <Button variant="outline" size="sm" onClick={onClose} disabled={isBusy}>
            {t.outletSwitcher.close}
          </Button>
        </div>
      </div>
    </Modal>
  )
}
