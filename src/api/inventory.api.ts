import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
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
  StockCountLineRequest,
  StockCountResponse,
} from '@/types/inventory'
import type { ApiResponse } from '@/types/common'
import { apiClient } from './client'
import { env } from '@/config/env'
import { useAuth } from '@/context/AuthContext'
import { unwrapApiResponse } from './response'
import { getLastOutletSelection } from './lastOutlet'
import { generateIdempotencyKey } from './fnbOrder.api'
import { mockInventoryAdapter } from './mock/inventory.mock'

export { mockInventoryAdapter }

export const inventoryKeys = {
  all: ['inventory'] as const,
  items: (status?: string, outletId?: string) => [...inventoryKeys.all, 'items', outletId || 'none', status || 'ALL'] as const,
  item: (id: string, outletId?: string) => [...inventoryKeys.all, 'item', outletId || 'none', id] as const,
  movements: (itemId: string, page: number, size: number) => [...inventoryKeys.all, 'movements', itemId, page, size] as const,
  productRecipe: (productId: string) => [...inventoryKeys.all, 'recipe', 'product', productId] as const,
  optionRecipe: (optionId: string) => [...inventoryKeys.all, 'recipe', 'option', optionId] as const,
  optionGroups: (productId: string) => [...inventoryKeys.all, 'optionGroups', productId] as const,
}

// 1. Fetch Inventory Items
export function useInventoryItemsQuery(status?: StockStatus) {
  const { user } = useAuth()
  const outletId = user?.outletId || getLastOutletSelection()?.outletId

  return useQuery<InventoryItem[], Error>({
    queryKey: inventoryKeys.items(status, outletId),
    queryFn: async () => {
      if (env.apiMode === 'mock') {
        return mockInventoryAdapter.getItems(status)
      }

      if (!outletId) return []

      const queryParam = status ? `?status=${status}` : ''
      const res = await apiClient.get<ApiResponse<InventoryItem[]>>(
        `/cashier/outlets/${outletId}/fnb/inventory/items${queryParam}`,
      )
      const data = unwrapApiResponse(res.data)
      return Array.isArray(data) ? data : []
    },
  })
}

// 2. Fetch Single Inventory Item
export function useInventoryItemQuery(id: string) {
  const { user } = useAuth()
  const outletId = user?.outletId || getLastOutletSelection()?.outletId

  return useQuery<InventoryItem, Error>({
    queryKey: inventoryKeys.item(id, outletId),
    queryFn: async () => {
      if (env.apiMode === 'mock') {
        return mockInventoryAdapter.getItem(id)
      }

      if (!outletId) throw new Error('Outlet belum dipilih')

      const res = await apiClient.get<ApiResponse<InventoryItem[]>>(
        `/cashier/outlets/${outletId}/fnb/inventory/items`,
      )
      const items = unwrapApiResponse(res.data)
      const found = Array.isArray(items) ? items.find((i) => i.id === id) : null
      if (!found) throw new Error('Bahan baku tidak ditemukan')
      return found
    },
    enabled: Boolean(id),
  })
}

// 3. Create Inventory Item
export function useCreateInventoryItemMutation() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const outletId = user?.outletId || getLastOutletSelection()?.outletId

  return useMutation({
    mutationFn: async (payload: CreateInventoryItemInput): Promise<InventoryItem> => {
      if (env.apiMode === 'mock') {
        return mockInventoryAdapter.createItem(payload)
      }

      if (!outletId) throw new Error('Outlet belum dipilih')

      const res = await apiClient.post<ApiResponse<InventoryItem>>(
        `/cashier/outlets/${outletId}/fnb/inventory/items`,
        payload,
      )
      return unwrapApiResponse(res.data)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: inventoryKeys.all })
    },
  })
}

// 4. Update Inventory Item
export function useUpdateInventoryItemMutation() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const outletId = user?.outletId || getLastOutletSelection()?.outletId

  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: UpdateInventoryItemInput }): Promise<InventoryItem> => {
      if (env.apiMode === 'mock') {
        return mockInventoryAdapter.updateItem(id, data)
      }

      if (!outletId) throw new Error('Outlet belum dipilih')

      const res = await apiClient.put<ApiResponse<InventoryItem>>(
        `/merchant/outlets/${outletId}/fnb/inventory/items/${id}`,
        data,
      )
      return unwrapApiResponse(res.data)
    },
    onSuccess: (item) => {
      queryClient.invalidateQueries({ queryKey: inventoryKeys.all })
      queryClient.invalidateQueries({ queryKey: inventoryKeys.item(item.id) })
    },
  })
}

