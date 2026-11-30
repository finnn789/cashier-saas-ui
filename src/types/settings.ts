// Respons backend NON_NULL: field kosong tidak dikirim (berarti null).
export interface BusinessSettings {
  outletId?: string
  businessName: string
  logoUrl?: string | null
  currency: string
  address?: string | null
  phoneNumber?: string | null
  taxRate: number
  serviceChargeRate: number
  outletName: string
  outletAddress?: string | null
  outletPhoneNumber?: string | null
  timeZone: string
  receiptFooter?: string | null
  targetMarginPct?: number | null
  cashierMaxDiscountPct?: number | null
}

// PUT = ganti penuh; field opsional yang dikosongkan tidak dikirim.
export type BusinessSettingsRequest = Omit<BusinessSettings, 'outletId'>
