import React from 'react'
import { Button } from '@/components/common/Button'
import { ImageUploadField } from '@/components/common/ImageUploadField'
import { Input } from '@/components/common/Input'
import { useLocale } from '@/context/LocaleContext'
import { useToast } from '@/components/notification'
import { getErrorMessage } from '@/api/client'
import { useUpdateBusinessSettingsMutation } from '@/api/settings.api'
import type { BusinessSettings, BusinessSettingsRequest } from '@/types/settings'

type FieldKey = keyof BusinessSettingsRequest

interface FieldDef {
  key: FieldKey
  required?: boolean
  maxLength?: number
  number?: { min: number; max: number }
  type?: 'url'
}

const FIELDS: ReadonlyArray<FieldDef> = [
  { key: 'businessName', required: true, maxLength: 120 },
  { key: 'logoUrl', maxLength: 512, type: 'url' },
  { key: 'currency', required: true, maxLength: 3 },
  { key: 'address', maxLength: 255 },
  { key: 'phoneNumber', maxLength: 32 },
  { key: 'outletName', required: true, maxLength: 120 },
  { key: 'outletAddress', maxLength: 255 },
  { key: 'outletPhoneNumber', maxLength: 32 },
  { key: 'timeZone', required: true, maxLength: 64 },
  { key: 'taxRate', required: true, number: { min: 0, max: 100 } },
  { key: 'serviceChargeRate', required: true, number: { min: 0, max: 100 } },
  { key: 'targetMarginPct', number: { min: 0, max: 99.99 } },
  { key: 'cashierMaxDiscountPct', number: { min: 0, max: 100 } },
  { key: 'receiptFooter', maxLength: 200 },
]

type FormValues = Record<FieldKey, string>

const toRequest = (v: FormValues): BusinessSettingsRequest => {
  const text = (k: FieldKey) => v[k].trim() || undefined
  return {
    businessName: v.businessName.trim(),
    logoUrl: text('logoUrl'),
    currency: v.currency.trim().toUpperCase(),
    address: text('address'),
    phoneNumber: text('phoneNumber'),
    taxRate: Number(v.taxRate),
    serviceChargeRate: Number(v.serviceChargeRate),
    outletName: v.outletName.trim(),
    outletAddress: text('outletAddress'),
    outletPhoneNumber: text('outletPhoneNumber'),
    timeZone: v.timeZone.trim(),
    receiptFooter: text('receiptFooter'),
    targetMarginPct: v.targetMarginPct.trim() === '' ? undefined : Number(v.targetMarginPct),
    cashierMaxDiscountPct: v.cashierMaxDiscountPct.trim() === '' ? undefined : Number(v.cashierMaxDiscountPct),
  }
}

export const SettingsForm: React.FC<{ settings: BusinessSettings }> = ({ settings }) => {
  const { t } = useLocale()
  const toast = useToast()
  const p = t.settingsPage
  const mutation = useUpdateBusinessSettingsMutation()
  const [values, setValues] = React.useState<FormValues>(
    () => Object.fromEntries(FIELDS.map(({ key }) => [key, String(settings[key] ?? '')])) as FormValues,
  )

  return (
    <form
      className="space-y-5 rounded-2xl border border-outline-variant/40 bg-surface-container-low p-5 shadow-xs"
      onSubmit={(event) => {
        event.preventDefault()
        mutation.mutate(toRequest(values), { onSuccess: () => toast.success(p.title, p.saved) })
      }}
    >
      {mutation.isError && (
        <div role="alert" className="p-3.5 rounded-xl bg-error-container/20 border border-error/20 text-xs text-on-surface">
          {getErrorMessage(mutation.error)}
        </div>
      )}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <ImageUploadField
          value={values.logoUrl}
          onChange={(url) => setValues((prev) => ({ ...prev, logoUrl: url }))}
          label={t.profile.receiptLogoLabel}
          hint={t.profile.logoUploadAlert}
        />
        {FIELDS.filter(({ key }) => key !== 'logoUrl').map(({ key, required, maxLength, number, type }) => (
          <Input
            key={key}
            id={`settings-${key}`}
            label={p.fields[key]}
            helperText={p.hints[key as keyof typeof p.hints]}
            required={required}
            maxLength={maxLength}
            type={number ? 'number' : type}
            step={number ? '0.01' : undefined}
            min={number?.min}
            max={number?.max}
            value={values[key]}
            onChange={(event) => setValues((prev) => ({ ...prev, [key]: event.target.value }))}
          />
        ))}
      </div>
      <div className="flex justify-end">
        <Button type="submit" isLoading={mutation.isPending}>
          {p.save}
        </Button>
      </div>
    </form>
  )
}
