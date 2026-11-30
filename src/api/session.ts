import type { User, UserRole } from '@/types/auth'

let accessToken: string | null = null

export function getAccessToken(): string | null {
  return accessToken
}

export function setAccessToken(token: string | null): void {
  accessToken = token
}

const PLATFORM_SESSION_KEY = 'cashier_saas_platform_session'

/** Penanda non-rahasia: sesi ini masuk sebagai SUPERADMIN, jadi refresh harus memanggil /auth/platform lagi. */
export function isPlatformSession(): boolean {
  try {
    return sessionStorage.getItem(PLATFORM_SESSION_KEY) === '1'
  } catch {
    return false
  }
}

export function setPlatformSession(active: boolean): void {
  try {
    if (active) sessionStorage.setItem(PLATFORM_SESSION_KEY, '1')
    else sessionStorage.removeItem(PLATFORM_SESSION_KEY)
  } catch {
    // sessionStorage tidak tersedia: refresh kembali ke token ACCOUNT.
  }
}

export function getTokenExpirationMs(token: string): number | null {
  try {
    const encoded = token.split('.')[1]
    const claims = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(encoded.replace(/-/g, '+').replace(/_/g, '/')), (char) => char.charCodeAt(0)))) as Record<string, unknown>
    if (typeof claims.exp === 'number') {
      return claims.exp * 1000
    }
    return null
  } catch {
    return null
  }
}

// Claims are for UI display only; the backend remains responsible for JWT validation and authorization.
export function userFromAccessToken(token: string): User {
  try {
    const encoded = token.split('.')[1]
    const claims = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(encoded.replace(/-/g, '+').replace(/_/g, '/')), (char) => char.charCodeAt(0)))) as Record<string, unknown>
    if (typeof claims.sub !== 'string' || typeof claims.email !== 'string') throw new Error('Missing claims')
    const roles: UserRole[] = ['SUPERADMIN', 'OWNERMERCHANT', 'CASHIER']
    const tokenRoles = claims.roles
    let role: UserRole | null = null
    if (Array.isArray(tokenRoles)) {
      if (tokenRoles.includes('OWNER') || tokenRoles.includes('OWNERMERCHANT')) {
        role = 'OWNERMERCHANT'
      } else {
        role = roles.find((candidate) => tokenRoles.includes(candidate)) || null
      }
    } else if (typeof claims.role === 'string') {
      if (claims.role === 'OWNER' || claims.role === 'OWNERMERCHANT') {
        role = 'OWNERMERCHANT'
      } else if (roles.includes(claims.role as UserRole)) {
        role = claims.role as UserRole
      }
    }
    return {
      id: claims.sub,
      name: claims.email.split('@')[0],
      email: claims.email,
      role,
      storeName: '',
      storeId: typeof claims.tenant_id === 'string' ? claims.tenant_id : null,
      outletId: typeof claims.outlet_id === 'string' ? claims.outlet_id : null,
    }
  } catch {
    throw new Error('Token akses dari server tidak valid')
  }
}
