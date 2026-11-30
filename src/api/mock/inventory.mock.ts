import type {
  InventoryItem,
  CreateInventoryItemInput,
  UpdateInventoryItemInput,
  StockMovement,
  RecordMovementInput,
  Recipe,
  OptionGroup,
  ProductOption,
  CreateOptionGroupInput,
  UpdateOptionGroupInput,
  CreateOptionInput,
  UpdateOptionInput,
  StockStatus,
  StockCountRequest,
  StockCountResponse,
  StockCountLineResponse,
} from '@/types/inventory'

const STORAGE_KEYS = {
  ITEMS: 'cashier_saas_inventory_items_v2',
  MOVEMENTS: 'cashier_saas_inventory_movements_v2',
  RECIPES: 'cashier_saas_recipes_v2',
  OPTION_GROUPS: 'cashier_saas_option_groups_v2',
  PRODUCT_GROUP_IDS: 'cashier_saas_product_group_ids_v1',
}

export function computeStockStatus(quantity: number, reorderLevel: number): StockStatus {
  if (quantity < 0) return 'NEGATIVE'
  if (quantity === 0) return 'OUT'
  if (quantity <= reorderLevel) return 'LOW'
  return 'OK'
}

const INITIAL_INVENTORY_ITEMS: InventoryItem[] = [
  {
    id: 'ing_kopi',
    sku: 'ING-BEANS-01',
    name: 'Biji Kopi House Blend (Arabica-Robusta)',
    unit: 'g',
    reorderLevel: 500,
    active: true,
    quantityOnHand: 3500,
    stockStatus: 'OK',
    averageUnitCost: 25,
  },
  {
    id: 'ing_susu',
    sku: 'ING-MILK-01',
    name: 'Susu Segar UHT Full Cream',
    unit: 'ml',
    reorderLevel: 1000,
    active: true,
    quantityOnHand: 800,
    stockStatus: 'LOW',
    averageUnitCost: 18,
  },
  {
    id: 'ing_aren',
    sku: 'ING-AREN-01',
    name: 'Gula Aren Cair Organik',
    unit: 'ml',
    reorderLevel: 500,
    active: true,
    quantityOnHand: 1200,
    stockStatus: 'OK',
    averageUnitCost: 15,
  },
  {
    id: 'ing_oat',
    sku: 'ING-OAT-01',
    name: 'Oat Milk Barista Edition',
    unit: 'ml',
    reorderLevel: 500,
    active: true,
    quantityOnHand: -20,
    stockStatus: 'NEGATIVE',
    averageUnitCost: 35,
  },
  {
    id: 'ing_matcha',
    sku: 'ING-MATCHA-01',
    name: 'Bubuk Matcha Uji Premium',
    unit: 'g',
    reorderLevel: 200,
    active: true,
    quantityOnHand: 450,
    stockStatus: 'OK',
    averageUnitCost: 120,
  },
  {
    id: 'ing_boba',
    sku: 'ING-BOBA-01',
    name: 'Boba Brown Sugar Tapioka',
    unit: 'g',
    reorderLevel: 300,
    active: true,
    quantityOnHand: 0,
    stockStatus: 'OUT',
    averageUnitCost: 30,
  },
  {
    id: 'ing_croissant',
    sku: 'ING-CR-01',
    name: 'Croissant Butter Dough (Frozen)',
    unit: 'pcs',
    reorderLevel: 20,
    active: true,
    quantityOnHand: 45,
    stockStatus: 'OK',
    averageUnitCost: 8500,
  },
]

