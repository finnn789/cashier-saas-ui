export type StockStatus = 'OK' | 'LOW' | 'OUT' | 'NEGATIVE'

export interface InventoryItem {
  id: string
  sku?: string // optional max 80
  name: string
  unit: string // free text max 30
  reorderLevel: number
  active: boolean
  quantityOnHand: number
  stockStatus: StockStatus
  /** Owner only. Backend does not provide costPerUnit or updatedAt. */
  averageUnitCost?: number
}

export interface CreateInventoryItemInput {
  sku?: string // max 80
  name: string // max 140
  unit: string // max 30
  reorderLevel: number
  initialQuantity?: number
}

export interface UpdateInventoryItemInput {
  sku?: string
  name?: string
  unit?: string
  reorderLevel?: number
}

export type MovementType = 'RESTOCK' | 'WASTE' | 'ADJUSTMENT' | 'SALE' | 'SALE_REVERSAL'

export interface StockMovement {
  id: string
  inventoryItemId: string
  inventoryItemName?: string
  unit?: string
  type: MovementType
  quantityDelta: number
  reason: string
  orderId?: string
  /** Instant UTC timestamp (ISO-8601 with Z) */
  occurredAt: string
  actorMembershipId?: string // UUID
  /** Pending backend addition (Section C): keep optional until backend ships it */
  actorName?: string
  unitCost?: number
  marginWarnings?: string[]
}

export interface RecordMovementInput {
  type: 'RESTOCK' | 'WASTE' | 'ADJUSTMENT'
  quantity: number
  reason: string
  idempotencyKey?: string
  unitCost?: number
}

export interface StockCountLineRequest {
  inventoryItemId: string
  countedQuantity: number
}

export interface StockCountRequest {
  idempotencyKey: string // 1..128 chars
  note?: string // max 500
  lines: StockCountLineRequest[] // max 200
}

export interface StockCountLineResponse {
  inventoryItemId: string
  name: string
  unit: string
  previousQuantity: number
  countedQuantity: number
  difference: number
  movementId: string
}

export interface StockCountResponse {
  stockCountId?: string // UUID header
  lines: StockCountLineResponse[]
}

export interface RecipeLine {
  inventoryItemId: string
  inventoryItemName?: string
  unit?: string
  quantityPerUnit: number
  /** Pending backend addition (Section C): keep optional until backend ships it */
  costEstimate?: number
}

export interface Recipe {
  lines: RecipeLine[]
}

/**
 * Backend OptionGroup has no nested options.
 * Load options via GET /cashier/outlets/{outletId}/fnb/option-groups/{groupId}/options.
 */
export interface OptionGroup {
  id: string
  productId?: string
  name: string
  required: boolean
  minimumSelections: number
  maximumSelections: number
  displayOrder: number
  /** Optional client-side aggregation cache only */
  options?: ProductOption[]
}

export interface FnbProductOptionGroupsRequest {
  groupIds: string[]
}

/**
 * Backend ProductOption has no inline recipe.
 * Use GET/PUT /merchant/outlets/{outletId}/fnb/options/{optionId}/recipe.
 */
export interface ProductOption {
  id: string
  optionGroupId: string
  name: string
  priceAdjustment: number
  available: boolean
  displayOrder: number
}

export interface CreateOptionGroupInput {
  name: string
  required: boolean
  minimumSelections: number
  maximumSelections: number
  displayOrder?: number
}

// Backend PUT is a full replace: always send every field.
export interface UpdateOptionGroupInput {
  name: string
  required: boolean
  minimumSelections: number
  maximumSelections: number
  displayOrder: number
}

export interface CreateOptionInput {
  name: string
  priceAdjustment: number
  available?: boolean
  displayOrder?: number
  priceChangeReason?: string
}

// Backend PUT is a full replace: always send every field (priceChangeReason only when the price changes).
export interface UpdateOptionInput {
  name: string
  priceAdjustment: number
  available: boolean
  displayOrder: number
  priceChangeReason?: string
}
