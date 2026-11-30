export interface StaffMember {
  userId: string
  fullName: string
  email: string
  phoneNumber?: string | null
  active: boolean
  joinedAt: string
}

export interface StaffPasswordReset {
  userId: string
  temporaryPassword: string
}

export interface CashierInvitation {
  tenantId: string
  outletId: string
  email: string
  code: string
  expiresAt: string
}
