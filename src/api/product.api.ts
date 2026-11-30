import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import type {
  Product,
  ProductCategory,
  ProductFilterParams,
  CreateProductInput,
  UpdateProductInput,
  FnbCategory,
  CreateFnbCategoryInput,
} from '@/types/product'
import type { ApiResponse, PaginatedResponse } from '@/types/common'
import { apiClient } from './client'
import { env } from '@/config/env'
import { useAuth } from '@/context/AuthContext'
import { unwrapApiResponse, RateLimitError } from './response'
import { getLastOutletSelection } from './lastOutlet'
import { mockProductAdapter } from './mock/product.mock'

export { mockProductAdapter }

function mapToProduct(item: Record<string, unknown>): Product {
  if (item.category && item.sku !== undefined && item.stock !== undefined) {
    return item as unknown as Product
  }
  const id = String(item.id || '')
  const price = Number(item.price) || 0
  // 0 = HPP tidak dikirim backend; jangan karang angka (UI menampilkan "-")
  const costPrice = Number(item.costPrice) || 0
  const isAvailable = item.available !== undefined ? Boolean(item.available) : !item.archived
  const categoryId = typeof item.categoryId === 'string' ? item.categoryId : undefined
  const categoryName = typeof item.categoryName === 'string' ? item.categoryName : undefined
  return {
    id,
    sku: typeof item.sku === 'string' ? item.sku : `FNB-${id.substring(0, 6).toUpperCase()}`,
    name: typeof item.name === 'string' ? item.name : '',
    category: ((categoryName || item.category || 'FOOD') as ProductCategory),
    categoryId,
    categoryName,
    price,
    costPrice,
    stock: item.stock !== undefined ? Number(item.stock) : (isAvailable ? 99 : 0),
    minStockAlert: item.minStockAlert !== undefined ? Number(item.minStockAlert) : 10,
    barcode: typeof item.barcode === 'string' ? item.barcode : undefined,
    imageUrl: typeof item.imageUrl === 'string' ? item.imageUrl : undefined,
    description: typeof item.description === 'string' ? item.description : '',
    variantsSummary: typeof item.variantsSummary === 'string' ? item.variantsSummary : undefined,
    channels: Array.isArray(item.channels)
      ? (item.channels as string[])
      : (isAvailable ? ['POS Kasir', 'QR Meja'] : ['Off Dapur']),
    rating: typeof item.rating === 'number' ? item.rating : 5.0,
    reviewCount: typeof item.reviewCount === 'number' ? item.reviewCount : 0,
    isFavorite: Boolean(item.isFavorite),
    isActive: isAvailable,
    createdAt: typeof item.createdAt === 'string' ? item.createdAt : new Date().toISOString(),
    updatedAt: typeof item.updatedAt === 'string' ? item.updatedAt : new Date().toISOString(),
  }
}

function applyProductFilters(list: Product[], params: ProductFilterParams): PaginatedResponse<Product> {
  let filtered = [...list]

  if (params.category && params.category !== 'ALL') {
    const targetCat = params.category.toLowerCase()
    filtered = filtered.filter(
      (item) =>
        String(item.category).toLowerCase() === targetCat ||
        item.categoryName?.toLowerCase() === targetCat ||
        item.categoryId === params.category,
    )
  }

  if (params.status && params.status !== 'ALL') {
    if (params.status === 'ACTIVE') filtered = filtered.filter((item) => item.isActive)
    if (params.status === 'INACTIVE') filtered = filtered.filter((item) => !item.isActive)
    if (params.status === 'LOW_STOCK') filtered = filtered.filter((item) => item.stock <= item.minStockAlert)
  }

  if (params.search) {
    const s = params.search.toLowerCase()
    filtered = filtered.filter(
      (item) =>
        item.name.toLowerCase().includes(s) ||
        item.sku.toLowerCase().includes(s) ||
        (item.barcode && item.barcode.includes(s)),
    )
  }

  if (params.sortBy) {
    if (params.sortBy === 'bestseller') {
      filtered.sort((a, b) => (b.reviewCount || 0) - (a.reviewCount || 0))
    } else if (params.sortBy === 'price_asc') {
      filtered.sort((a, b) => a.price - b.price)
    } else if (params.sortBy === 'price_desc') {
      filtered.sort((a, b) => b.price - a.price)
    } else if (params.sortBy === 'margin') {
      filtered.sort((a, b) => {
        const marginA = (a.price - a.costPrice) / (a.price || 1)
        const marginB = (b.price - b.costPrice) / (b.price || 1)
        return marginB - marginA
      })
    } else if (params.sortBy === 'name_asc') {
      filtered.sort((a, b) => a.name.localeCompare(b.name))
    } else if (params.sortBy === 'newest') {
      filtered.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    }
  }

  const page = Number(params.page) || 1
  const limit = Number(params.limit) || 10
  const totalItems = filtered.length
  const totalPages = Math.ceil(totalItems / limit) || 1
  const startIndex = (page - 1) * limit
  const paginatedItems = filtered.slice(startIndex, startIndex + limit)

  return {
    items: paginatedItems,
    meta: {
      page,
      limit,
      totalItems,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    },
  }
}