// 5. Deactivate Inventory Item
export function useDeactivateInventoryItemMutation() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const outletId = user?.outletId || getLastOutletSelection()?.outletId

  return useMutation({
    mutationFn: async (id: string): Promise<InventoryItem> => {
      if (env.apiMode === 'mock') {
        return mockInventoryAdapter.deactivateItem(id)
      }

      if (!outletId) throw new Error('Outlet belum dipilih')

      const res = await apiClient.delete<ApiResponse<InventoryItem>>(
        `/merchant/outlets/${outletId}/fnb/inventory/items/${id}`,
      )
      return unwrapApiResponse(res.data)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: inventoryKeys.all })
    },
  })
}

// 6. Record Stock Movement
export function useRecordMovementMutation() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const outletId = user?.outletId || getLastOutletSelection()?.outletId

  return useMutation({
    mutationFn: async ({ itemId, data }: { itemId: string; data: RecordMovementInput }): Promise<StockMovement> => {
      const payload: RecordMovementInput = {
        ...data,
        idempotencyKey: data.idempotencyKey || generateIdempotencyKey('mov'),
      }

      if (env.apiMode === 'mock') {
        return mockInventoryAdapter.recordMovement(itemId, payload)
      }

      if (!outletId) throw new Error('Outlet belum dipilih')

      const res = await apiClient.post<ApiResponse<StockMovement>>(
        `/cashier/outlets/${outletId}/fnb/inventory/items/${itemId}/movements`,
        payload,
      )
      return unwrapApiResponse(res.data)
    },
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: inventoryKeys.all })
      queryClient.invalidateQueries({ queryKey: inventoryKeys.item(vars.itemId) })
      queryClient.invalidateQueries({ queryKey: [...inventoryKeys.all, 'movements', vars.itemId] })
    },
  })
}

// 6b. Stock Opname (Physical Count Reconciliation)
export function useStockCountMutation() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const outletId = user?.outletId || getLastOutletSelection()?.outletId

  return useMutation({
    mutationFn: async (payload: { note?: string; lines: StockCountLineRequest[]; idempotencyKey?: string }): Promise<StockCountResponse> => {
      const requestPayload: StockCountRequest = {
        idempotencyKey: payload.idempotencyKey || generateIdempotencyKey('opn'),
        note: payload.note,
        lines: payload.lines,
      }

      if (env.apiMode === 'mock') {
        return mockInventoryAdapter.stockCount(requestPayload)
      }

      if (!outletId) throw new Error('Outlet belum dipilih')

      const res = await apiClient.post<ApiResponse<FnbStockCountResponsePayload>>(
        `/merchant/outlets/${outletId}/fnb/inventory/stock-counts`,
        requestPayload,
      )
      return unwrapApiResponse(res.data)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: inventoryKeys.all })
    },
  })
}

type FnbStockCountResponsePayload = StockCountResponse

// 7. Get Stock Movements
export function useMovementsQuery(itemId: string, page: number = 0, size: number = 20) {
  const { user } = useAuth()
  const outletId = user?.outletId || getLastOutletSelection()?.outletId

  return useQuery<StockMovement[], Error>({
    queryKey: inventoryKeys.movements(itemId, page, size),
    queryFn: async () => {
      if (env.apiMode === 'mock') {
        return mockInventoryAdapter.getMovements(itemId, page, size)
      }

      if (!outletId) return []

      const res = await apiClient.get<ApiResponse<StockMovement[]>>(
        `/cashier/outlets/${outletId}/fnb/inventory/items/${itemId}/movements?page=${page}&size=${size}`,
      )
      const data = unwrapApiResponse(res.data)
      return Array.isArray(data) ? data : []
    },
    enabled: Boolean(itemId),
  })
}

// 8. Product Recipe Queries & Mutations
export function useProductRecipeQuery(productId: string) {
  const { user } = useAuth()
  const outletId = user?.outletId || getLastOutletSelection()?.outletId

  return useQuery<Recipe, Error>({
    queryKey: inventoryKeys.productRecipe(productId),
    queryFn: async () => {
      if (env.apiMode === 'mock') {
        return mockInventoryAdapter.getProductRecipe(productId)
      }

      if (!outletId) return { lines: [] }

      const res = await apiClient.get<ApiResponse<Recipe>>(
        `/merchant/outlets/${outletId}/fnb/products/${productId}/recipe`,
      )
      return unwrapApiResponse(res.data)
    },
    enabled: Boolean(productId),
  })
}

