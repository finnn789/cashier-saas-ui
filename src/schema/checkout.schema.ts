import { z } from 'zod'

export const checkoutSchema = z.object({
  paymentMethod: z.enum(['CASH', 'QRIS', 'DEBIT', 'CREDIT_CARD']),
  customerName: z.string().optional(),
  tableNumber: z.string().optional(),
  cashReceived: z.coerce.number().optional(),
})

export type CheckoutFormValues = z.infer<typeof checkoutSchema>
