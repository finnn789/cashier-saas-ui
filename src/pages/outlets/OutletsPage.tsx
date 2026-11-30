import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AlertCircle, ArrowRightLeft, Copy, Info, Lock, Plus, Store } from 'lucide-react'
import { useLocale } from '@/context/LocaleContext'
import { useAuth } from '@/context/AuthContext'
import { useToast } from '@/components/notification'
import { Modal } from '@/components/common/Modal'
import { Button } from '@/components/common/Button'
import { Select } from '@/components/common/Select'
import { OutletSwitcherModal } from '@/components/common/OutletSwitcherModal'
import { LoadingSpinner } from '@/components/feedback/LoadingSpinner'
import { EmptyState } from '@/components/feedback/EmptyState'
import { getErrorMessage } from '@/api/client'
import { isApiErrorResponse } from '@/api/response'
import { getLastOutletSelection } from '@/api/lastOutlet'
import {
  useCopyCatalogMutation,
  useCreateOutletMutation,
  useDeactivateOutletMutation,
  useMerchantOutletsQuery,
  useReactivateOutletMutation,
  useUpdateOutletMutation,
} from '@/api/outlet.api'
import type { MerchantOutlet, OutletRequest } from '@/types/outlet'
import { cn } from '@/utils/cn'
import { OutletFormModal } from './components/OutletFormModal'
import { outletStatus, timezoneCode } from './outletStatus'