export function useUpdateProductRecipeMutation() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const outletId = user?.outletId || getLastOutletSelection()?.outletId

  return useMutation({
    mutationFn: async ({ productId, lines }: { productId: string; lines: Recipe['lines'] }): Promise<Recipe> => {
      if (env.apiMode === 'mock') {
        return mockInventoryAdapter.updateProductRecipe(productId, lines)
      }

      if (!outletId) throw new Error('Outlet belum dipilih')

      const res = await apiClient.put<ApiResponse<Recipe>>(
        `/merchant/outlets/${outletId}/fnb/products/${productId}/recipe`,
        { lines },
      )
      return unwrapApiResponse(res.data)
    },
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: inventoryKeys.productRecipe(vars.productId) })
    },
  })
}

// 9. Option Recipe Queries & Mutations
export function useOptionRecipeQuery(_productId: string, groupId: string, optionId: string) {
  const { user } = useAuth()
  const outletId = user?.outletId || getLastOutletSelection()?.outletId

  return useQuery<Recipe, Error>({
    queryKey: inventoryKeys.optionRecipe(optionId),
    queryFn: async () => {
      if (env.apiMode === 'mock') {
        return mockInventoryAdapter.getOptionRecipe(optionId)
      }

      if (!outletId) return { lines: [] }

      const res = await apiClient.get<ApiResponse<Recipe>>(
        `/merchant/outlets/${outletId}/fnb/option-groups/${groupId}/options/${optionId}/recipe`,
      )
      return unwrapApiResponse(res.data)
    },
    enabled: Boolean(groupId && optionId),
  })
}

export function useUpdateOptionRecipeMutation() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const outletId = user?.outletId || getLastOutletSelection()?.outletId

  return useMutation({
    mutationFn: async ({
      productId: _productId,
      groupId,
      optionId,
      lines,
    }: {
      productId?: string
      groupId: string
      optionId: string
      lines: Recipe['lines']
    }): Promise<Recipe> => {
      if (env.apiMode === 'mock') {
        return mockInventoryAdapter.updateOptionRecipe(optionId, lines)
      }

      if (!outletId) throw new Error('Outlet belum dipilih')

      const res = await apiClient.put<ApiResponse<Recipe>>(
        `/merchant/outlets/${outletId}/fnb/option-groups/${groupId}/options/${optionId}/recipe`,
        { lines },
      )
      return unwrapApiResponse(res.data)
    },
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: inventoryKeys.optionRecipe(vars.optionId) })
    },
  })
}

// 10. Option Groups & Options (Outlet-level reusable & attached per product)
export function useOutletOptionGroupsQuery() {
  const { user } = useAuth()
  const outletId = user?.outletId || getLastOutletSelection()?.outletId

  return useQuery<OptionGroup[], Error>({
    queryKey: [...inventoryKeys.all, 'outletOptionGroups', outletId || 'none'],
    queryFn: async () => {
      if (env.apiMode === 'mock') {
        return mockInventoryAdapter.getOutletOptionGroups()
      }

      if (!outletId) return []

      const res = await apiClient.get<ApiResponse<OptionGroup[]>>(
        `/cashier/outlets/${outletId}/fnb/option-groups`,
      )
      const groups = unwrapApiResponse(res.data)
      if (!Array.isArray(groups)) return []

      // List endpoint has no options; load them per group (same as useOptionGroupsQuery)
      return Promise.all(
        groups.map(async (grp) => {
          const optRes = await apiClient.get<ApiResponse<ProductOption[]>>(
            `/cashier/outlets/${outletId}/fnb/option-groups/${grp.id}/options`,
          )
          const options = unwrapApiResponse(optRes.data)
          return { ...grp, options: Array.isArray(options) ? options : [] }
        }),
      )
    },
    enabled: Boolean(outletId) || env.apiMode === 'mock',
  })
}

export function useOptionGroupsQuery(productId: string) {
  const { user } = useAuth()
  const outletId = user?.outletId || getLastOutletSelection()?.outletId

  return useQuery<OptionGroup[], Error>({
    queryKey: inventoryKeys.optionGroups(productId),
    queryFn: async () => {
      if (env.apiMode === 'mock') {
        return mockInventoryAdapter.getOptionGroups(productId)
      }

      if (!outletId || !productId) return []

      // Ambil option groups yang terpasang pada produk ini
      const res = await apiClient.get<ApiResponse<OptionGroup[]>>(
        `/cashier/outlets/${outletId}/fnb/products/${productId}/option-groups`,
      )
      const groups = unwrapApiResponse(res.data)
      if (!Array.isArray(groups)) return []

      // Ambil opsi (options) untuk setiap option group; kegagalan satu grup menggagalkan query
      // agar POS tidak menjual produk tanpa opsi wajibnya.
      const enrichedGroups = await Promise.all(
        groups.map(async (grp) => {
          const optRes = await apiClient.get<ApiResponse<ProductOption[]>>(
            `/cashier/outlets/${outletId}/fnb/option-groups/${grp.id}/options`,
          )
          const options = unwrapApiResponse(optRes.data)
          return {
            ...grp,
            productId,
            options: Array.isArray(options) ? options : [],
          }
        }),
      )

      return enrichedGroups
    },
    enabled: Boolean(productId),
  })
}