const INITIAL_MOVEMENTS: StockMovement[] = [
  {
    id: 'mov_init_1',
    inventoryItemId: 'ing_kopi',
    inventoryItemName: 'Biji Kopi House Blend (Arabica-Robusta)',
    unit: 'g',
    type: 'RESTOCK',
    quantityDelta: 3500,
    reason: 'Stok awal setup outlet',
    occurredAt: new Date(Date.now() - 5 * 86400000).toISOString(),
    actorName: 'Budi Santoso (Owner)',
  },
  {
    id: 'mov_init_2',
    inventoryItemId: 'ing_susu',
    inventoryItemName: 'Susu Segar UHT Full Cream',
    unit: 'ml',
    type: 'RESTOCK',
    quantityDelta: 2000,
    reason: 'Stok awal setup outlet',
    occurredAt: new Date(Date.now() - 5 * 86400000).toISOString(),
    actorName: 'Budi Santoso (Owner)',
  },
  {
    id: 'mov_init_3',
    inventoryItemId: 'ing_susu',
    inventoryItemName: 'Susu Segar UHT Full Cream',
    unit: 'ml',
    type: 'SALE',
    quantityDelta: -1200,
    reason: 'Penjualan Kopi Susu Kasir',
    orderId: 'ORD-8812',
    occurredAt: new Date(Date.now() - 1 * 86400000).toISOString(),
    actorName: 'Kasir Sesi Pagi',
  },
  {
    id: 'mov_init_4',
    inventoryItemId: 'ing_oat',
    inventoryItemName: 'Oat Milk Barista Edition',
    unit: 'ml',
    type: 'SALE',
    quantityDelta: -20,
    reason: 'Penjualan kasir melebihi stok fisik (minus allowed)',
    orderId: 'ORD-8820',
    occurredAt: new Date(Date.now() - 2 * 3600000).toISOString(),
    actorName: 'Kasir Sesi Pagi',
  },
  {
    id: 'mov_init_5',
    inventoryItemId: 'ing_boba',
    inventoryItemName: 'Boba Brown Sugar Tapioka',
    unit: 'g',
    type: 'WASTE',
    quantityDelta: -250,
    reason: 'Boba mengendap keras setelah 8 jam operasional',
    occurredAt: new Date(Date.now() - 12 * 3600000).toISOString(),
    actorName: 'Barista Sesi Sore',
  },
]

const INITIAL_RECIPES: Record<string, Recipe> = {
  // Product recipes: keyed by productId
  fnb_01: {
    lines: [
      {
        inventoryItemId: 'ing_croissant',
        inventoryItemName: 'Croissant Butter Dough (Frozen)',
        unit: 'pcs',
        quantityPerUnit: 1,
        costEstimate: 8500,
      },
    ],
  },
  fnb_02: {
    lines: [
      {
        inventoryItemId: 'ing_kopi',
        inventoryItemName: 'Biji Kopi House Blend (Arabica-Robusta)',
        unit: 'g',
        quantityPerUnit: 18,
        costEstimate: 450,
      },
      {
        inventoryItemId: 'ing_susu',
        inventoryItemName: 'Susu Segar UHT Full Cream',
        unit: 'ml',
        quantityPerUnit: 120,
        costEstimate: 2160,
      },
      {
        inventoryItemId: 'ing_aren',
        inventoryItemName: 'Gula Aren Cair Organik',
        unit: 'ml',
        quantityPerUnit: 20,
        costEstimate: 300,
      },
    ],
  },
  // Option recipe: keyed by optionId
  opt_addon_oat: {
    lines: [
      {
        inventoryItemId: 'ing_oat',
        inventoryItemName: 'Oat Milk Barista Edition',
        unit: 'ml',
        quantityPerUnit: 150,
        costEstimate: 5250,
      },
    ],
  },
  opt_addon_boba: {
    lines: [
      {
        inventoryItemId: 'ing_boba',
        inventoryItemName: 'Boba Brown Sugar Tapioka',
        unit: 'g',
        quantityPerUnit: 50,
        costEstimate: 1500,
      },
    ],
  },
  opt_addon_shot: {
    lines: [
      {
        inventoryItemId: 'ing_kopi',
        inventoryItemName: 'Biji Kopi House Blend (Arabica-Robusta)',
        unit: 'g',
        quantityPerUnit: 18,
        costEstimate: 450,
      },
    ],
  },
}

