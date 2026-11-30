import React, { useRef, useState } from 'react'
import { ImagePlus, Loader2, Trash2 } from 'lucide-react'
import { useUploadImage } from '@/api/media.api'
import { getErrorMessage } from '@/api/client'
import { Button } from '@/components/common/Button'
import { useLocale } from '@/context/LocaleContext'

const MAX_BYTES = 2 * 1024 * 1024
const MAX_SIDE = 1024
const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp']

/** Perkecil di browser ke WebP; kembali ke file asli jika gagal atau hasilnya lebih besar. */
async function compress(file: File): Promise<Blob> {
  try {
    const bitmap = await createImageBitmap(file)
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(bitmap.width * scale)
    canvas.height = Math.round(bitmap.height * scale)
    canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    bitmap.close()
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', 0.8))
    // toBlob jatuh ke PNG jika WebP tidak didukung; hanya terima bila benar-benar WebP dan lebih kecil.
    return blob && blob.type === 'image/webp' && blob.size < file.size ? blob : file
  } catch {
    return file
  }
}

interface Props {
  value?: string
  onChange: (url: string) => void
  label: string
  hint?: string
}

export const ImageUploadField: React.FC<Props> = ({ value, onChange, label, hint }) => {
  const { t } = useLocale()
  const m = t.common.imageUpload
  const inputRef = useRef<HTMLInputElement>(null)
  const [error, setError] = useState<string | null>(null)
  const upload = useUploadImage()

  const onFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setError(null)
    if (!ACCEPTED.includes(file.type)) {
      setError(m.wrongType)
      return
    }
    const blob = await compress(file)
    if (blob.size > MAX_BYTES) {
      setError(m.tooLarge)
      return
    }
    upload.mutate(blob, {
      onSuccess: onChange,
      onError: (err) => setError(getErrorMessage(err)),
    })
  }

  return (
    <div className="space-y-1.5">
      <span className="block text-xs font-semibold text-on-surface">{label}</span>
      <div className="flex items-center gap-3">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-outline-variant bg-surface-container-low text-on-surface-variant">
          {upload.isPending ? (
            <Loader2 className="h-5 w-5 animate-spin" aria-label={m.uploading} />
          ) : value ? (
            <img src={value} alt={label} className="h-full w-full object-cover" />
          ) : (
            <ImagePlus className="h-5 w-5" aria-hidden="true" />
          )}
        </div>
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          aria-label={label}
          onChange={onFile}
          className="sr-only"
        />
        <Button type="button" variant="secondary" disabled={upload.isPending} onClick={() => inputRef.current?.click()}>
          {upload.isPending ? m.uploading : value ? m.replace : m.choose}
        </Button>
        {value && (
          <button
            type="button"
            onClick={() => onChange('')}
            disabled={upload.isPending}
            aria-label={m.remove}
            className="cursor-pointer rounded-xl p-2 text-on-surface-variant hover:bg-surface-container hover:text-error"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        )}
      </div>
      {hint && <p className="text-xs text-on-surface-variant">{hint}</p>}
      {error && (
        <p role="alert" className="text-xs text-error">
          {error}
        </p>
      )}
    </div>
  )
}
