import React, { useState } from 'react'
import { Modal } from '@/components/common/Modal'
import { Button } from '@/components/common/Button'
import { Input } from '@/components/common/Input'
import { Select } from '@/components/common/Select'
import { useLocale } from '@/context/LocaleContext'
import { useToast } from '@/components/notification/useToast'
import { getErrorMessage } from '@/api/client'
import {
  usePlatformAiTopupMutation,
  usePlatformCancelInvoiceMutation,
  usePlatformEndPlanMutation,
  usePlatformGrantPlanMutation,
  usePlatformMarkPaidMutation,
  usePlatformReactivateMutation,
  usePlatformSuspendMutation,
} from '@/api/platform.api'
import { REASON_MAX, reasonValid } from '../platformUtils'

export type PlatformAction =
  | { kind: 'grant'; tenantId: string }
  | { kind: 'end'; tenantId: string; subscriptionId: string }
  | { kind: 'topup'; tenantId: string }
  | { kind: 'suspend'; tenantId: string }
  | { kind: 'reactivate'; tenantId: string }
  | { kind: 'markPaid'; invoiceId: string }
  | { kind: 'cancelInvoice'; invoiceId: string }

const inRange = (value: string, min: number, max: number) => {
  const n = Number(value)
  return value.trim() !== '' && Number.isInteger(n) && n >= min && n <= max
}

interface PlatformActionDialogProps {
  action: PlatformAction
  onClose: () => void
}

/** Dipasang hanya saat dialog terbuka, jadi isian selalu segar. Setiap tulis wajib beralasan (3..500 karakter). */
export const PlatformActionDialog: React.FC<PlatformActionDialogProps> = ({ action, onClose }) => {
  const { t } = useLocale()
  const toast = useToast()
  const a = t.platform.actions
  const copy = a[action.kind]
  const [planCode, setPlanCode] = useState<'PRO' | 'PREMIUM'>('PRO')
  const [months, setMonths] = useState('1')
  const [extraOutlets, setExtraOutlets] = useState('0')
  const [questions, setQuestions] = useState('100')
  const [reference, setReference] = useState('')
  const [reason, setReason] = useState('')

  const grant = usePlatformGrantPlanMutation()
  const end = usePlatformEndPlanMutation()
  const topup = usePlatformAiTopupMutation()
  const suspend = usePlatformSuspendMutation()
  const reactivate = usePlatformReactivateMutation()
  const markPaid = usePlatformMarkPaidMutation()
  const cancelInvoice = usePlatformCancelInvoiceMutation()
  const active = { grant, end, topup, suspend, reactivate, markPaid, cancelInvoice }[action.kind]

  const fieldsValid =
    action.kind === 'grant'
      ? inRange(months, 1, 24) && inRange(extraOutlets, 0, 20)
      : action.kind === 'topup'
        ? inRange(questions, 1, 1000)
        : action.kind === 'markPaid'
          ? reference.trim().length >= 1 && reference.trim().length <= 160
          : true
  const canSubmit = fieldsValid && reasonValid(reason)

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    if (!canSubmit) return
    const cleanReason = reason.trim()
    const options = {
      onSuccess: () => {
        toast.success(copy.title, a.done)
        onClose()
      },
    }
    switch (action.kind) {
      case 'grant':
        grant.mutate(
          {
            tenantId: action.tenantId,
            request: { planCode, months: Number(months), extraOutlets: Number(extraOutlets), reason: cleanReason },
          },
          options,
        )
        break
      case 'end':
        end.mutate({ tenantId: action.tenantId, subscriptionId: action.subscriptionId, reason: cleanReason }, options)
        break
      case 'topup':
        topup.mutate({ tenantId: action.tenantId, questions: Number(questions), reason: cleanReason }, options)
        break
      case 'suspend':
        suspend.mutate({ tenantId: action.tenantId, reason: cleanReason }, options)
        break
      case 'reactivate':
        reactivate.mutate({ tenantId: action.tenantId, reason: cleanReason }, options)
        break
      case 'markPaid':
        markPaid.mutate({ invoiceId: action.invoiceId, transferReference: reference.trim(), reason: cleanReason }, options)
        break
      case 'cancelInvoice':
        cancelInvoice.mutate({ invoiceId: action.invoiceId, reason: cleanReason }, options)
        break
    }
  }

  return (
    <Modal isOpen onClose={onClose} title={copy.title} description={copy.hint} maxWidth="md">
      <form onSubmit={submit} className="space-y-4">
        {action.kind === 'grant' && (
          <>
            <Select
              label={a.plan}
              value={planCode}
              onChange={(event) => setPlanCode(event.target.value as 'PRO' | 'PREMIUM')}
              options={[
                { label: t.platform.plans.PRO, value: 'PRO' },
                { label: t.platform.plans.PREMIUM, value: 'PREMIUM' },
              ]}
            />
            <Input label={a.months} type="number" min={1} max={24} value={months} onChange={(event) => setMonths(event.target.value)} />
            <Input
              label={a.extraOutlets}
              type="number"
              min={0}
              max={20}
              value={extraOutlets}
              onChange={(event) => setExtraOutlets(event.target.value)}
            />
          </>
        )}
        {action.kind === 'topup' && (
          <Input label={a.questions} type="number" min={1} max={1000} value={questions} onChange={(event) => setQuestions(event.target.value)} />
        )}
        {action.kind === 'markPaid' && (
          <Input label={a.reference} maxLength={160} value={reference} onChange={(event) => setReference(event.target.value)} />
        )}
        <div className="space-y-1.5">
          <label htmlFor="platform-reason" className="block text-xs font-semibold text-on-surface">
            {a.reason}
            <span className="ml-0.5 text-error">*</span>
          </label>
          <textarea
            id="platform-reason"
            rows={3}
            maxLength={REASON_MAX}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            className="block w-full rounded-xl border border-outline-variant bg-surface-container-low px-3.5 py-2.5 text-sm text-on-surface outline-none hover:border-outline focus:border-primary focus:bg-surface-card"
          />
          <p className="text-[11px] text-on-surface-variant">{a.reasonHint}</p>
        </div>

        {active.isError && (
          <p role="alert" className="text-sm text-error">
            {getErrorMessage(active.error)}
          </p>
        )}

        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            {a.cancel}
          </Button>
          <Button type="submit" variant={action.kind === 'suspend' || action.kind === 'cancelInvoice' || action.kind === 'end' ? 'danger' : 'primary'} disabled={!canSubmit} isLoading={active.isPending}>
            {copy.submit}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
