import type { AuthResponse, MerchantOutletChoice, SelectMerchantInput, User } from '@/types/auth'
import { AUTH_TOKEN_KEY, AUTH_USER_KEY } from '../client'
import { setAccessToken } from '../session'
import { INITIAL_MOCK_USER } from '../mockData'

export const mockAuthAdapter = {
  createDemoSession(): AuthResponse {
    return {
      accessToken: 'mock_demo_token_' + Date.now(),
      tokenType: 'Bearer',
      expiresAt: new Date(Date.now() + 86400000).toISOString(),
      nextStep: 'DASHBOARD',
    }
  },

  createRegisterSession(): AuthResponse {
    return {
      accessToken: 'mock_register_token_' + Date.now(),
      tokenType: 'Bearer',
      expiresAt: new Date(Date.now() + 86400000).toISOString(),
      nextStep: 'COMPLETE_ONBOARDING',
    }
  },

  getOutlets(): MerchantOutletChoice[] {
    return [
      {
        tenantId: 'str_99',
        businessName: 'Kopi Nusantara & Dapur Nusantara',
        outletId: 'outlet_demo',
        outletName: 'Cabang Senopati (Utama)',
        role: 'OWNERMERCHANT',
      },
      {
        tenantId: 'str_99',
        businessName: 'Kopi Nusantara & Dapur Nusantara',
        outletId: 'outlet_kemang',
        outletName: 'Cabang Kemang',
        role: 'OWNERMERCHANT',
      },
    ]
  },

  selectMerchantDirect(tenantId: string, outletId: string): AuthResponse {
    const storedUser = localStorage.getItem(AUTH_USER_KEY)
    const user: User = storedUser ? (JSON.parse(storedUser) as User) : { ...INITIAL_MOCK_USER }
    user.storeId = tenantId
    user.outletId = outletId
    user.role = 'OWNERMERCHANT'
    if (outletId === 'outlet_kemang') {
      user.storeName = 'Cabang Kemang'
    } else {
      user.storeName = 'Cabang Senopati (Utama)'
    }

    const mockSession: AuthResponse = {
      accessToken: 'mock_jwt_token_scoped_' + Date.now(),
      tokenType: 'Bearer',
      expiresAt: new Date(Date.now() + 86400000).toISOString(),
      tenantId,
      outletId,
      role: 'OWNERMERCHANT',
      nextStep: 'OPERATE',
    }

    localStorage.setItem(AUTH_USER_KEY, JSON.stringify(user))
    localStorage.setItem(AUTH_TOKEN_KEY, mockSession.accessToken)
    setAccessToken(mockSession.accessToken)
    return mockSession
  },

  selectMerchant(payload: SelectMerchantInput): { session: AuthResponse; user: User } {
    const storedUser = localStorage.getItem(AUTH_USER_KEY)
    const user: User = storedUser ? (JSON.parse(storedUser) as User) : { ...INITIAL_MOCK_USER }
    user.storeId = payload.tenantId
    user.outletId = payload.outletId
    user.role = 'OWNERMERCHANT'
    if (payload.outletId === 'outlet_kemang') {
      user.storeName = 'Cabang Kemang'
    } else {
      user.storeName = 'Cabang Senopati (Utama)'
    }

    const session: AuthResponse = {
      accessToken: 'mock_jwt_token_scoped_' + Date.now(),
      tokenType: 'Bearer',
      expiresAt: new Date(Date.now() + 86400000).toISOString(),
      tenantId: payload.tenantId,
      outletId: payload.outletId,
      role: 'OWNERMERCHANT',
      nextStep: 'OPERATE',
    }

    localStorage.setItem(AUTH_USER_KEY, JSON.stringify(user))
    localStorage.setItem(AUTH_TOKEN_KEY, session.accessToken)

    return { session, user }
  },
}
