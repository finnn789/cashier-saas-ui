import React, { useId, useState } from 'react'
import { Info } from 'lucide-react'
import { Modal } from '@/components/common/Modal'
import { Button } from '@/components/common/Button'
import { useLocale } from '@/context/LocaleContext'
import type { MerchantOutlet, OutletRequest } from '@/types/outlet'
import {
  DEFAULT_TIMEZONE,
  OUTLET_ADDRESS_MAX,
  OUTLET_NAME_MAX,
  OUTLET_PHONE_MAX,
  TIMEZONES,
} from '../outletStatus'

interface OutletFormModalProps {
  /** Outlet yang diubah; null = tambah outlet baru. */
  outlet: MerchantOutlet | null
  isPending: boolean
  error: string | null
  onClose: () => void
  onSubmit: (request: OutletRequest) => void
}

const FIELD_CLASS =
  'w-full px-3 py-2.5 rounded-xl bg-surface-container border border-outline-variant/40 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/40'

/** Dipasang hanya saat form dibuka (state awal dibaca dari `outlet`). */
export const OutletFormModal: React.FC<OutletFormModalProps> = ({ outlet, isPending, error, onClose, onSubmit }) => {
  const { t } = useLocale()
  const d = t.outletsPage.drawer
  const formId = useId()
  const [name, setName] = useState(outlet?.name ?? '')
  const [address, setAddress] = useState(outlet?.address ?? '')
  const [phoneNumber, setPhoneNumber] = useState(outlet?.phoneNumber ?? '')
  const [timeZone, setTimeZone] = useState(outlet?.timeZone ?? DEFAULT_TIMEZONE)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    onSubmit({ name: name.trim(), timeZone, address: address.trim(), phoneNumber: phoneNumber.trim() })
  }

  return (
    <Modal isOpen onClose={() => !isPending && onClose()} title={outlet ? d.titleEdit : d.titleAdd} maxWidth="lg">
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div role="alert" className="p-3 rounded-xl bg-error-container/30 border border-error/20 text-xs text-on-surface leading-relaxed">
            {error}
          </div>
        )}

        <div className="space-y-1.5">
          <label htmlFor={`${formId}-name`} className="text-xs font-bold text-on-surface">{d.nameLabel}</label>
          <input
            id={`${formId}-name`}
            type="text"
            required
            maxLength={OUTLET_NAME_MAX}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={d.namePlaceholder}
            className={FIELD_CLASS}
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor={`${formId}-address`} className="text-xs font-bold text-on-surface">{d.addressLabel}</label>
          <textarea
            id={`${formId}-address`}
            rows={3}
            maxLength={OUTLET_ADDRESS_MAX}
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder={d.addressPlaceholder}
            className={`${FIELD_CLASS} resize-none`}
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor={`${formId}-phone`} className="text-xs font-bold text-on-surface">{d.phoneLabel}</label>
          <input
            id={`${formId}-phone`}
            type="tel"
            maxLength={OUTLET_PHONE_MAX}
            value={phoneNumber}
            onChange={(e) => setPhoneNumber(e.target.value)}
            placeholder={d.phonePlaceholder}
            className={FIELD_CLASS}
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor={`${formId}-tz`} className="text-xs font-bold text-on-surface">{d.timezoneLabel}</label>
          <select
            id={`${formId}-tz`}
            value={timeZone}
            onChange={(e) => setTimeZone(e.target.value)}
            className={`${FIELD_CLASS} cursor-pointer`}
          >
            {TIMEZONES.map((tz) => (
              <option key={tz.id} value={tz.id}>{t.outletsPage.timezones[tz.labelKey]}</option>
            ))}
            {/* Zona dari server di luar daftar WIB/WITA/WIT tetap dipertahankan saat edit. */}
            {!TIMEZONES.some((tz) => tz.id === timeZone) && <option value={timeZone}>{timeZone}</option>}
          </select>
        </div>

        {!outlet && (
          <div className="rounded-xl border border-outline-variant/30 bg-surface-container-low p-3.5 text-xs text-on-surface-variant leading-relaxed flex items-start gap-2.5">
            <Info className="w-4 h-4 text-primary shrink-0 mt-0.5" aria-hidden="true" />
            <span>{d.catalogNote}</span>
          </div>
        )}

        <div className="flex items-center justify-end gap-3 pt-2">
          <Button type="button" variant="outline" size="sm" onClick={onClose} disabled={isPending}>
            {d.cancel}
          </Button>
          <Button type="submit" size="sm" isLoading={isPending}>
            {isPending ? d.saving : d.save}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
