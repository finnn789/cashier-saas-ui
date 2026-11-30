import React from 'react'
import { UserPlus } from 'lucide-react'
import { Modal } from '@/components/common/Modal'
import { Button } from '@/components/common/Button'
import { Input } from '@/components/common/Input'
import { useLocale } from '@/context/LocaleContext'
import { getErrorMessage } from '@/api/client'
import { isApiErrorResponse } from '@/api/response'
import { useCreateInvitationMutation } from '@/api/staff.api'
import { formatDate } from '@/utils/formatDate'
import { CopyField } from './CopyField'

interface InviteModalProps {
  onClose: () => void
  onPlanRequired: () => void
}

// Render hanya saat dibuka (parent memakai kondisi), jadi state form/hasil selalu segar.
export const InviteModal: React.FC<InviteModalProps> = ({ onClose, onPlanRequired }) => {
  const { t, locale } = useLocale()
  const p = t.staffPage.invite
  const [email, setEmail] = React.useState('')
  const mutation = useCreateInvitationMutation()
  const result = mutation.data

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    mutation.mutate(email.trim(), {
      onError: (error) => {
        if (isApiErrorResponse(error) && error.status === 402) onPlanRequired()
      },
    })
  }

  return (
    <Modal isOpen onClose={onClose} title={p.title} icon={<UserPlus className="w-6 h-6 text-primary" aria-hidden="true" />}>
      {result ? (
        <div className="space-y-4">
          <p className="text-xs md:text-sm text-on-surface-variant leading-relaxed">
            {p.resultBody.replace('{email}', result.email)}
          </p>
          <CopyField label={p.codeLabel} value={result.code} />
          <p className="text-xs text-on-surface-variant">
            {p.expires.replace('{time}', formatDate(result.expiresAt, locale))}
          </p>
          <div className="flex justify-end pt-2">
            <Button size="sm" onClick={onClose}>
              {p.done}
            </Button>
          </div>
        </div>
      ) : (
        <form className="space-y-4" onSubmit={submit}>
          <p className="text-xs md:text-sm text-on-surface-variant leading-relaxed">{p.body}</p>
          {mutation.isError && (
            <div role="alert" className="p-3.5 rounded-xl bg-error-container/20 border border-error/20 text-xs text-on-surface">
              {getErrorMessage(mutation.error)}
            </div>
          )}
          <Input
            id="invite-email"
            type="email"
            label={p.emailLabel}
            placeholder={p.emailPlaceholder}
            required
            maxLength={320}
            autoComplete="off"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
          <div className="flex items-center justify-end gap-3 pt-2">
            <Button type="button" variant="outline" size="sm" onClick={onClose} disabled={mutation.isPending}>
              {p.cancel}
            </Button>
            <Button type="submit" size="sm" isLoading={mutation.isPending} disabled={!email.trim()}>
              {p.submit}
            </Button>
          </div>
        </form>
      )}
    </Modal>
  )
}