/**
 * TanStack Query Keys Factory for F&B Categories
 */
export const categoryKeys = {
  all: ['fnb-categories'] as const,
  list: (outletId?: string) => [...categoryKeys.all, 'list', outletId || 'none'] as const,
}

/**
 * Fetch F&B Categories per Outlet
 */
export function useCategoriesQuery() {
  const { user } = useAuth()
  const outletId = user?.outletId || getLastOutletSelection()?.outletId

  return useQuery<FnbCategory[], Error>({
    queryKey: categoryKeys.list(outletId),
    queryFn: async () => {
      if (env.apiMode === 'mock') {
        return mockProductAdapter.getCategories()
      }

      if (!outletId) return []

      const response = await apiClient.get<ApiResponse<FnbCategory[]>>(
        `/cashier/outlets/${outletId}/fnb/categories`,
      )
      const data = unwrapApiResponse(response.data)
      return Array.isArray(data) ? data : []
    },
    enabled: Boolean(outletId) || env.apiMode === 'mock',
  })
}

/**
 * Create F&B Category Mutation
 */
export function useCreateCategoryMutation() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const outletId = user?.outletId || getLastOutletSelection()?.outletId

  return useMutation({
    mutationFn: async (payload: CreateFnbCategoryInput): Promise<FnbCategory> => {
      if (env.apiMode === 'mock') {
        return mockProductAdapter.createCategory(payload)
      }

      if (!outletId) throw new Error('Outlet aktif belum dipilih')

      const response = await apiClient.post<ApiResponse<FnbCategory>>(
        `/cashier/outlets/${outletId}/fnb/categories`,
        {
          name: payload.name,
          displayOrder: payload.displayOrder || 1,
        },
      )
      return unwrapApiResponse(response.data)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: categoryKeys.all })
    },
  })
}

/**
 * Update F&B Category Mutation
 */
export function useUpdateCategoryMutation() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const outletId = user?.outletId || getLastOutletSelection()?.outletId

  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: CreateFnbCategoryInput }): Promise<FnbCategory> => {
      if (env.apiMode === 'mock') {
        return mockProductAdapter.updateCategory(id, data)
      }

      if (!outletId) throw new Error('Outlet aktif belum dipilih')

      const response = await apiClient.put<ApiResponse<FnbCategory>>(
        `/cashier/outlets/${outletId}/fnb/categories/${id}`,
        {
          name: data.name,
          displayOrder: data.displayOrder || 1,
        },
      )
      return unwrapApiResponse(response.data)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: categoryKeys.all })
      queryClient.invalidateQueries({ queryKey: productKeys.lists() })
    },
  })
}

/**
 * Archive F&B Category Mutation
 */
export function useArchiveCategoryMutation() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const outletId = user?.outletId || getLastOutletSelection()?.outletId

  return useMutation({
    mutationFn: async (id: string): Promise<void> => {
      if (env.apiMode === 'mock') return mockProductAdapter.archiveCategory(id)

      if (!outletId) throw new Error('Outlet aktif belum dipilih')

      await apiClient.delete(`/merchant/outlets/${outletId}/fnb/categories/${id}`)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: categoryKeys.all })
      queryClient.invalidateQueries({ queryKey: productKeys.lists() })
    },
  })
}

