import { z } from 'zod'
import type { TranslationDictionary } from '@/language'

type FormPanelMessages = TranslationDictionary['products']['formPanel']

export interface CreateProductSchemaOptions {
  requireCategory?: boolean
}

export const productCategoryEnum = z
  .enum(['FOOD', 'BEVERAGE', 'SNACK', 'DESSERT', 'RETAIL'])
  .or(z.string())

export const createProductSchema = (
  messages: FormPanelMessages,
  options: CreateProductSchemaOptions = {},
) =>
  z.object({
    name: z
      .string()
      .trim()
      .min(1, messages.errNameRequired)
      .max(160, messages.errNameRequired),
    categoryId: options.requireCategory !== false
      ? z.string().trim().min(1, messages.errCategoryRequired)
      : z.string(),
    price: z
      .string()
      .trim()
      .refine(
        (val) => {
          const num = Number(val)
          return !isNaN(num) && num >= 0
        },
        { message: messages.errPriceInvalid },
      ),
    description: z.string().max(1000).optional().or(z.literal('')),
    isActive: z.boolean(),
  })

export type ProductFormValues = z.infer<ReturnType<typeof createProductSchema>>

/** Skema statis legacy untuk kompatibilitas */
export const productSchema = z.object({
  name: z.string().min(1).max(160),
  category: productCategoryEnum.optional(),
  categoryId: z.string().min(1),
  description: z.string().max(1000).optional(),
  price: z.number().min(0),
  displayOrder: z.number().int().min(1).optional(),
  imageUrl: z.string().url().optional().or(z.literal('')),
  isActive: z.boolean(),
})
