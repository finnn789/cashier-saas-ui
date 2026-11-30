export type UserRole = 'SUPERADMIN' | 'OWNERMERCHANT' | 'CASHIER'

export interface User {
  id: string
  name: string
  email: string
  role: UserRole | null
  storeName: string
  storeId: string | null
  outletId?: string | null
  avatarUrl?: string
}

export interface AuthResponse {
  accessToken: string
  tokenType: string
  expiresAt: string
  role?: UserRole | null
  tenantId?: string | null
  outletId?: string | null
  nextStep?: string | null
}

export interface LoginCredentials {
  email: string
  password: string
}

export interface MerchantOutletChoice {
  tenantId: string
  businessName: string
  outletId: string
  outletName: string
  role: UserRole
}

export interface SelectMerchantInput {
  tenantId: string
  outletId: string
}