const INITIAL_OPTION_GROUPS: OptionGroup[] = [
  {
    id: 'grp_01',
    productId: 'fnb_02',
    name: 'Ukuran Cup (Size)',
    required: true,
    minimumSelections: 1,
    maximumSelections: 1,
    displayOrder: 1,
    options: [
      {
        id: 'opt_size_reg',
        optionGroupId: 'grp_01',
        name: 'Regular (12 oz)',
        priceAdjustment: 0,
        available: true,
        displayOrder: 1,
      },
      {
        id: 'opt_size_large',
        optionGroupId: 'grp_01',
        name: 'Large (16 oz)',
        priceAdjustment: 5000,
        available: true,
        displayOrder: 2,
      },
    ],
  },
  {
    id: 'grp_02',
    productId: 'fnb_02',
    name: 'Pilihan Susu (Dairy Alternative)',
    required: false,
    minimumSelections: 0,
    maximumSelections: 1,
    displayOrder: 2,
    options: [
      {
        id: 'opt_addon_oat',
        optionGroupId: 'grp_02',
        name: 'Ganti Oat Milk Barista',
        priceAdjustment: 8000,
        available: true,
        displayOrder: 1,
      },
    ],
  },
  {
    id: 'grp_03',
    productId: 'fnb_02',
    name: 'Tambahan Topping',
    required: false,
    minimumSelections: 0,
    maximumSelections: 2,
    displayOrder: 3,
    options: [
      {
        id: 'opt_addon_boba',
        optionGroupId: 'grp_03',
        name: 'Boba Brown Sugar',
        priceAdjustment: 4000,
        available: true,
        displayOrder: 1,
      },
      {
        id: 'opt_addon_shot',
        optionGroupId: 'grp_03',
        name: 'Extra Espresso Shot',
        priceAdjustment: 6000,
        available: true,
        displayOrder: 2,
      },
    ],
  },
  {
    id: 'grp_abm_porsi',
    productId: 'fnb_01',
    name: 'Pilihan Porsi',
    required: true,
    minimumSelections: 1,
    maximumSelections: 1,
    displayOrder: 1,
    options: [
      {
        id: 'opt_abm_1',
        optionGroupId: 'grp_abm_porsi',
        name: 'Paket Komplit (+Nasi Wangi)',
        priceAdjustment: 0,
        available: true,
        displayOrder: 1,
      },
      {
        id: 'opt_abm_2',
        optionGroupId: 'grp_abm_porsi',
        name: 'Ayam Saja (Tanpa Nasi)',
        priceAdjustment: -5000,
        available: true,
        displayOrder: 2,
      },
    ],
  },
]

function getStored<T>(key: string, initial: T): T {
  try {
    const raw = localStorage.getItem(key)
    if (raw) return JSON.parse(raw) as T
  } catch {
    // ignore
  }
  localStorage.setItem(key, JSON.stringify(initial))
  return initial
}

function setStored<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // ignore
  }
}