export const OutletsPage: React.FC = () => {
  const { t, formatCurrency } = useLocale()
  const { user } = useAuth()
  const navigate = useNavigate()
  const toast = useToast()
  const p = t.outletsPage

  const { data, isLoading, isError, error, refetch } = useMerchantOutletsQuery()
  const createOutlet = useCreateOutletMutation()
  const updateOutlet = useUpdateOutletMutation()
  const deactivateOutlet = useDeactivateOutletMutation()
  const reactivateOutlet = useReactivateOutletMutation()
  const copyCatalog = useCopyCatalogMutation()

  // 'new' = tambah; objek = ubah; null = form tertutup
  const [formTarget, setFormTarget] = useState<MerchantOutlet | 'new' | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [deactivating, setDeactivating] = useState<MerchantOutlet | null>(null)
  const [deactivateError, setDeactivateError] = useState<string | null>(null)
  // Isi pesan modal 402 (info outlet melebihi jatah, atau pesan server saat tambah/aktifkan ditolak)
  const [overAllowanceBody, setOverAllowanceBody] = useState<string | null>(null)
  const [switcherOpen, setSwitcherOpen] = useState(false)
  const [copyTarget, setCopyTarget] = useState<MerchantOutlet | null>(null)
  const [copySource, setCopySource] = useState('')
  const [copyError, setCopyError] = useState<string | null>(null)

  const currentOutletId = user?.outletId || getLastOutletSelection()?.outletId
  const outlets = data?.outlets ?? []
  const activeCount = data?.activeOutlets ?? 0
  const totalAllowance = data?.allowedOutlets ?? 0
  const isAllowanceFull = Boolean(data) && activeCount >= totalAllowance
  const extraPrice = formatCurrency(Number(data?.extraOutletPrice ?? 0))
  const usableOutlets = outlets.filter((o) => o.usable)

  // 402 -> modal info; 409/400 -> pesan server di tempat (jika ada); lainnya -> toast.
  const showError = (e: unknown, inline?: (message: string) => void) => {
    const status = isApiErrorResponse(e) ? e.status : undefined
    if (status === 402) {
      setFormTarget(null)
      setDeactivating(null)
      setOverAllowanceBody(getErrorMessage(e))
    } else if (inline && (status === 409 || status === 400)) {
      inline(getErrorMessage(e))
    } else {
      toast.error(p.title, getErrorMessage(e))
    }
  }

  const openForm = (target: MerchantOutlet | 'new') => {
    setFormError(null)
    setFormTarget(target)
  }

  const handleSubmitForm = async (request: OutletRequest) => {
    if (!formTarget) return
    setFormError(null)
    try {
      if (formTarget === 'new') {
        await createOutlet.mutateAsync(request)
        toast.success(p.title, p.toast.created.replace('{name}', request.name))
      } else {
        await updateOutlet.mutateAsync({ outletId: formTarget.id, request })
        toast.success(p.title, p.toast.updated.replace('{name}', request.name))
      }
      setFormTarget(null)
    } catch (e) {
      showError(e, setFormError)
    }
  }

  const openDeactivate = (outlet: MerchantOutlet) => {
    setDeactivateError(null)
    setDeactivating(outlet)
  }

  const handleConfirmDeactivate = async () => {
    if (!deactivating) return
    try {
      await deactivateOutlet.mutateAsync(deactivating.id)
      toast.success(p.title, p.toast.deactivated.replace('{name}', deactivating.name))
      setDeactivating(null)
    } catch (e) {
      showError(e, setDeactivateError)
    }
  }

  const openCopy = (outlet: MerchantOutlet) => {
    setCopyError(null)
    setCopySource('')
    setCopyTarget(outlet)
  }

  const handleConfirmCopy = async () => {
    if (!copyTarget || !copySource) return
    setCopyError(null)
    try {
      const r = await copyCatalog.mutateAsync({ targetOutletId: copyTarget.id, sourceOutletId: copySource })
      const skipped = r.recipeLinesSkipped > 0 ? ` ${p.copyModal.skipped.replace('{count}', String(r.recipeLinesSkipped))}` : ''
      toast.success(
        p.title,
        p.toast.catalogCopied
          .replace('{name}', copyTarget.name)
          .replace('{products}', String(r.products))
          .replace('{optionGroups}', String(r.optionGroups))
          .replace('{inventoryItems}', String(r.inventoryItems))
          .replace('{recipeLines}', String(r.recipeLines)) + skipped,
      )
      setCopyTarget(null)
    } catch (e) {
      showError(e, setCopyError)
    }
  }

  const handleReactivate = async (outlet: MerchantOutlet) => {
    try {
      await reactivateOutlet.mutateAsync(outlet.id)
      toast.success(p.title, p.toast.reactivated.replace('{name}', outlet.name))
    } catch (e) {
      showError(e)
    }
  }

  return (
    <div className="space-y-6 max-w-[1400px] mx-auto pb-12">
      {/* Heading Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-on-surface">{p.title}</h1>
          <p className="text-sm text-on-surface-variant mt-1">{p.subtitle}</p>
        </div>
        <Button
          onClick={() => openForm('new')}
          disabled={!data || isAllowanceFull}
          leftIcon={<Plus className="w-4 h-4" aria-hidden="true" />}
          className="self-start sm:self-auto"
        >
          {p.addOutlet}
        </Button>
      </div>

      {isLoading && <LoadingSpinner variant="minimal" />}

      {isError && (
        <div role="alert" className="rounded-2xl border border-error/20 bg-error-container/20 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-sm text-on-surface">
            {p.loadError} {getErrorMessage(error)}
          </p>
          <Button variant="outline" size="sm" onClick={() => void refetch()} className="self-start sm:self-auto">
            {p.retry}
          </Button>
        </div>
      )}

      {data && (
        <>
          {/* Allowance Meter */}
          <div className="rounded-2xl border border-outline-variant/40 bg-surface-container-low p-5 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
              <div>
                <h3 className="text-base font-bold text-on-surface">
                  {p.allowanceMeter.replace('{used}', String(activeCount)).replace('{total}', String(totalAllowance))}
                </h3>
                <p className="text-xs text-on-surface-variant mt-0.5">
                  {p.allowanceCaption.replace('{price}', extraPrice)}
                </p>
              </div>
              <span
                className={cn(
                  'px-3 py-1 rounded-full text-xs font-bold inline-flex items-center gap-1.5 self-start sm:self-auto',
                  isAllowanceFull
                    ? 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20'
                    : 'bg-primary/10 text-primary border border-primary/20',
                )}
              >
                <span className={cn('w-2 h-2 rounded-full', isAllowanceFull ? 'bg-amber-500' : 'bg-primary')} />
                {isAllowanceFull ? p.quotaFull : p.quotaAvailable}
              </span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-surface-container overflow-hidden">
              <div
                className={cn(
                  'h-full rounded-full transition-all duration-500',
                  isAllowanceFull ? 'bg-amber-500' : 'bg-primary',
                )}
                style={{ width: `${totalAllowance > 0 ? Math.min(100, (activeCount / totalAllowance) * 100) : 100}%` }}
              />
            </div>
          </div>

          {/* Info Banner when full */}
          {isAllowanceFull && (
            <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <Info className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
                <p className="text-xs md:text-sm text-on-surface leading-relaxed">
                  {p.infoBannerText.replace('{price}', extraPrice)}
                </p>
              </div>
              <Button variant="secondary" size="sm" onClick={() => navigate('/subscription')} className="shrink-0 self-start md:self-auto">
                {p.addAddon}
              </Button>
            </div>
          )}

          {outlets.length === 0 ? (
            <EmptyState
              title={p.emptyTitle}
              description={p.emptyDesc}
              actionLabel={p.addOutlet}
              onAction={() => openForm('new')}
            />
          ) : (
            /* Outlets Table */
            <div className="rounded-2xl border border-outline-variant/40 bg-surface-container-low overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-surface-container border-b border-outline-variant/30 text-[11px] font-bold text-on-surface-variant uppercase tracking-wider">
                    <tr>
                      <th className="py-3.5 px-4 sm:px-6">{p.table.outlet}</th>
                      <th className="py-3.5 px-4">{p.table.address}</th>
                      <th className="py-3.5 px-4">{p.table.timezone}</th>
                      <th className="py-3.5 px-4">{p.table.status}</th>
                      <th className="py-3.5 px-4 sm:px-6 text-right">{p.table.actions}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant/20">
                    {outlets.map((outlet) => {
                      const status = outletStatus(outlet)
                      const isCurrent = outlet.id === currentOutletId

                      return (
                        <tr key={outlet.id} className="hover:bg-surface-container/50 transition-colors">
                          <td className="py-4 px-4 sm:px-6">
                            <div className="flex items-center gap-2.5">
                              <div className="w-8 h-8 rounded-lg bg-secondary-container text-on-secondary-container flex items-center justify-center shrink-0">
                                <Store className="w-[18px] h-[18px]" aria-hidden="true" />
                              </div>
                              <div>
                                <div className="font-semibold text-on-surface flex items-center gap-2">
                                  <span>{outlet.name}</span>
                                  {isCurrent && (
                                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-primary-container text-on-primary-container">
                                      {p.table.current}
                                    </span>
                                  )}
                                </div>
                                <div className="text-xs text-on-surface-variant sm:hidden mt-0.5">{outlet.address}</div>
                              </div>
                            </div>
                          </td>
                          <td className="py-4 px-4 text-xs text-on-surface-variant max-w-[260px] hidden sm:table-cell">
                            <div className="truncate">{outlet.address || '-'}</div>
                            {outlet.phoneNumber && <div className="truncate mt-0.5">{outlet.phoneNumber}</div>}
                          </td>
                          <td className="py-4 px-4 text-xs font-semibold text-on-surface">
                            <span className="px-2 py-0.5 rounded bg-surface-container border border-outline-variant/20">
                              {timezoneCode(outlet.timeZone)}
                            </span>
                          </td>
                          <td className="py-4 px-4">
                            {status === 'ACTIVE' && (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-primary/10 text-primary border border-primary/20">
                                <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                                {p.table.statusActive}
                              </span>
                            )}
                            {status === 'OVER_LIMIT' && (
                              <button
                                type="button"
                                onClick={() => setOverAllowanceBody(p.overAllowanceModal.body)}
                                title={p.table.overLimitHint}
                                aria-label={`${p.table.statusOverLimit}: ${p.table.overLimitHint}`}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20 hover:bg-amber-500/20 transition-colors cursor-pointer"
                              >
                                <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                                <span>{p.table.statusOverLimit}</span>
                                <Info className="w-3 h-3" aria-hidden="true" />
                              </button>
                            )}
                            {status === 'INACTIVE' && (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-surface-container text-on-surface-variant border border-outline-variant/30">
                                <span className="w-1.5 h-1.5 rounded-full bg-on-surface-variant/50" />
                                {p.table.statusInactive}
                              </span>
                            )}
                          </td>
                          <td className="py-4 px-4 sm:px-6 text-right">
                            <div className="flex items-center justify-end gap-2 flex-wrap">
                              {outlet.usable && !isCurrent && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => setSwitcherOpen(true)}
                                  leftIcon={<ArrowRightLeft className="w-3.5 h-3.5" aria-hidden="true" />}
                                >
                                  {p.table.switch}
                                </Button>
                              )}
                              <Button variant="outline" size="sm" onClick={() => openForm(outlet)}>
                                {p.table.edit}
                              </Button>
                              {outlet.active && outlets.length > 1 && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => openCopy(outlet)}
                                  leftIcon={<Copy className="w-3.5 h-3.5" aria-hidden="true" />}
                                >
                                  {p.table.copyCatalog}
                                </Button>
                              )}
                              {outlet.active ? (
                                // span membawa tooltip karena tombol disabled tidak menerima pointer event
                                <span title={isCurrent ? p.table.deactivateCurrentHint : undefined}>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => openDeactivate(outlet)}
                                    disabled={isCurrent}
                                    aria-label={isCurrent ? `${p.table.deactivate}: ${p.table.deactivateCurrentHint}` : undefined}
                                    className="text-error hover:text-error"
                                  >
                                    {p.table.deactivate}
                                  </Button>
                                </span>
                              ) : (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => void handleReactivate(outlet)}
                                  isLoading={reactivateOutlet.isPending && reactivateOutlet.variables === outlet.id}
                                  disabled={reactivateOutlet.isPending}
                                >
                                  {p.table.activate}
                                </Button>
                              )}
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {/* Add / Edit Outlet */}
      {formTarget && (
        <OutletFormModal
          key={formTarget === 'new' ? 'new' : formTarget.id}
          outlet={formTarget === 'new' ? null : formTarget}
          isPending={createOutlet.isPending || updateOutlet.isPending}
          error={formError}
          onClose={() => setFormTarget(null)}
          onSubmit={(request) => void handleSubmitForm(request)}
        />
      )}

      {/* Deactivation Confirmation Modal */}
      <Modal
        isOpen={deactivating !== null}
        onClose={() => !deactivateOutlet.isPending && setDeactivating(null)}
        title={(deactivateError ? p.deactivateModal.errorTitle : p.deactivateModal.title).replace('{name}', deactivating?.name ?? '')}
        icon={<AlertCircle className="w-6 h-6 text-error" aria-hidden="true" />}
      >
        <div className="space-y-4">
          {deactivateError ? (
            <div role="alert" className="p-3.5 rounded-xl bg-error-container/20 border border-error/20 text-xs text-on-surface leading-relaxed">
              {deactivateError}
            </div>
          ) : (
            <p className="text-xs md:text-sm text-on-surface-variant leading-relaxed">{p.deactivateModal.body}</p>
          )}
          <div className="flex items-center justify-end gap-3 pt-2">
            <Button variant="outline" size="sm" onClick={() => setDeactivating(null)} disabled={deactivateOutlet.isPending}>
              {deactivateError ? p.deactivateModal.close : p.deactivateModal.cancel}
            </Button>
            {!deactivateError && (
              <Button variant="danger" size="sm" onClick={() => void handleConfirmDeactivate()} isLoading={deactivateOutlet.isPending}>
                {p.deactivateModal.confirm}
              </Button>
            )}
          </div>
        </div>
      </Modal>

      {/* Copy Menu Modal */}
      <Modal
        isOpen={copyTarget !== null}
        onClose={() => !copyCatalog.isPending && setCopyTarget(null)}
        title={p.copyModal.title.replace('{name}', copyTarget?.name ?? '')}
        icon={<Copy className="w-6 h-6 text-primary" aria-hidden="true" />}
      >
        <div className="space-y-4">
          <Select
            id="copy-source-outlet"
            label={p.copyModal.sourceLabel}
            placeholder={p.copyModal.sourcePlaceholder}
            value={copySource}
            onChange={(e) => setCopySource(e.target.value)}
            options={outlets.filter((o) => o.id !== copyTarget?.id).map((o) => ({ label: o.name, value: o.id }))}
          />
          <p className="text-xs md:text-sm text-on-surface-variant leading-relaxed">{p.copyModal.warning}</p>
          {copyError && (
            <div role="alert" className="p-3.5 rounded-xl bg-error-container/20 border border-error/20 text-xs text-on-surface leading-relaxed">
              {copyError}
            </div>
          )}
          <div className="flex items-center justify-end gap-3 pt-2">
            <Button variant="outline" size="sm" onClick={() => setCopyTarget(null)} disabled={copyCatalog.isPending}>
              {p.copyModal.cancel}
            </Button>
            <Button size="sm" onClick={() => void handleConfirmCopy()} isLoading={copyCatalog.isPending} disabled={!copySource}>
              {p.copyModal.confirm}
            </Button>
          </div>
        </div>
      </Modal>

      {/* 402 Over Allowance Modal */}
      <Modal
        isOpen={overAllowanceBody !== null}
        onClose={() => setOverAllowanceBody(null)}
        title={p.overAllowanceModal.title}
        icon={<Lock className="w-6 h-6 text-amber-600 dark:text-amber-400" aria-hidden="true" />}
        maxWidth="lg"
      >
        <div className="space-y-4">
          <span className="inline-block text-[11px] font-mono px-2 py-1 rounded bg-surface-container text-on-surface-variant font-bold border border-outline-variant/30">
            {p.overAllowanceModal.code}
          </span>
          <p className="text-xs md:text-sm text-on-surface-variant leading-relaxed">{overAllowanceBody}</p>

          {usableOutlets.length > 0 && (
            <div className="p-3.5 rounded-xl bg-surface-container-low border border-outline-variant/30 space-y-2">
              <span className="text-xs font-bold text-on-surface">{p.overAllowanceModal.switchTitle}:</span>
              <ul className="space-y-1">
                {usableOutlets.map((o) => (
                  <li key={o.id} className="text-xs text-on-surface-variant flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                    <span>{o.name}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-2">
            <Button variant="outline" size="sm" onClick={() => setOverAllowanceBody(null)}>
              {p.overAllowanceModal.close}
            </Button>
            <Button
              size="sm"
              onClick={() => {
                setOverAllowanceBody(null)
                navigate('/subscription')
              }}
            >
              {p.overAllowanceModal.managePlan}
            </Button>
          </div>
        </div>
      </Modal>

      <OutletSwitcherModal isOpen={switcherOpen} onClose={() => setSwitcherOpen(false)} />
    </div>
  )
}

export default OutletsPage
