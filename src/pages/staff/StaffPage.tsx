import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AlertCircle, KeyRound, Lock, UserPlus } from 'lucide-react'
import { useLocale } from '@/context/LocaleContext'
import { useToast } from '@/components/notification'
import { Modal } from '@/components/common/Modal'
import { Button } from '@/components/common/Button'
import { LoadingSpinner } from '@/components/feedback/LoadingSpinner'
import { EmptyState } from '@/components/feedback/EmptyState'
import { getErrorMessage } from '@/api/client'
import { isApiErrorResponse } from '@/api/response'
import { useResetStaffPasswordMutation, useSetStaffActiveMutation, useStaffQuery } from '@/api/staff.api'
import type { StaffMember } from '@/types/staff'
import { formatDate } from '@/utils/formatDate'
import { cn } from '@/utils/cn'
import { CopyField } from './components/CopyField'
import { InviteModal } from './components/InviteModal'

const isPlanRequired = (e: unknown) => isApiErrorResponse(e) && e.status === 402

export const StaffPage: React.FC = () => {
  const { t, locale } = useLocale()
  const navigate = useNavigate()
  const toast = useToast()
  const p = t.staffPage

  const { data, isLoading, isError, error, refetch } = useStaffQuery()
  const setActive = useSetStaffActiveMutation()
  const resetPassword = useResetStaffPasswordMutation()

  const [inviteOpen, setInviteOpen] = useState(false)
  const [planBlocked, setPlanBlocked] = useState(false)
  const [confirm, setConfirm] = useState<{ kind: 'deactivate' | 'reset'; member: StaffMember } | null>(null)
  const [confirmError, setConfirmError] = useState<string | null>(null)
  // Kata sandi sementara hanya di state ini, hilang saat modal ditutup.
  const [tempPassword, setTempPassword] = useState<{ name: string; value: string } | null>(null)

  const upgradeNeeded = planBlocked || (isError && isPlanRequired(error))
  const members = data ?? []
  const isConfirmPending = setActive.isPending || resetPassword.isPending

  const handleConfirm = async () => {
    if (!confirm) return
    const { kind, member } = confirm
    try {
      if (kind === 'deactivate') {
        await setActive.mutateAsync({ userId: member.userId, active: false })
        toast.success(p.title, p.toast.deactivated.replace('{name}', member.fullName))
      } else {
        const res = await resetPassword.mutateAsync(member.userId)
        setTempPassword({ name: member.fullName, value: res.temporaryPassword })
      }
      setConfirm(null)
    } catch (e) {
      if (isPlanRequired(e)) {
        setConfirm(null)
        setPlanBlocked(true)
      } else {
        setConfirmError(getErrorMessage(e))
      }
    }
  }

  const handleReactivate = async (member: StaffMember) => {
    try {
      await setActive.mutateAsync({ userId: member.userId, active: true })
      toast.success(p.title, p.toast.reactivated.replace('{name}', member.fullName))
    } catch (e) {
      if (isPlanRequired(e)) setPlanBlocked(true)
      else toast.error(p.title, getErrorMessage(e))
    }
  }

  const openConfirm = (kind: 'deactivate' | 'reset', member: StaffMember) => {
    setConfirmError(null)
    setConfirm({ kind, member })
  }

  return (
    <div className="space-y-6 max-w-[1400px] mx-auto pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-on-surface">{p.title}</h1>
          <p className="text-sm text-on-surface-variant mt-1">{p.subtitle}</p>
        </div>
        <Button
          onClick={() => setInviteOpen(true)}
          disabled={upgradeNeeded}
          leftIcon={<UserPlus className="w-4 h-4" aria-hidden="true" />}
          className="self-start sm:self-auto"
        >
          {p.invite.open}
        </Button>
      </div>

      {upgradeNeeded && (
        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Lock className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <h3 className="text-sm font-bold text-on-surface">{p.upgrade.title}</h3>
              <p className="text-xs md:text-sm text-on-surface-variant leading-relaxed mt-1">{p.upgrade.body}</p>
            </div>
          </div>
          <Button size="sm" onClick={() => navigate('/subscription')} className="shrink-0 self-start md:self-auto">
            {p.upgrade.cta}
          </Button>
        </div>
      )}

      {isLoading && <LoadingSpinner variant="minimal" />}

      {isError && !upgradeNeeded && (
        <div role="alert" className="rounded-2xl border border-error/20 bg-error-container/20 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-sm text-on-surface">
            {p.loadError} {getErrorMessage(error)}
          </p>
          <Button variant="outline" size="sm" onClick={() => void refetch()} className="self-start sm:self-auto">
            {p.retry}
          </Button>
        </div>
      )}

      {data &&
        (members.length === 0 ? (
          <EmptyState
            title={p.emptyTitle}
            description={p.emptyDesc}
            actionLabel={p.invite.open}
            onAction={() => setInviteOpen(true)}
          />
        ) : (
          <div className="rounded-2xl border border-outline-variant/40 bg-surface-container-low overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-surface-container border-b border-outline-variant/30 text-[11px] font-bold text-on-surface-variant uppercase tracking-wider">
                  <tr>
                    <th className="py-3.5 px-4 sm:px-6">{p.table.name}</th>
                    <th className="py-3.5 px-4">{p.table.contact}</th>
                    <th className="py-3.5 px-4">{p.table.joined}</th>
                    <th className="py-3.5 px-4">{p.table.status}</th>
                    <th className="py-3.5 px-4 sm:px-6 text-right">{p.table.actions}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/20">
                  {members.map((member) => (
                    <tr key={member.userId} className="hover:bg-surface-container/50 transition-colors">
                      <td className="py-4 px-4 sm:px-6 font-semibold text-on-surface">{member.fullName}</td>
                      <td className="py-4 px-4 text-xs text-on-surface-variant">
                        <div className="truncate">{member.email}</div>
                        {member.phoneNumber && <div className="truncate mt-0.5">{member.phoneNumber}</div>}
                      </td>
                      <td className="py-4 px-4 text-xs text-on-surface-variant">{formatDate(member.joinedAt, locale, false)}</td>
                      <td className="py-4 px-4">
                        <span
                          className={cn(
                            'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border',
                            member.active
                              ? 'bg-primary/10 text-primary border-primary/20'
                              : 'bg-surface-container text-on-surface-variant border-outline-variant/30',
                          )}
                        >
                          {member.active ? p.table.statusActive : p.table.statusInactive}
                        </span>
                      </td>
                      <td className="py-4 px-4 sm:px-6 text-right">
                        <div className="flex items-center justify-end gap-2 flex-wrap">
                          <Button variant="outline" size="sm" onClick={() => openConfirm('reset', member)}>
                            {p.table.resetPassword}
                          </Button>
                          {member.active ? (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => openConfirm('deactivate', member)}
                              className="text-error hover:text-error"
                            >
                              {p.table.deactivate}
                            </Button>
                          ) : (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => void handleReactivate(member)}
                              isLoading={setActive.isPending && setActive.variables?.userId === member.userId}
                              disabled={setActive.isPending}
                            >
                              {p.table.reactivate}
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))}

      {inviteOpen && (
        <InviteModal
          onClose={() => setInviteOpen(false)}
          onPlanRequired={() => {
            setInviteOpen(false)
            setPlanBlocked(true)
          }}
        />
      )}

      {/* Konfirmasi nonaktifkan / reset kata sandi */}
      <Modal
        isOpen={confirm !== null}
        onClose={() => !isConfirmPending && setConfirm(null)}
        title={(confirm?.kind === 'reset' ? p.resetModal.title : p.deactivateModal.title).replace('{name}', confirm?.member.fullName ?? '')}
        icon={<AlertCircle className="w-6 h-6 text-error" aria-hidden="true" />}
      >
        <div className="space-y-4">
          {confirmError ? (
            <div role="alert" className="p-3.5 rounded-xl bg-error-container/20 border border-error/20 text-xs text-on-surface leading-relaxed">
              {confirmError}
            </div>
          ) : (
            <p className="text-xs md:text-sm text-on-surface-variant leading-relaxed">
              {confirm?.kind === 'reset' ? p.resetModal.body : p.deactivateModal.body}
            </p>
          )}
          <div className="flex items-center justify-end gap-3 pt-2">
            <Button variant="outline" size="sm" onClick={() => setConfirm(null)} disabled={isConfirmPending}>
              {confirmError ? p.close : p.cancel}
            </Button>
            {!confirmError && (
              <Button
                variant={confirm?.kind === 'reset' ? 'primary' : 'danger'}
                size="sm"
                onClick={() => void handleConfirm()}
                isLoading={isConfirmPending}
              >
                {confirm?.kind === 'reset' ? p.resetModal.confirm : p.deactivateModal.confirm}
              </Button>
            )}
          </div>
        </div>
      </Modal>

      {/* Kata sandi sementara: tampil sekali */}
      <Modal
        isOpen={tempPassword !== null}
        onClose={() => setTempPassword(null)}
        title={p.resetModal.resultTitle.replace('{name}', tempPassword?.name ?? '')}
        icon={<KeyRound className="w-6 h-6 text-primary" aria-hidden="true" />}
      >
        <div className="space-y-4">
          <p className="text-xs md:text-sm text-on-surface-variant leading-relaxed">{p.resetModal.resultBody}</p>
          <CopyField label={p.resetModal.passwordLabel} value={tempPassword?.value ?? ''} />
          <div className="flex justify-end pt-2">
            <Button size="sm" onClick={() => setTempPassword(null)}>
              {p.close}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}

export default StaffPage
