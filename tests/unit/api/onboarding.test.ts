import { describe, expect, it, vi, beforeEach } from 'vitest'
import { apiClient } from '@/api/client'
import {
  getOnboardingStatus,
  chooseOnboardingIntent,
  startFreeTier,
  completeBusinessProfile,
} from '@/api/onboarding.api'

vi.mock('@/config/env', () => ({
  env: {
    apiMode: 'remote',
    apiUrl: 'http://localhost:8080/api',
  },
}))

vi.mock('@/api/client', () => ({
  apiClient: {
    get: vi.fn(),
    put: vi.fn(),
    post: vi.fn(),
  },
}))

describe('Onboarding API', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('getOnboardingStatus returns unpacked status payload', async () => {
    vi.mocked(apiClient.get).mockResolvedValueOnce({
      data: {
        success: true,
        code: 200,
        data: {
          accountStatus: 'PENDING_PROFILE',
          nextStep: 'CHOOSE_INTENT',
        },
      },
    } as never)

    const status = await getOnboardingStatus()
    expect(status).toEqual({
      accountStatus: 'PENDING_PROFILE',
      nextStep: 'CHOOSE_INTENT',
    })
    expect(apiClient.get).toHaveBeenCalledWith('/onboarding/status')
  })

  it('getOnboardingStatus returns ACTIVE status with SELECT_MERCHANT_OUTLET', async () => {
    vi.mocked(apiClient.get).mockResolvedValueOnce({
      data: {
        success: true,
        code: 200,
        data: {
          accountStatus: 'ACTIVE',
          intent: 'OWNER',
          nextStep: 'SELECT_MERCHANT_OUTLET',
        },
      },
    } as never)

    const status = await getOnboardingStatus()
    expect(status).toEqual({
      accountStatus: 'ACTIVE',
      intent: 'OWNER',
      nextStep: 'SELECT_MERCHANT_OUTLET',
    })
    expect(apiClient.get).toHaveBeenCalledWith('/onboarding/status')
  })

  it('chooseOnboardingIntent sends selected intent via PUT', async () => {
    vi.mocked(apiClient.put).mockResolvedValueOnce({
      data: {
        success: true,
        code: 200,
        data: {
          accountStatus: 'PENDING_PROFILE',
          intent: 'OWNER',
          nextStep: 'START_FREETIER',
        },
      },
    } as never)

    const result = await chooseOnboardingIntent('OWNER')
    expect(result.intent).toBe('OWNER')
    expect(result.nextStep).toBe('START_FREETIER')
    expect(apiClient.put).toHaveBeenCalledWith('/onboarding/intent', { intent: 'OWNER' })
  })

  it('startFreeTier posts businessTypeCode with Idempotency-Key header', async () => {
    vi.mocked(apiClient.post).mockResolvedValueOnce({
      data: {
        success: true,
        code: 201,
        data: {
          tenantId: 'tenant-123',
        },
      },
    } as never)

    const result = await startFreeTier('FNB')
    expect(result.tenantId).toBe('tenant-123')
    expect(apiClient.post).toHaveBeenCalledWith(
      '/onboarding/freetier',
      { businessTypeCode: 'FNB' },
      expect.objectContaining({
        headers: expect.objectContaining({
          'Idempotency-Key': expect.any(String),
        }),
      })
    )
  })

  it('completeBusinessProfile sends profile data to tenant-scoped endpoint', async () => {
    vi.mocked(apiClient.post).mockResolvedValueOnce({
      data: {
        success: true,
        code: 201,
        data: {
          accessToken: 'jwt-merchant-token',
          tokenType: 'Bearer',
          expiresAt: '2026-10-02T12:00:00Z',
          tenantId: 'tenant-123',
          outletId: 'outlet-456',
          role: 'OWNERMERCHANT',
        },
      },
    } as never)

    const session = await completeBusinessProfile('tenant-123', {
      businessName: 'Tombo Ati',
      outletName: 'Tombo Ati Pusat',
      address: 'Jl. Merdeka No. 10',
      phoneNumber: '081234567890',
      timeZone: 'Asia/Jakarta',
    })

    expect(session.role).toBe('OWNERMERCHANT')
    expect(session.accessToken).toBe('jwt-merchant-token')
    expect(apiClient.post).toHaveBeenCalledWith(
      '/onboarding/tenant-123/business-profile',
      expect.objectContaining({
        businessName: 'Tombo Ati',
        outletName: 'Tombo Ati Pusat',
      })
    )
  })
})
