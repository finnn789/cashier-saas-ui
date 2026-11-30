/** Item dari GET /api/v1/merchant/outlets (MerchantOutletResponse). `usable` = active DAN dalam jatah. */
export interface MerchantOutlet {
  id: string
  name: string
  timeZone: string
  address: string | null
  phoneNumber: string | null
  active: boolean
  usable: boolean
}

/** Response GET /api/v1/merchant/outlets. BigDecimal backend bisa berupa number atau string. */
export interface MerchantOutletList {
  outlets: MerchantOutlet[]
  allowedOutlets: number
  activeOutlets: number
  extraOutletPrice: number | string
}

/** Response POST /merchant/outlets/{targetOutletId}/catalog/copy (FnbCatalogCopyResponse). */
export interface CatalogCopyResult {
  categoriesCreated: number
  categoriesReused: number
  products: number
  optionGroups: number
  options: number
  inventoryItems: number
  recipeLines: number
  recipeLinesSkipped: number
}

/** Body POST /merchant/outlets dan PUT /merchant/outlets/{outletId}. */
export interface OutletRequest {
  name: string
  timeZone: string
  address?: string
  phoneNumber?: string
}
