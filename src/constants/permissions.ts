import type { UserRole } from '@/types/auth'

// Mirrors the backend Permission enum; the server stays the authority (denied = 404).
export type Permission =
  | 'CATALOG_EDIT'
  | 'CATALOG_PRICE'
  | 'CATALOG_ARCHIVE'
  | 'RECIPE_MANAGE'
  | 'INVENTORY_ITEM_CREATE'
  | 'INVENTORY_ITEM_MANAGE'
  | 'STOCK_MOVE'
  | 'STOCK_ADJUST'
  | 'PURCHASE_RECORD'
  | 'ORDER_DISCOUNT'
  | 'ORDER_DISCOUNT_UNCAPPED'
  | 'ORDER_REFUND'
  | 'DASHBOARD_VIEW'
  | 'REPORT_VIEW'
  | 'OUTLET_MANAGE'
  | 'STAFF_MANAGE'
  | 'SETTINGS_MANAGE'
  | 'SUBSCRIPTION_MANAGE'
  | 'TRANSACTION_EXPORT'
  | 'PLATFORM_MANAGE'

const OWNER_PERMISSIONS: Permission[] = [
  'CATALOG_EDIT',
  'CATALOG_PRICE',
  'CATALOG_ARCHIVE',
  'RECIPE_MANAGE',
  'INVENTORY_ITEM_CREATE',
  'INVENTORY_ITEM_MANAGE',
  'STOCK_MOVE',
  'STOCK_ADJUST',
  'PURCHASE_RECORD',
  'ORDER_DISCOUNT',
  'ORDER_DISCOUNT_UNCAPPED',
  'ORDER_REFUND',
  'DASHBOARD_VIEW',
  'REPORT_VIEW',
  'OUTLET_MANAGE',
  'STAFF_MANAGE',
  'SETTINGS_MANAGE',
  'SUBSCRIPTION_MANAGE',
  'TRANSACTION_EXPORT',
]

export const ROLE_PERMISSIONS: Record<UserRole, Permission[]> = {
  SUPERADMIN: ['PLATFORM_MANAGE'],
  OWNERMERCHANT: OWNER_PERMISSIONS,
  CASHIER: [
    'CATALOG_EDIT',
    'INVENTORY_ITEM_CREATE',
    'STOCK_MOVE',
    'PURCHASE_RECORD',
    'ORDER_DISCOUNT',
  ],
}

export function can(role: UserRole | null | undefined, permission: Permission): boolean {
  return !!role && ROLE_PERMISSIONS[role].includes(permission)
}