/**
 * Standard TanStack Query Keys Factory
 */
export const productKeys = {
  all: ['products'] as const,
  lists: () => [...productKeys.all, 'list'] as const,
  list: (params: ProductFilterParams, scope: string = '') => [...productKeys.lists(), scope, params] as const,
  details: () => [...productKeys.all, 'detail'] as const,
  detail: (id: string, scope: string = '') => [...productKeys.details(), scope, id] as const,
}

/**
 * 1. TanStack Query: Fetch Products with dynamic filters, pagination, and search
 */
export function useProductsQuery(params: ProductFilterParams = {}) {
  const { user } = useAuth()
  const outletId = user?.outletId || getLastOutletSelection()?.outletId
  const scope = `${user?.storeId || 'account'}/${outletId || 'none'}`

  return useQuery<PaginatedResponse<Product>, Error>({
    queryKey: productKeys.list(params, scope),
    queryFn: async () => {
      if (env.apiMode === 'mock') {
        return mockProductAdapter.getProducts(params)
      }

      if (!outletId) {
        return {
          items: [],
          meta: {
            page: 1,
            limit: params.limit || 10,
            totalItems: 0,
            totalPages: 1,
            hasNextPage: false,
            hasPrevPage: false,
          },
        }
      }

      const response = await apiClient.get<ApiResponse<unknown>>(`/cashier/outlets/${outletId}/fnb/products`)
      const rawData = unwrapApiResponse(response.data)

      if (rawData && typeof rawData === 'object' && 'items' in (rawData as Record<string, unknown>)) {
        const paginated = rawData as PaginatedResponse<Record<string, unknown>>
        return {
          items: paginated.items.map(mapToProduct),
          meta: paginated.meta,
        }
      }

      const rawList = Array.isArray(rawData) ? (rawData as Record<string, unknown>[]) : []
      const productList = rawList.map(mapToProduct)
      return applyProductFilters(productList, params)
    },
  })
}

/**
 * 2. TanStack Query: Fetch Single Product by ID
 */
export function useProductQuery(id: string) {
  const { user } = useAuth()
  const outletId = user?.outletId || getLastOutletSelection()?.outletId
  const scope = `${user?.storeId || 'account'}/${outletId || 'none'}`

  return useQuery<Product, Error>({
    queryKey: productKeys.detail(id, scope),
    queryFn: async () => {
      if (env.apiMode === 'mock') {
        return mockProductAdapter.getProduct(id)
      }

      if (!outletId) {
        throw new Error('Outlet aktif belum dipilih')
      }

      // Backend Spring Boot menyediakan list per outlet
      const response = await apiClient.get<ApiResponse<unknown>>(`/cashier/outlets/${outletId}/fnb/products`)
      const rawData = unwrapApiResponse(response.data)
      const list = Array.isArray(rawData) ? (rawData as Record<string, unknown>[]) : []
      const found = list.find((p) => String(p.id) === id)
      if (!found) {
        throw new Error('Produk tidak ditemukan')
      }
      return mapToProduct(found)
    },
    enabled: Boolean(id),
  })
}

/**
 * 3. TanStack Query: Create Product Mutation with automatic query invalidation
 */
export function useCreateProductMutation() {
  const { user } = useAuth()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (payload: CreateProductInput): Promise<Product> => {
      if (env.apiMode === 'mock') {
        return mockProductAdapter.createProduct(payload)
      }

      const outletId = user?.outletId || getLastOutletSelection()?.outletId
      if (!outletId) {
        throw new Error('Outlet aktif belum dipilih')
      }

      let targetCategoryId = payload.categoryId
      if (!targetCategoryId) {
        try {
          const catRes = await apiClient.get<ApiResponse<FnbCategory[]>>(
            `/cashier/outlets/${outletId}/fnb/categories`,
          )
          const cats = unwrapApiResponse(catRes.data)
          if (Array.isArray(cats) && cats.length > 0) {
            targetCategoryId = cats[0].id
          }
        } catch {
          // ignore
        }
      }

      if (!targetCategoryId) {
        throw new Error('Kategori menu belum dipilih atau belum dibuat. Silakan tambahkan kategori terlebih dahulu.')
      }

      const backendPayload = {
        categoryId: targetCategoryId,
        name: payload.name,
        description: payload.description || '',
        price: payload.price,
        imageUrl: payload.imageUrl || '',
        available: payload.isActive,
        displayOrder: payload.displayOrder || 1,
      }

      const response = await apiClient.post<ApiResponse<Record<string, unknown>>>(
        `/merchant/outlets/${outletId}/fnb/products`,
        backendPayload,
      )
      const data = unwrapApiResponse(response.data)
      return mapToProduct(data)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: productKeys.lists() })
    },
  })
}

