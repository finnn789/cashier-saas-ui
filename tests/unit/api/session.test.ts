import { describe, expect, it } from 'vitest'
import { userFromAccessToken } from '@/api/session'

function jwt(claims: object) {
  return `header.${btoa(JSON.stringify(claims))}.signature`
}

describe('userFromAccessToken', () => {
  it('derives display identity and outlet scope from backend JWT claims', () => {
    expect(userFromAccessToken(jwt({ sub: 'u1', email: 'owner@example.test', roles: ['OWNERMERCHANT'], tenant_id: 't1', outlet_id: 'o1' })))
      .toMatchObject({ id: 'u1', role: 'OWNERMERCHANT', storeId: 't1', outletId: 'o1' })
  })

  it('does not treat account-scoped token as an outlet session', () => {
    expect(userFromAccessToken(jwt({ sub: 'u2', email: 'a@example.test', scope: 'ACCOUNT' })))
      .toMatchObject({ id: 'u2', role: null, storeId: null })
  })

  it('handles string role and maps OWNER to OWNERMERCHANT', () => {
    expect(userFromAccessToken(jwt({ sub: 'u3', email: 'owner@example.test', role: 'OWNER', tenant_id: 't1' })))
      .toMatchObject({ id: 'u3', role: 'OWNERMERCHANT', storeId: 't1' })
  })

  it('rejects malformed tokens', () => {
    expect(() => userFromAccessToken('mock_jwt_token')).toThrow()
  })
})
