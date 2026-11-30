import type { BusinessSettings, BusinessSettingsRequest } from '@/types/settings'

let settings: BusinessSettings = {
  outletId: 'outlet_demo',
  businessName: 'Kedai Mbo',
  currency: 'IDR',
  address: 'Jl. Senopati No. 45, Jakarta Selatan',
  taxRate: 11,
  serviceChargeRate: 5,
  outletName: 'Cabang Senopati (Utama)',
  outletAddress: 'Jl. Senopati No. 45, Jakarta Selatan',
  timeZone: 'Asia/Jakarta',
  receiptFooter: 'Terima kasih sudah mampir!',
  targetMarginPct: 60,
  cashierMaxDiscountPct: 0,
}

export const mockSettingsAdapter = {
  get: (): BusinessSettings => ({ ...settings }),
  update: (request: BusinessSettingsRequest): BusinessSettings => {
    settings = { ...request, outletId: settings.outletId }
    return { ...settings }
  },
}