/**
 * 4. TanStack Query: Update Product Mutation
 */
export function useUpdateProductMutation() {
  const { user } = useAuth()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: UpdateProductInput }): Promise<Product> => {
      if (env.apiMode === 'mock') {
        return mockProductAdapter.updateProduct(id, data)
      }

      const outletId = user?.outletId || getLastOutletSelection()?.outletId
      if (!outletId) {
        throw new Error('Outlet aktif belum dipilih')
      }

      const backendPayload: Record<string, unknown> = {}
      if (data.categoryId) backendPayload.categoryId = data.categoryId
      if (data.name !== undefined) backendPayload.name = data.name
      if (data.description !== undefined) backendPayload.description = data.description
      if (data.price !== undefined) backendPayload.price = data.price
      if (data.imageUrl !== undefined) backendPayload.imageUrl = data.imageUrl
      if (data.isActive !== undefined) backendPayload.available = data.isActive
      if (data.displayOrder !== undefined) backendPayload.displayOrder = data.displayOrder
      if (data.priceChangeReason) backendPayload.priceChangeReason = data.priceChangeReason

      const response = await apiClient.put<ApiResponse<Record<string, unknown>>>(
        `/cashier/outlets/${outletId}/fnb/products/${id}`,
        backendPayload,
      )
      const updated = unwrapApiResponse(response.data)
      return mapToProduct(updated)
    },
    onSuccess: (updatedProduct) => {
      queryClient.invalidateQueries({ queryKey: productKeys.lists() })
      queryClient.invalidateQueries({ queryKey: productKeys.detail(updatedProduct.id) })
    },
  })
}

/**
 * 5. TanStack Query: Delete Product Mutation
 */
export function useDeleteProductMutation() {
  const { user } = useAuth()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (id: string): Promise<void> => {
      if (env.apiMode === 'mock') {
        return mockProductAdapter.deleteProduct(id)
      }

      const outletId = user?.outletId || getLastOutletSelection()?.outletId
      if (!outletId) {
        throw new Error('Outlet aktif belum dipilih')
      }

      await apiClient.delete(`/merchant/outlets/${outletId}/fnb/products/${id}`)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: productKeys.lists() })
    },
  })
}

export const BULK_UPDATE_BATCH_SIZE = 5

export interface BulkUpdateStatusResult {
  succeeded: number
  failed: number
  total: number
  message: string
}

/**
 * 6. TanStack Query: Bulk Update Availability Status Mutation
 */
