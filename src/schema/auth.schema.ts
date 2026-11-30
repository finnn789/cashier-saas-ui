import { z } from 'zod'
import type { FieldValues, Path, UseFormSetError } from 'react-hook-form'
import { extractValidationErrors } from '@/api/response'
import type { TranslationDictionary } from '@/language'

// Pesan validasi diambil dari t.validation supaya ikut ganti bahasa (id/en).
type V = TranslationDictionary['validation']
const maxMsg = (v: V, max: number) => v.maxChars.replace('{max}', String(max))

export const createLoginSchema = (v: V) =>
  z.object({
    email: z.email(v.emailInvalid),
    password: z.string().min(1, v.passwordRequired),
  })

export type LoginFormValues = z.infer<ReturnType<typeof createLoginSchema>>

export const createRegisterSchema = (v: V) =>
  z
    .object({
      fullName: z.string().trim().min(1, v.fullNameRequired).max(160, maxMsg(v, 160)),
      email: z.email(v.emailInvalid).max(254, maxMsg(v, 254)),
      phoneNumber: z.string().trim().min(1, v.phoneRequired).max(32, maxMsg(v, 32)),
      password: z
        .string()
        .min(8, v.passwordMin.replace('{min}', '8'))
        .max(72, v.passwordMax.replace('{max}', '72')),
      confirmPassword: z.string().min(1, v.confirmPasswordRequired),
      // Client-only: tidak dikirim ke backend
      termsCheckbox: z.boolean().refine((val) => val, { message: v.termsRequired }),
    })
    .refine((data) => data.password === data.confirmPassword, {
      message: v.passwordMismatch,
      path: ['confirmPassword'],
    })

export type RegisterFormValues = z.infer<ReturnType<typeof createRegisterSchema>>

export const TIME_ZONES = ['Asia/Jakarta', 'Asia/Makassar', 'Asia/Jayapura'] as const

export const createBusinessProfileSchema = (v: V) =>
  z.object({
    businessName: z.string().trim().min(1, v.businessNameRequired).max(120, maxMsg(v, 120)),
    outletName: z.string().trim().min(1, v.outletNameRequired).max(120, maxMsg(v, 120)),
    address: z.string().trim().min(1, v.addressRequired).max(255, maxMsg(v, 255)),
    phoneNumber: z.string().trim().max(32, maxMsg(v, 32)),
    timeZone: z.enum(TIME_ZONES),
  })

export type BusinessProfileFormValues = z.infer<ReturnType<typeof createBusinessProfileSchema>>

/**
 * Petakan validationErrors dari backend ke field react-hook-form.
 * Mengembalikan true bila minimal satu field berhasil dipetakan.
 */
export function applyServerFieldErrors<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  fields: readonly Path<T>[],
): boolean {
  const serverErrors = extractValidationErrors(error)
  let applied = false
  for (const field of fields) {
    const message = serverErrors[field]
    if (message) {
      setError(field, { type: 'server', message })
      applied = true
    }
  }
  return applied
}
