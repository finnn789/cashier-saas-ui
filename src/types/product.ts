import type { BaseQueryParams } from './common'
export * from './inventory'

export type ProductCategory = 'FOOD' | 'BEVERAGE' | 'SNACK' | 'DESSERT' | 'RETAIL' | string

export interface FnbCategory {
  id: string
  name: string
  displayOrder: number
  archived: boolean
}

export interface CreateFnbCategoryInput {
  name: string
  displayOrder?: number
}

export interface Product {
  id: string
  sku: string
  name: string
  category: ProductCategory
  categoryId?: string
  categoryName?: string
  price: number
  costPrice: number
  stock: number
  minStockAlert: number
  barcode?: string
  imageUrl?: string
  description?: string
  variantsSummary?: string
  outOfStockReason?: string
  channels?: string[]
  rating?: number
  reviewCount?: number
  isFavorite?: boolean
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface CreateProductInput {
  name: string // max 160
  categoryId: string // always required by backend
  price: number // >= 0
  sku?: string
  category?: ProductCategory
  displayOrder?: number
  priceChangeReason?: string
  costPrice?: number
  stock?: number
  minStockAlert?: number
  barcode?: string
  imageUrl?: string
  description?: string // max 1000
  variantsSummary?: string
  channels?: string[]
  isActive: boolean
}

export type UpdateProductInput = Partial<CreateProductInput>

export interface ProductFilterParams extends BaseQueryParams {
  category?: ProductCategory | 'ALL'
  status?: 'ALL' | 'ACTIVE' | 'INACTIVE' | 'LOW_STOCK'
  minPrice?: number
  maxPrice?: number
  sortBy?: 'bestseller' | 'price_asc' | 'price_desc' | 'margin' | 'newest' | 'name_asc'
}