export function useBulkUpdateStatusMutation() {
  const { user } = useAuth()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ ids, isActive }: { ids: string[]; isActive: boolean }): Promise<BulkUpdateStatusResult> => {
      if (env.apiMode === 'mock') {
        await mockProductAdapter.bulkUpdateStatus(ids, isActive)
        return {
          succeeded: ids.length,
          failed: 0,
          total: ids.length,
          message: `${ids.length} dari ${ids.length} berhasil, 0 gagal`,
        }
      }

      const outletId = user?.outletId || getLastOutletSelection()?.outletId
      if (!outletId) {
        throw new Error('Outlet aktif belum dipilih')
      }

      let succeeded = 0
      let failed = 0
      let hitRateLimit = false

      // Kumpulkan data produk dari cache TanStack Query jika tersedia untuk melengkapi
      // kontrak PUT FnbProductRequest backend yang mewajibkan name, price, categoryId
      const cachedQueries = queryClient.getQueriesData<PaginatedResponse<Product> | Product[]>({
        queryKey: productKeys.all,
      })
      const productLookup = new Map<string, Product>()
      for (const [, queryData] of cachedQueries) {
        if (!queryData) continue
        if (Array.isArray(queryData)) {
          for (const p of queryData) {
            if (p?.id) productLookup.set(p.id, p)
          }
        } else if ('items' in queryData && Array.isArray(queryData.items)) {
          for (const p of queryData.items) {
            if (p?.id) productLookup.set(p.id, p)
          }
        }
      }

      // Eksekusi batch kecil (5 paralel per gelombang) menggunakan Promise.allSettled
      for (let i = 0; i < ids.length; i += BULK_UPDATE_BATCH_SIZE) {
        const batch = ids.slice(i, i + BULK_UPDATE_BATCH_SIZE)
        const settled = await Promise.allSettled(
          batch.map((id) => {
            const product = productLookup.get(id)
            const payload = product
              ? {
                  categoryId: product.categoryId,
                  name: product.name,
                  description: product.description || '',
                  price: product.price,
                  imageUrl: product.imageUrl || '',
                  available: isActive,
                  displayOrder: 1,
                }
              : { available: isActive }
            return apiClient.put(`/cashier/outlets/${outletId}/fnb/products/${id}`, payload)
          }),
        )

        for (const item of settled) {
          if (item.status === 'fulfilled') {
            succeeded++
          } else {
            failed++
            const reason = item.reason
            if (
              reason instanceof RateLimitError ||
              (reason && typeof reason === 'object' && 'status' in reason && (reason as { status: number }).status === 429)
            ) {
              hitRateLimit = true
            }
          }
        }

        // Hentikan gelombang berikutnya bila ada RateLimitError
        if (hitRateLimit) {
          const unattempted = ids.length - (succeeded + failed)
          failed += unattempted
          break
        }
      }

      const message = `${succeeded} dari ${ids.length} berhasil, ${failed} gagal`
      if (failed > 0 && succeeded === 0) {
        throw new Error(message)
      }
      return { succeeded, failed, total: ids.length, message }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: productKeys.lists() })
    },
  })
}

/**
 * 7. TanStack Query: Duplicate Product Mutation
 */
export function useDuplicateProductMutation() {
  const { user } = useAuth()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (sourceId: string): Promise<Product> => {
      if (env.apiMode === 'mock') {
        return mockProductAdapter.duplicateProduct(sourceId)
      }

      const outletId = user?.outletId || getLastOutletSelection()?.outletId
      if (!outletId) {
        throw new Error('Outlet aktif belum dipilih')
      }

      // Ambil produk sumber lalu buat salinan di backend riil
      const response = await apiClient.get<ApiResponse<unknown>>(`/cashier/outlets/${outletId}/fnb/products`)
      const rawData = unwrapApiResponse(response.data)
      const list = Array.isArray(rawData) ? (rawData as Record<string, unknown>[]) : []
      const source = list.find((p) => String(p.id) === sourceId)
      if (!source) {
        throw new Error('Produk sumber tidak ditemukan')
      }

      const rand = Math.floor(100 + Math.random() * 900)
      const payload: CreateProductInput = {
        name: `${source.name} (Salinan)`,
        sku: `${source.sku || 'FNB'}-CPY${rand}`,
        category: ((source.categoryName || source.category || 'FOOD') as ProductCategory),
        categoryId: typeof source.categoryId === 'string' ? source.categoryId : 'cat_default',
        price: Number(source.price) || 0,
        costPrice: Number(source.costPrice) || 0,
        stock: Number(source.stock) || 0,
        minStockAlert: Number(source.minStockAlert) || 10,
        barcode: typeof source.barcode === 'string' ? source.barcode : undefined,
        imageUrl: typeof source.imageUrl === 'string' ? source.imageUrl : undefined,
        description: typeof source.description === 'string' ? source.description : undefined,
        isActive: true,
      }

      const createRes = await apiClient.post<ApiResponse<Record<string, unknown>>>(
        `/merchant/outlets/${outletId}/fnb/products`,
        payload,
      )
      const created = unwrapApiResponse(createRes.data)
      return mapToProduct(created)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: productKeys.lists() })
    },
  })
}
