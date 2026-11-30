import type { CashierInvitation, StaffMember, StaffPasswordReset } from '@/types/staff'
import { ApiErrorResponse } from '../response'

let staff: StaffMember[] = [
  { userId: 'staff_1', fullName: 'Sari Kasir', email: 'sari@example.com', phoneNumber: '081234567890', active: true, joinedAt: '2026-10-01T08:00:00Z' },
  { userId: 'staff_2', fullName: 'Budi Kasir', email: 'budi@example.com', phoneNumber: null, active: false, joinedAt: '2026-10-15T08:00:00Z' },
]

function setActive(userId: string, active: boolean): StaffMember {
  const member = staff.find((s) => s.userId === userId)
  if (!member) throw new ApiErrorResponse('Kasir tidak ditemukan', { status: 404 })
  member.active = active
  return { ...member }
}

export const mockStaffAdapter = {
  list: (): StaffMember[] => staff.map((s) => ({ ...s })),
  deactivate: (userId: string) => setActive(userId, false),
  reactivate: (userId: string) => setActive(userId, true),
  resetPassword: (userId: string): StaffPasswordReset => {
    return { userId, temporaryPassword: 'Mock-Temp-Pass-123' }
  },
  invite: (email: string): CashierInvitation => ({
    tenantId: 'mock-tenant-id',
    outletId: 'outlet_demo',
    email,
    code: 'mock-invitation-code-0000000000000000000000',
    expiresAt: new Date(Date.now() + 86400000).toISOString(),
  }),
}
