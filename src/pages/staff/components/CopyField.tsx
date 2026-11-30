import React from 'react'
import { Check, Copy } from 'lucide-react'
import { Button } from '@/components/common/Button'
import { useLocale } from '@/context/LocaleContext'

interface CopyFieldProps {
  label: string
  value: string
}

/** Nilai rahasia (kode undangan, kata sandi sementara) hanya di state komponen; tidak disimpan. */
export const CopyField: React.FC<CopyFieldProps> = ({ label, value }) => {
  const { t } = useLocale()
  const [copied, setCopied] = React.useState(false)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="space-y-1.5">
      <span className="block text-xs font-semibold text-on-surface">{label}</span>
      <div className="flex items-center gap-2">
        <code className="min-w-0 flex-1 break-all rounded-xl border border-outline-variant bg-surface-container-low px-3.5 py-2.5 text-sm text-on-surface select-all">
          {value}
        </code>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => void copy()}
          leftIcon={copied ? <Check className="w-4 h-4" aria-hidden="true" /> : <Copy className="w-4 h-4" aria-hidden="true" />}
        >
          {copied ? t.staffPage.copied : t.staffPage.copy}
        </Button>
      </div>
    </div>
  )
}
