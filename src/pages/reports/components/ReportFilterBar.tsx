import React from 'react'
import { Download } from 'lucide-react'
import { Button } from '@/components/common/Button'
import { useLocale } from '@/context/LocaleContext'
import { cn } from '@/utils/cn'
import type { FnbBackendPaymentMethod } from '@/types/fnbOrder'
import type { RangePreset } from '../reportUtils'

export interface ReportFilterState {
  preset: RangePreset
  customStart: string
  customEnd: string
  method: '' | FnbBackendPaymentMethod
}

interface ReportFilterBarProps {
  value: ReportFilterState
  onChange: (patch: Partial<ReportFilterState>) => void
  onExport: () => void
  isExporting: boolean
}

const PRESETS: RangePreset[] = ['today', 'days7', 'days30', 'custom']
const INPUT_CLASS =
  'px-3 py-1.5 rounded-xl bg-surface-container border border-outline-variant/30 text-xs text-on-surface font-semibold focus:outline-none'

export const ReportFilterBar: React.FC<ReportFilterBarProps> = ({ value, onChange, onExport, isExporting }) => {
  const { t } = useLocale()
  const f = t.reportsPage.filters

  return (
    <div className="rounded-2xl border border-outline-variant/40 bg-surface-container-low p-4 shadow-xs flex flex-wrap items-end justify-between gap-3">
      <div className="flex flex-wrap items-end gap-2.5">
        <div className="inline-flex rounded-xl bg-surface-container p-1 border border-outline-variant/20" role="group" aria-label={f.dateRange}>
          {PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              aria-pressed={value.preset === preset}
              onClick={() => onChange({ preset })}
              className={cn(
                'px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer',
                value.preset === preset ? 'bg-primary text-on-primary' : 'text-on-surface-variant hover:text-on-surface',
              )}
            >
              {f.presets[preset]}
            </button>
          ))}
        </div>

        {value.preset === 'custom' && (
          <>
            <label className="flex flex-col gap-1 text-[11px] font-semibold text-on-surface-variant">
              {f.startDate}
              <input
                type="date"
                value={value.customStart}
                onChange={(e) => onChange({ customStart: e.target.value })}
                className={INPUT_CLASS}
              />
            </label>
            <label className="flex flex-col gap-1 text-[11px] font-semibold text-on-surface-variant">
              {f.endDate}
              <input
                type="date"
                value={value.customEnd}
                onChange={(e) => onChange({ customEnd: e.target.value })}
                className={INPUT_CLASS}
              />
            </label>
          </>
        )}

        <label className="flex flex-col gap-1 text-[11px] font-semibold text-on-surface-variant">
          {f.paymentMethod}
          <select
            value={value.method}
            onChange={(e) => onChange({ method: e.target.value as ReportFilterState['method'] })}
            className={cn(INPUT_CLASS, 'cursor-pointer')}
          >
            <option value="">{f.allMethods}</option>
            <option value="CASH">{f.methodCash}</option>
            <option value="MANUAL_NON_CASH">{f.methodManualNonCash}</option>
          </select>
        </label>
      </div>

      <Button
        variant="outline"
        size="sm"
        isLoading={isExporting}
        onClick={onExport}
        leftIcon={<Download className="w-4 h-4" aria-hidden="true" />}
        className="ml-auto"
      >
        {isExporting ? f.exporting : f.exportCsv}
      </Button>
    </div>
  )
}
