import type { CatalogCopyResult, MerchantOutlet, MerchantOutletList, OutletRequest } from '@/types/outlet'
import { ApiConflictError, ApiErrorResponse } from '../response'

// ID selaras dengan mockAuthAdapter.getOutlets() agar pemindahan outlet tetap konsisten.
let outlets: Array<Omit<MerchantOutlet, 'usable'>> = [
  { id: 'outlet_demo', name: 'Cabang Senopati (Utama)', timeZone: 'Asia/Jakarta', address: 'Jl. Senopati No. 45, Jakarta Selatan', phoneNumber: null, active: true },
  { id: 'outlet_kemang', name: 'Cabang Kemang', timeZone: 'Asia/Jakarta', address: 'Jl. Kemang Raya No. 12, Jakarta Selatan', phoneNumber: '081234567890', active: true },
  { id: 'outlet_ubud', name: 'Cabang Ubud', timeZone: 'Asia/Makassar', address: null, phoneNumber: null, active: false },
]
const copiedTargets = new Set<string>()
const ALLOWED_OUTLETS = 2
const EXTRA_OUTLET_PRICE = 49000
const OVER_ALLOWANCE_MESSAGE = 'Outlet tambahan memerlukan add-on outlet (Rp49.000/outlet/bulan).'

const activeCount = () => outlets.filter((o) => o.active).length

function find(outletId: string) {
  const outlet = outlets.find((o) => o.id === outletId)
  if (!outlet) throw new ApiErrorResponse('Outlet tidak ditemukan', { status: 404 })
  return outlet
}

function assertNameFree(name: string, exceptId?: string) {
  if (outlets.some((o) => o.id !== exceptId && o.name.toLowerCase() === name.trim().toLowerCase())) {
    throw new ApiConflictError('Nama outlet sudah dipakai', { status: 409 })
  }
}

export const mockOutletAdapter = {
  list(): MerchantOutletList {
    let seen = 0
    return {
      outlets: outlets.map((o) => ({ ...o, usable: o.active && ++seen <= ALLOWED_OUTLETS })),
      allowedOutlets: ALLOWED_OUTLETS,
      activeOutlets: activeCount(),
      extraOutletPrice: EXTRA_OUTLET_PRICE,
    }
  },

  create(request: OutletRequest): MerchantOutlet {
    assertNameFree(request.name)
    if (activeCount() >= ALLOWED_OUTLETS) {
      throw new ApiErrorResponse(OVER_ALLOWANCE_MESSAGE, { status: 402 })
    }
    const created = {
      id: `outlet_${Date.now()}`,
      name: request.name.trim(),
      timeZone: request.timeZone,
      address: request.address || null,
      phoneNumber: request.phoneNumber || null,
      active: true,
    }
    outlets = [...outlets, created]
    return { ...created, usable: true }
  },

  update(outletId: string, request: OutletRequest): MerchantOutlet {
    const current = find(outletId)
    assertNameFree(request.name, outletId)
    const updated = {
      ...current,
      name: request.name.trim(),
      timeZone: request.timeZone,
      address: request.address || null,
      phoneNumber: request.phoneNumber || null,
    }
    outlets = outlets.map((o) => (o.id === outletId ? updated : o))
    return mockOutletAdapter.list().outlets.find((o) => o.id === outletId)!
  },

  // Katalog mock tidak per outlet; hanya validasi aturan server dan jaga idempotensi (salin kedua kali -> 409).
  copyCatalog(targetOutletId: string, sourceOutletId: string): CatalogCopyResult {
    if (targetOutletId === sourceOutletId) {
      throw new ApiErrorResponse('Outlet sumber dan tujuan harus berbeda.', { status: 400 })
    }
    find(sourceOutletId)
    const target = find(targetOutletId)
    if (!target.active) throw new ApiConflictError('Outlet tujuan tidak aktif.', { status: 409 })
    if (copiedTargets.has(targetOutletId)) {
      throw new ApiConflictError('Outlet tujuan sudah memiliki menu atau bahan.', { status: 409 })
    }
    copiedTargets.add(targetOutletId)
    return { categoriesCreated: 3, categoriesReused: 0, products: 12, optionGroups: 2, options: 6, inventoryItems: 8, recipeLines: 15, recipeLinesSkipped: 0 }
  },

  deactivate(outletId: string): void {
    const outlet = find(outletId)
    if (outlet.active && activeCount() <= 1) {
      throw new ApiConflictError('Outlet aktif terakhir tidak bisa dinonaktifkan', { status: 409 })
    }
    outlets = outlets.map((o) => (o.id === outletId ? { ...o, active: false } : o))
  },

  reactivate(outletId: string): void {
    const outlet = find(outletId)
    if (!outlet.active && activeCount() >= ALLOWED_OUTLETS) {
      throw new ApiErrorResponse(OVER_ALLOWANCE_MESSAGE, { status: 402 })
    }
    outlets = outlets.map((o) => (o.id === outletId ? { ...o, active: true } : o))
  },
}