export const mockInventoryAdapter = {
  // --- INVENTORY ITEMS ---
  async getItems(statusFilter?: StockStatus): Promise<InventoryItem[]> {
    await new Promise((r) => setTimeout(r, 40))
    const list = getStored<InventoryItem[]>(STORAGE_KEYS.ITEMS, INITIAL_INVENTORY_ITEMS)
    const activeList = list.filter((item) => item.active)
    if (!statusFilter) return activeList
    return activeList.filter((item) => item.stockStatus === statusFilter)
  },

  async getItem(id: string): Promise<InventoryItem> {
    const list = getStored<InventoryItem[]>(STORAGE_KEYS.ITEMS, INITIAL_INVENTORY_ITEMS)
    const found = list.find((item) => item.id === id && item.active)
    if (!found) throw new Error('Bahan baku tidak ditemukan')
    return found
  },

  async createItem(input: CreateInventoryItemInput): Promise<InventoryItem> {
    await new Promise((r) => setTimeout(r, 60))
    const list = getStored<InventoryItem[]>(STORAGE_KEYS.ITEMS, INITIAL_INVENTORY_ITEMS)

    // Name unique check
    const duplicate = list.find(
      (item) => item.active && item.name.trim().toLowerCase() === input.name.trim().toLowerCase(),
    )
    if (duplicate) {
      throw new Error(`Bahan baku dengan nama "${input.name}" sudah ada.`)
    }

    const initialQty = Number(input.initialQuantity) || 0
    const reorder = Number(input.reorderLevel) || 0
    const newItem: InventoryItem = {
      id: 'ing_' + Math.random().toString(36).substring(2, 9),
      sku: input.sku?.trim() || `ING-${Math.floor(100 + Math.random() * 900)}`,
      name: input.name.trim(),
      unit: input.unit.trim(),
      reorderLevel: reorder,
      active: true,
      quantityOnHand: initialQty,
      stockStatus: computeStockStatus(initialQty, reorder),
      averageUnitCost: 100,
    }

    const updatedList = [newItem, ...list]
    setStored(STORAGE_KEYS.ITEMS, updatedList)

    if (initialQty > 0) {
      const movements = getStored<StockMovement[]>(STORAGE_KEYS.MOVEMENTS, INITIAL_MOVEMENTS)
      movements.unshift({
        id: 'mov_' + Math.random().toString(36).substring(2, 9),
        inventoryItemId: newItem.id,
        inventoryItemName: newItem.name,
        unit: newItem.unit,
        type: 'RESTOCK',
        quantityDelta: initialQty,
        reason: 'Stok awal pembuatan bahan',
        occurredAt: new Date().toISOString(),
        actorName: 'Pemilik Toko',
      })
      setStored(STORAGE_KEYS.MOVEMENTS, movements)
    }

    return newItem
  },

  async updateItem(id: string, input: UpdateInventoryItemInput): Promise<InventoryItem> {
    await new Promise((r) => setTimeout(r, 60))
    const list = getStored<InventoryItem[]>(STORAGE_KEYS.ITEMS, INITIAL_INVENTORY_ITEMS)
    const index = list.findIndex((item) => item.id === id)
    if (index === -1) throw new Error('Bahan baku tidak ditemukan')

    const current = list[index]
    const nextReorder = input.reorderLevel !== undefined ? Number(input.reorderLevel) : current.reorderLevel

    const updated: InventoryItem = {
      ...current,
      sku: input.sku !== undefined ? input.sku.trim() : current.sku,
      name: input.name !== undefined ? input.name.trim() : current.name,
      unit: input.unit !== undefined ? input.unit.trim() : current.unit,
      reorderLevel: nextReorder,
      stockStatus: computeStockStatus(current.quantityOnHand, nextReorder),
    }

    list[index] = updated
    setStored(STORAGE_KEYS.ITEMS, list)
    return updated
  },

  async deactivateItem(id: string): Promise<InventoryItem> {
    await new Promise((r) => setTimeout(r, 50))
    const list = getStored<InventoryItem[]>(STORAGE_KEYS.ITEMS, INITIAL_INVENTORY_ITEMS)
    const index = list.findIndex((item) => item.id === id)
    if (index === -1) throw new Error('Bahan baku tidak ditemukan')

    list[index].active = false
    setStored(STORAGE_KEYS.ITEMS, list)
    return list[index]
  },

  // --- MOVEMENTS ---
  async getMovements(itemId: string, page: number = 0, size: number = 20): Promise<StockMovement[]> {
    await new Promise((r) => setTimeout(r, 40))
    const list = getStored<StockMovement[]>(STORAGE_KEYS.MOVEMENTS, INITIAL_MOVEMENTS)
    const filtered = list.filter((m) => m.inventoryItemId === itemId)
    const start = page * size
    return filtered.slice(start, start + size)
  },

  async recordMovement(itemId: string, input: RecordMovementInput): Promise<StockMovement> {
    await new Promise((r) => setTimeout(r, 80))
    const items = getStored<InventoryItem[]>(STORAGE_KEYS.ITEMS, INITIAL_INVENTORY_ITEMS)
    const itemIndex = items.findIndex((i) => i.id === itemId && i.active)
    if (itemIndex === -1) throw new Error('Bahan baku tidak ditemukan')

    const targetItem = items[itemIndex]
    const qty = Number(input.quantity)
    let delta = 0

    if (input.type === 'RESTOCK') {
      if (qty <= 0) throw new Error('Jumlah restock harus lebih besar dari 0')
      delta = qty
    } else if (input.type === 'WASTE') {
      if (qty <= 0) throw new Error('Jumlah bahan terbuang harus lebih besar dari 0')
      delta = -qty
    } else if (input.type === 'ADJUSTMENT') {
      if (qty === 0) throw new Error('Koreksi stok tidak boleh bernilai 0')
      delta = qty
    }

    const nextQuantity = targetItem.quantityOnHand + delta
    targetItem.quantityOnHand = nextQuantity
    targetItem.stockStatus = computeStockStatus(nextQuantity, targetItem.reorderLevel)
    if (input.type === 'RESTOCK' && input.unitCost !== undefined && input.unitCost > 0) {
      targetItem.averageUnitCost = input.unitCost
    }

    items[itemIndex] = targetItem
    setStored(STORAGE_KEYS.ITEMS, items)

    const newMovement: StockMovement = {
      id: 'mov_' + Math.random().toString(36).substring(2, 9),
      inventoryItemId: itemId,
      inventoryItemName: targetItem.name,
      unit: targetItem.unit,
      type: input.type,
      quantityDelta: delta,
      reason: input.reason || (input.type === 'RESTOCK' ? 'Restock bahan' : 'Mutasi stok'),
      occurredAt: new Date().toISOString(),
      actorName: input.type === 'ADJUSTMENT' ? 'Budi Santoso (Owner)' : 'Kasir / Barista',
      unitCost: input.unitCost,
    }

    const movements = getStored<StockMovement[]>(STORAGE_KEYS.MOVEMENTS, INITIAL_MOVEMENTS)
    movements.unshift(newMovement)
    setStored(STORAGE_KEYS.MOVEMENTS, movements)

    return newMovement
  },

  async stockCount(input: StockCountRequest): Promise<StockCountResponse> {
    await new Promise((r) => setTimeout(r, 80))
    const items = getStored<InventoryItem[]>(STORAGE_KEYS.ITEMS, INITIAL_INVENTORY_ITEMS)
    const movements = getStored<StockMovement[]>(STORAGE_KEYS.MOVEMENTS, INITIAL_MOVEMENTS)

    const responseLines: StockCountLineResponse[] = []

    for (const line of input.lines) {
      const itemIndex = items.findIndex((i) => i.id === line.inventoryItemId)
      if (itemIndex === -1) continue
      const targetItem = items[itemIndex]
      const previousQuantity = targetItem.quantityOnHand
      const countedQuantity = Number(line.countedQuantity)
      const difference = countedQuantity - previousQuantity
      const movementId = 'mov_opn_' + Math.random().toString(36).substring(2, 9)

      targetItem.quantityOnHand = countedQuantity
      targetItem.stockStatus = computeStockStatus(countedQuantity, targetItem.reorderLevel)
      items[itemIndex] = targetItem

      if (difference !== 0) {
        const newMovement: StockMovement = {
          id: movementId,
          inventoryItemId: targetItem.id,
          inventoryItemName: targetItem.name,
          unit: targetItem.unit,
          type: 'ADJUSTMENT',
          quantityDelta: difference,
          reason: input.note ? `Stok Opname: ${input.note}` : 'Stok Opname Fisik',
          occurredAt: new Date().toISOString(),
          actorName: 'Owner / Stock Auditor',
        }
        movements.unshift(newMovement)
      }

      responseLines.push({
        inventoryItemId: targetItem.id,
        name: targetItem.name,
        unit: targetItem.unit,
        previousQuantity,
        countedQuantity,
        difference,
        movementId,
      })
    }

    setStored(STORAGE_KEYS.ITEMS, items)
    setStored(STORAGE_KEYS.MOVEMENTS, movements)

    return { lines: responseLines }
  },

  // --- RECIPES ---
  async getProductRecipe(productId: string): Promise<Recipe> {
    await new Promise((r) => setTimeout(r, 30))
    const recipes = getStored<Record<string, Recipe>>(STORAGE_KEYS.RECIPES, INITIAL_RECIPES)
    return recipes[productId] || { lines: [] }
  },

  async updateProductRecipe(productId: string, lines: Recipe['lines']): Promise<Recipe> {
    await new Promise((r) => setTimeout(r, 60))
    const recipes = getStored<Record<string, Recipe>>(STORAGE_KEYS.RECIPES, INITIAL_RECIPES)
    recipes[productId] = { lines }
    setStored(STORAGE_KEYS.RECIPES, recipes)
    return recipes[productId]
  },

  async getOptionRecipe(optionId: string): Promise<Recipe> {
    await new Promise((r) => setTimeout(r, 30))
    const recipes = getStored<Record<string, Recipe>>(STORAGE_KEYS.RECIPES, INITIAL_RECIPES)
    return recipes[optionId] || { lines: [] }
  },

  async updateOptionRecipe(optionId: string, lines: Recipe['lines']): Promise<Recipe> {
    await new Promise((r) => setTimeout(r, 60))
    const recipes = getStored<Record<string, Recipe>>(STORAGE_KEYS.RECIPES, INITIAL_RECIPES)
    recipes[optionId] = { lines }
    setStored(STORAGE_KEYS.RECIPES, recipes)
    return recipes[optionId]
  },

  // --- OPTION GROUPS & OPTIONS ---
  async getOptionGroups(productId: string): Promise<OptionGroup[]> {
    await new Promise((r) => setTimeout(r, 30))
    const groups = getStored<OptionGroup[]>(STORAGE_KEYS.OPTION_GROUPS, INITIAL_OPTION_GROUPS)
    const attached = getStored<Record<string, string[]>>(STORAGE_KEYS.PRODUCT_GROUP_IDS, {})[productId]
    if (attached) {
      return attached.flatMap((id) => groups.filter((g) => g.id === id))
    }
    return groups.filter((g) => g.productId === productId).sort((a, b) => a.displayOrder - b.displayOrder)
  },

  async attachProductOptionGroups(productId: string, groupIds: string[]): Promise<OptionGroup[]> {
    const map = getStored<Record<string, string[]>>(STORAGE_KEYS.PRODUCT_GROUP_IDS, {})
    map[productId] = groupIds
    setStored(STORAGE_KEYS.PRODUCT_GROUP_IDS, map)
    return this.getOptionGroups(productId)
  },

  async getOutletOptionGroups(): Promise<OptionGroup[]> {
    await new Promise((r) => setTimeout(r, 30))
    const groups = getStored<OptionGroup[]>(STORAGE_KEYS.OPTION_GROUPS, INITIAL_OPTION_GROUPS)
    return [...groups].sort((a, b) => a.displayOrder - b.displayOrder)
  },

  async createOptionGroup(productId: string, input: CreateOptionGroupInput): Promise<OptionGroup> {
    await new Promise((r) => setTimeout(r, 50))
    const groups = getStored<OptionGroup[]>(STORAGE_KEYS.OPTION_GROUPS, INITIAL_OPTION_GROUPS)
    const newGroup: OptionGroup = {
      id: 'grp_' + Math.random().toString(36).substring(2, 9),
      productId,
      name: input.name,
      required: input.required,
      minimumSelections: input.required ? Math.max(1, input.minimumSelections) : 0,
      maximumSelections: input.maximumSelections,
      displayOrder: input.displayOrder || groups.filter((g) => g.productId === productId).length + 1,
      options: [],
    }
    groups.push(newGroup)
    setStored(STORAGE_KEYS.OPTION_GROUPS, groups)
    return newGroup
  },

  async updateOptionGroup(
    groupId: string,
    input: UpdateOptionGroupInput,
  ): Promise<OptionGroup> {
    await new Promise((r) => setTimeout(r, 50))
    const groups = getStored<OptionGroup[]>(STORAGE_KEYS.OPTION_GROUPS, INITIAL_OPTION_GROUPS)
    const idx = groups.findIndex((g) => g.id === groupId)
    if (idx === -1) throw new Error('Grup pilihan tidak ditemukan')

    const curr = groups[idx]
    const isReq = input.required !== undefined ? input.required : curr.required
    const minSel = input.minimumSelections !== undefined ? input.minimumSelections : curr.minimumSelections
    const maxSel = input.maximumSelections !== undefined ? input.maximumSelections : curr.maximumSelections

    groups[idx] = {
      ...curr,
      name: input.name !== undefined ? input.name : curr.name,
      required: isReq,
      minimumSelections: isReq ? Math.max(1, minSel) : 0,
      maximumSelections: maxSel,
      displayOrder: input.displayOrder !== undefined ? input.displayOrder : curr.displayOrder,
    }
    setStored(STORAGE_KEYS.OPTION_GROUPS, groups)
    return groups[idx]
  },

  async deleteOptionGroup(groupId: string): Promise<void> {
    await new Promise((r) => setTimeout(r, 40))
    const groups = getStored<OptionGroup[]>(STORAGE_KEYS.OPTION_GROUPS, INITIAL_OPTION_GROUPS)
    const filtered = groups.filter((g) => g.id !== groupId)
    setStored(STORAGE_KEYS.OPTION_GROUPS, filtered)
  },

  async createOption(_productId: string, groupId: string, input: CreateOptionInput): Promise<ProductOption> {
    await new Promise((r) => setTimeout(r, 50))
    const groups = getStored<OptionGroup[]>(STORAGE_KEYS.OPTION_GROUPS, INITIAL_OPTION_GROUPS)
    const gIdx = groups.findIndex((g) => g.id === groupId)
    if (gIdx === -1) throw new Error('Grup pilihan tidak ditemukan')

    const newOpt: ProductOption = {
      id: 'opt_' + Math.random().toString(36).substring(2, 9),
      optionGroupId: groupId,
      name: input.name,
      priceAdjustment: input.priceAdjustment || 0,
      available: input.available ?? true,
      displayOrder: input.displayOrder || (groups[gIdx].options?.length || 0) + 1,
    }

    if (!groups[gIdx].options) groups[gIdx].options = []
    groups[gIdx].options!.push(newOpt)
    setStored(STORAGE_KEYS.OPTION_GROUPS, groups)
    return newOpt
  },

  async updateOption(
    groupId: string,
    optionId: string,
    input: UpdateOptionInput,
  ): Promise<ProductOption> {
    await new Promise((r) => setTimeout(r, 50))
    const groups = getStored<OptionGroup[]>(STORAGE_KEYS.OPTION_GROUPS, INITIAL_OPTION_GROUPS)
    const gIdx = groups.findIndex((g) => g.id === groupId)
    if (gIdx === -1) throw new Error('Grup pilihan tidak ditemukan')

    const options = groups[gIdx].options || []
    const oIdx = options.findIndex((o) => o.id === optionId)
    if (oIdx === -1) throw new Error('Pilihan tidak ditemukan')

    const curr = options[oIdx]
    const updated: ProductOption = {
      ...curr,
      name: input.name !== undefined ? input.name : curr.name,
      priceAdjustment: input.priceAdjustment !== undefined ? input.priceAdjustment : curr.priceAdjustment,
      available: input.available !== undefined ? input.available : curr.available,
      displayOrder: input.displayOrder !== undefined ? input.displayOrder : curr.displayOrder,
    }
    options[oIdx] = updated
    groups[gIdx].options = options
    setStored(STORAGE_KEYS.OPTION_GROUPS, groups)
    return updated
  },

  async deleteOption(groupId: string, optionId: string): Promise<void> {
    await new Promise((r) => setTimeout(r, 40))
    const groups = getStored<OptionGroup[]>(STORAGE_KEYS.OPTION_GROUPS, INITIAL_OPTION_GROUPS)
    const gIdx = groups.findIndex((g) => g.id === groupId)
    if (gIdx === -1) return
    groups[gIdx].options = (groups[gIdx].options || []).filter((o) => o.id !== optionId)
    setStored(STORAGE_KEYS.OPTION_GROUPS, groups)
  },
}