export function useAttachProductOptionGroupsMutation() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const outletId = user?.outletId || getLastOutletSelection()?.outletId

  return useMutation({
    mutationFn: async ({ productId, groupIds }: { productId: string; groupIds: string[] }): Promise<OptionGroup[]> => {
      if (env.apiMode === 'mock') {
        return mockInventoryAdapter.attachProductOptionGroups(productId, groupIds)
      }

      if (!outletId) throw new Error('Outlet belum dipilih')

      const res = await apiClient.put<ApiResponse<OptionGroup[]>>(
        `/cashier/outlets/${outletId}/fnb/products/${productId}/option-groups`,
        { groupIds },
      )
      return unwrapApiResponse(res.data)
    },
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: inventoryKeys.optionGroups(vars.productId) })
    },
  })
}

export function useCreateOptionGroupMutation() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const outletId = user?.outletId || getLastOutletSelection()?.outletId

  return useMutation({
    mutationFn: async ({ productId, data }: { productId: string; data: CreateOptionGroupInput }): Promise<OptionGroup> => {
      if (env.apiMode === 'mock') {
        return mockInventoryAdapter.createOptionGroup(productId, data)
      }

      if (!outletId) throw new Error('Outlet belum dipilih')

      // 1. Buat option group baru di tingkat outlet
      const res = await apiClient.post<ApiResponse<OptionGroup>>(
        `/cashier/outlets/${outletId}/fnb/option-groups`,
        data,
      )
      const createdGroup = unwrapApiResponse(res.data)

      // 2. Jika dibuat dalam konteks produk tertentu, lampirkan group ke produk
      if (productId && createdGroup?.id) {
        try {
          const currentRes = await apiClient.get<ApiResponse<OptionGroup[]>>(
            `/cashier/outlets/${outletId}/fnb/products/${productId}/option-groups`,
          )
          const currentGroups = unwrapApiResponse(currentRes.data) || []
          const existingIds = currentGroups.map((g) => g.id)
          if (!existingIds.includes(createdGroup.id)) {
            await apiClient.put(
              `/cashier/outlets/${outletId}/fnb/products/${productId}/option-groups`,
              { groupIds: [...existingIds, createdGroup.id] },
            )
          }
        } catch (attachErr) {
          console.error('Grup dibuat tetapi gagal dipasang ke produk:', attachErr)
          throw new Error('Grup dibuat tetapi gagal dipasang ke produk')
        }
      }

      return createdGroup
    },
    onSettled: (_, __, vars) => {
      queryClient.invalidateQueries({ queryKey: inventoryKeys.optionGroups(vars.productId) })
      queryClient.invalidateQueries({ queryKey: [...inventoryKeys.all, 'outletOptionGroups'] })
    },
  })
}

export function useUpdateOptionGroupMutation() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const outletId = user?.outletId || getLastOutletSelection()?.outletId

  return useMutation({
    mutationFn: async ({
      productId: _productId,
      groupId,
      data,
    }: {
      productId: string
      groupId: string
      data: UpdateOptionGroupInput
    }): Promise<OptionGroup> => {
      if (env.apiMode === 'mock') {
        return mockInventoryAdapter.updateOptionGroup(groupId, data)
      }

      if (!outletId) throw new Error('Outlet belum dipilih')

      const res = await apiClient.put<ApiResponse<OptionGroup>>(
        `/cashier/outlets/${outletId}/fnb/option-groups/${groupId}`,
        data,
      )
      return unwrapApiResponse(res.data)
    },
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: inventoryKeys.optionGroups(vars.productId) })
      queryClient.invalidateQueries({ queryKey: [...inventoryKeys.all, 'outletOptionGroups'] })
    },
  })
}

