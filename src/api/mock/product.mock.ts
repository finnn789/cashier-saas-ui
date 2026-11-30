import type {
  Product,
  ProductFilterParams,
  CreateProductInput,
  UpdateProductInput,
  FnbCategory,
  CreateFnbCategoryInput,
} from '@/types/product'
import type { PaginatedResponse } from '@/types/common'
import { INITIAL_MOCK_PRODUCTS } from '../mockData'

const MOCK_STORAGE_KEY = 'cashier_saas_products_mock_v3'

function getStoredProducts(): Product[] {
  try {
    const raw = localStorage.getItem(MOCK_STORAGE_KEY)
    if (raw) {
      const parsed: Product[] = JSON.parse(raw)
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed
      }
    }
    localStorage.setItem(MOCK_STORAGE_KEY, JSON.stringify(INITIAL_MOCK_PRODUCTS))
    return INITIAL_MOCK_PRODUCTS
  } catch {
    return INITIAL_MOCK_PRODUCTS
  }
}

function setStoredProducts(products: Product[]) {
  localStorage.setItem(MOCK_STORAGE_KEY, JSON.stringify(products))
}

// In-memory (reset on reload), same style as the other mock adapters
let mockCategories: FnbCategory[] = [
  { id: 'cat_food', name: 'Makanan Utama', displayOrder: 1, archived: false },
  { id: 'cat_bev', name: 'Minuman Dingin / Kopi', displayOrder: 2, archived: false },
  { id: 'cat_snack', name: 'Cemilan & Snack', displayOrder: 3, archived: false },
  { id: 'cat_dessert', name: 'Dessert & Manis', displayOrder: 4, archived: false },
  { id: 'cat_retail', name: 'Paket Bundling & Retail', displayOrder: 5, archived: false },
]

