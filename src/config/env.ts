type ClientEnv = Record<string, string | undefined>

function positiveInteger(value: string | undefined, fallback: number, key: string): number {
  if (value === undefined || value === '') return fallback
  const parsed = Number(value)
  if (!Number.isSafeInteger(parsed) || parsed <= 0) {
    throw new Error(`${key} harus berupa bilangan bulat positif`)
  }
  return parsed
}

function booleanValue(value: string | undefined, fallback: boolean, key: string): boolean {
  if (value === undefined || value === '') return fallback
  if (value === 'true') return true
  if (value === 'false') return false
  throw new Error(`${key} harus bernilai true atau false`)
}

export function parseClientConfig(values: ClientEnv) {
  const rawUrl = values.VITE_API_BASE_URL || '/api/v1'
  if (!rawUrl.startsWith('/') && !/^https?:\/\//.test(rawUrl)) {
    throw new Error('VITE_API_BASE_URL harus berupa path /api atau URL HTTP(S)')
  }
  if (rawUrl.startsWith('//')) throw new Error('VITE_API_BASE_URL tidak valid')
  if (/^https?:\/\//.test(rawUrl)) {
    const url = new URL(rawUrl)
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.search || url.hash) {
      throw new Error('VITE_API_BASE_URL tidak valid')
    }
  }
  const apiMode = values.VITE_API_MODE || 'remote'
  if (apiMode !== 'remote' && apiMode !== 'mock') {
    throw new Error('VITE_API_MODE harus remote atau mock')
  }
  const contactWhatsapp = values.VITE_CONTACT_WHATSAPP || ''
  if (contactWhatsapp && !/^[1-9]\d{7,14}$/.test(contactWhatsapp)) {
    throw new Error('VITE_CONTACT_WHATSAPP harus berupa angka format internasional tanpa + (8-15 digit)')
  }
  return {
    contactWhatsapp,
    apiUrl: rawUrl.replace(/\/$/, ''),
    apiTimeoutMs: positiveInteger(values.VITE_API_TIMEOUT_MS, 15_000, 'VITE_API_TIMEOUT_MS'),
    withCredentials: booleanValue(values.VITE_API_WITH_CREDENTIALS, true, 'VITE_API_WITH_CREDENTIALS'),
    queryStaleTimeMs: positiveInteger(values.VITE_QUERY_STALE_TIME_MS, 30_000, 'VITE_QUERY_STALE_TIME_MS'),
    queryGcTimeMs: positiveInteger(values.VITE_QUERY_GC_TIME_MS, 600_000, 'VITE_QUERY_GC_TIME_MS'),
    persistPublicCache: booleanValue(values.VITE_PERSIST_PUBLIC_CACHE, false, 'VITE_PERSIST_PUBLIC_CACHE'),
    apiMode,
  }
}

export const env = {
  ...parseClientConfig(import.meta.env),
  isDev: import.meta.env.DEV,
}

if (env.apiMode === 'mock' && !env.isDev) {
  throw new Error('VITE_API_MODE=mock hanya boleh di development')
}