export function useDeleteOptionGroupMutation() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const outletId = user?.outletId || getLastOutletSelection()?.outletId

  return useMutation({
    mutationFn: async ({ productId, groupId }: { productId: string; groupId: string }): Promise<void> => {
      if (env.apiMode === 'mock') {
        return mockInventoryAdapter.deleteOptionGroup(groupId)
      }
      if (!outletId) throw new Error('Outlet belum dipilih')

      let detachedFromProduct = false

      // 1. Lepaskan tautan dari produk bila productId tersedia
      if (productId) {
        try {
          const currentRes = await apiClient.get<ApiResponse<OptionGroup[]>>(
            `/cashier/outlets/${outletId}/fnb/products/${productId}/option-groups`,
          )
          const currentGroups = unwrapApiResponse(currentRes.data) || []
          const filteredIds = currentGroups.map((g) => g.id).filter((id) => id !== groupId)
          await apiClient.put(`/merchant/outlets/${outletId}/fnb/products/${productId}/option-groups`, {
            groupIds: filteredIds,
          })
          detachedFromProduct = true
        } catch {
          // Lanjut ke delete langsung bila lepas tautan gagal
        }
      }

      // 2. Hapus grup dari outlet
      try {
        await apiClient.delete(`/merchant/outlets/${outletId}/fnb/option-groups/${groupId}`)
      } catch (deleteErr) {
        if (detachedFromProduct) {
          console.error('Grup dilepas tetapi gagal dihapus:', deleteErr)
          throw new Error('Grup dilepas tetapi gagal dihapus')
        }
        throw deleteErr
      }
    },
    onSettled: (_, __, vars) => {
      queryClient.invalidateQueries({ queryKey: inventoryKeys.optionGroups(vars.productId) })
      queryClient.invalidateQueries({ queryKey: [...inventoryKeys.all, 'outletOptionGroups'] })
    },
  })
}

export function useCreateOptionMutation() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const outletId = user?.outletId || getLastOutletSelection()?.outletId

  return useMutation({
    mutationFn: async ({
      productId: _productId,
      groupId,
      data,
    }: {
      productId: string
      groupId: string
      data: CreateOptionInput
    }): Promise<ProductOption> => {
      if (env.apiMode === 'mock') {
        return mockInventoryAdapter.createOption(_productId, groupId, data)
      }

      if (!outletId) throw new Error('Outlet belum dipilih')

      const res = await apiClient.post<ApiResponse<ProductOption>>(
        `/merchant/outlets/${outletId}/fnb/option-groups/${groupId}/options`,
        {
          name: data.name,
          priceAdjustment: data.priceAdjustment,
          available: data.available !== false,
          displayOrder: data.displayOrder || 1,
          priceChangeReason: data.priceChangeReason,
        },
      )
      return unwrapApiResponse(res.data)
    },
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: inventoryKeys.optionGroups(vars.productId) })
      queryClient.invalidateQueries({ queryKey: [...inventoryKeys.all, 'outletOptionGroups'] })
    },
  })
}

export function useUpdateOptionMutation() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const outletId = user?.outletId || getLastOutletSelection()?.outletId

  return useMutation({
    mutationFn: async ({
      productId: _productId,
      groupId,
      optionId,
      data,
    }: {
      productId: string
      groupId: string
      optionId: string
      data: UpdateOptionInput
    }): Promise<ProductOption> => {
      if (env.apiMode === 'mock') {
        return mockInventoryAdapter.updateOption(groupId, optionId, data)
      }

      if (!outletId) throw new Error('Outlet belum dipilih')

      const res = await apiClient.put<ApiResponse<ProductOption>>(
        `/cashier/outlets/${outletId}/fnb/option-groups/${groupId}/options/${optionId}`,
        data,
      )
      return unwrapApiResponse(res.data)
    },
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: inventoryKeys.optionGroups(vars.productId) })
      queryClient.invalidateQueries({ queryKey: [...inventoryKeys.all, 'outletOptionGroups'] })
    },
  })
}

export function useDeleteOptionMutation() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const outletId = user?.outletId || getLastOutletSelection()?.outletId

  return useMutation({
    mutationFn: async ({
      productId: _productId,
      groupId,
      option,
    }: {
      productId: string
      groupId: string
      option: ProductOption
    }): Promise<void> => {
      if (env.apiMode === 'mock') {
        return mockInventoryAdapter.deleteOption(groupId, option.id)
      }
      if (!outletId) throw new Error('Outlet belum dipilih')

      // Sesuai kontrak backend: tidak ada endpoint DELETE option; PUT full-replace dengan available: false
      await apiClient.put(`/merchant/outlets/${outletId}/fnb/option-groups/${groupId}/options/${option.id}`, {
        name: option.name,
        priceAdjustment: option.priceAdjustment,
        available: false,
        displayOrder: option.displayOrder,
      })
    },
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: inventoryKeys.optionGroups(vars.productId) })
      queryClient.invalidateQueries({ queryKey: [...inventoryKeys.all, 'outletOptionGroups'] })
    },
  })
}