export const mockProductAdapter = {
  async getCategories(): Promise<FnbCategory[]> {
    return mockCategories.filter((c) => !c.archived).sort((a, b) => a.displayOrder - b.displayOrder)
  },

  async createCategory(payload: CreateFnbCategoryInput): Promise<FnbCategory> {
    const created: FnbCategory = {
      id: `cat_mock_${Date.now()}`,
      name: payload.name,
      displayOrder: payload.displayOrder || 1,
      archived: false,
    }
    mockCategories = [...mockCategories, created]
    return created
  },

  async updateCategory(id: string, data: CreateFnbCategoryInput): Promise<FnbCategory> {
    const current = mockCategories.find((c) => c.id === id)
    if (!current) throw new Error('Kategori tidak ditemukan')
    const updated = { ...current, name: data.name, displayOrder: data.displayOrder || current.displayOrder }
    mockCategories = mockCategories.map((c) => (c.id === id ? updated : c))
    return updated
  },

  async archiveCategory(id: string): Promise<void> {
    mockCategories = mockCategories.map((c) => (c.id === id ? { ...c, archived: true } : c))
  },

  async getProducts(params: ProductFilterParams = {}): Promise<PaginatedResponse<Product>> {
    await new Promise((resolve) => setTimeout(resolve, 50))
    let list = getStoredProducts()

    // Filter: Category
    if (params.category && params.category !== 'ALL') {
      list = list.filter((item) => item.category === params.category)
    }

    // Filter: Status
    if (params.status && params.status !== 'ALL') {
      if (params.status === 'ACTIVE') list = list.filter((item) => item.isActive)
      if (params.status === 'INACTIVE') list = list.filter((item) => !item.isActive)
      if (params.status === 'LOW_STOCK') list = list.filter((item) => item.stock <= item.minStockAlert)
    }

    // Filter: Search
    if (params.search) {
      const s = params.search.toLowerCase()
      list = list.filter(
        (item) =>
          item.name.toLowerCase().includes(s) ||
          item.sku.toLowerCase().includes(s) ||
          (item.barcode && item.barcode.includes(s)),
      )
    }

    // Sorting
    if (params.sortBy) {
      if (params.sortBy === 'bestseller') {
        list = [...list].sort((a, b) => (b.reviewCount || 0) - (a.reviewCount || 0))
      } else if (params.sortBy === 'price_asc') {
        list = [...list].sort((a, b) => a.price - b.price)
      } else if (params.sortBy === 'price_desc') {
        list = [...list].sort((a, b) => b.price - a.price)
      } else if (params.sortBy === 'margin') {
        list = [...list].sort((a, b) => {
          const marginA = (a.price - a.costPrice) / (a.price || 1)
          const marginB = (b.price - b.costPrice) / (b.price || 1)
          return marginB - marginA
        })
      } else if (params.sortBy === 'name_asc') {
        list = [...list].sort((a, b) => a.name.localeCompare(b.name))
      } else if (params.sortBy === 'newest') {
        list = [...list].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      }
    }

    // Pagination
    const page = Number(params.page) || 1
    const limit = Number(params.limit) || 10
    const totalItems = list.length
    const totalPages = Math.ceil(totalItems / limit) || 1
    const startIndex = (page - 1) * limit
    const paginatedItems = list.slice(startIndex, startIndex + limit)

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
  },

  async getProduct(id: string): Promise<Product> {
    const list = getStoredProducts()
    const found = list.find((p) => p.id === id)
    if (!found) throw new Error('Produk tidak ditemukan')
    return found
  },

  async createProduct(payload: CreateProductInput): Promise<Product> {
    await new Promise((resolve) => setTimeout(resolve, 50))
    const list = getStoredProducts()
    const newProduct: Product = {
      ...payload,
      id: 'prd_' + Math.random().toString(36).substring(2, 9),
      sku: payload.sku || `FNB-${Math.floor(100 + Math.random() * 900)}`,
      category: payload.category || 'FOOD',
      costPrice: payload.costPrice ?? Math.round(payload.price * 0.4),
      stock: payload.stock ?? 50,
      minStockAlert: payload.minStockAlert ?? 10,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
    setStoredProducts([newProduct, ...list])
    return newProduct
  },

  async updateProduct(id: string, data: UpdateProductInput): Promise<Product> {
    await new Promise((resolve) => setTimeout(resolve, 50))
    const list = getStoredProducts()
    const index = list.findIndex((p) => p.id === id)
    if (index === -1) throw new Error('Produk tidak ditemukan')
    const updated: Product = {
      ...list[index],
      ...data,
      channels:
        data.isActive !== undefined
          ? data.isActive
            ? ['POS Kasir', 'QR Meja']
            : ['Off Dapur']
          : (data.channels ?? list[index].channels),
      updatedAt: new Date().toISOString(),
    }
    list[index] = updated
    setStoredProducts(list)
    return updated
  },

  async deleteProduct(id: string): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve, 50))
    const list = getStoredProducts().filter((p) => p.id !== id)
    setStoredProducts(list)
  },

  async bulkUpdateStatus(ids: string[], isActive: boolean): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve, 50))
    const list = getStoredProducts().map((item) => {
      if (ids.includes(item.id)) {
        return {
          ...item,
          isActive,
          channels: isActive ? ['POS Kasir', 'QR Meja'] : ['Off Dapur'],
          updatedAt: new Date().toISOString(),
        }
      }
      return item
    })
    setStoredProducts(list)
  },

  async duplicateProduct(sourceId: string): Promise<Product> {
    await new Promise((resolve) => setTimeout(resolve, 50))
    const list = getStoredProducts()
    const source = list.find((p) => p.id === sourceId)
    if (!source) throw new Error('Produk sumber tidak ditemukan')
    const rand = Math.floor(100 + Math.random() * 900)
    const duplicated: Product = {
      ...source,
      id: 'prd_' + Math.random().toString(36).substring(2, 9),
      sku: `${source.sku}-CPY${rand}`,
      name: `${source.name} (Salinan)`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
    setStoredProducts([duplicated, ...list])
    return duplicated
  },
}
