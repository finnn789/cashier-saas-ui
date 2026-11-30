import type { MerchantOutlet } from '@/types/outlet'

export type OutletStatus = 'ACTIVE' | 'OVER_LIMIT' | 'INACTIVE'

/** Nonaktif -> INACTIVE; aktif tapi di luar jatah paket (usable=false) -> OVER_LIMIT. */
export function outletStatus(outlet: Pick<MerchantOutlet, 'active' | 'usable'>): OutletStatus {
  if (!outlet.active) return 'INACTIVE'
  return outlet.usable ? 'ACTIVE' : 'OVER_LIMIT'
}

/** Backend menerima IANA ZoneId; labelKey menunjuk ke t.outletsPage.timezones. */
export const TIMEZONES = [
  { id: 'Asia/Jakarta', code: 'WIB', labelKey: 'wib' },
  { id: 'Asia/Makassar', code: 'WITA', labelKey: 'wita' },
  { id: 'Asia/Jayapura', code: 'WIT', labelKey: 'wit' },
] as const

export const DEFAULT_TIMEZONE = TIMEZONES[0].id

export function timezoneCode(zoneId: string): string {
  return TIMEZONES.find((tz) => tz.id === zoneId)?.code ?? zoneId
}

// Mirror batas panjang backend (MerchantOutletRequest).
export const OUTLET_NAME_MAX = 120
export const OUTLET_ADDRESS_MAX = 255
export const OUTLET_PHONE_MAX = 32
