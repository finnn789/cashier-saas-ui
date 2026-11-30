import { describe, expect, it } from 'vitest'
import { en } from '@/language/en'
import { getDictionary, id, type LocaleKey } from '@/language'

type Leaf = { path: string; value: unknown }

// Kumpulkan semua path (objek & array). Array: "path.length=N" + per indeks "path[i]".
function walk(node: unknown, path: string, paths: string[], leaves: Leaf[]): void {
  if (Array.isArray(node)) {
    paths.push(`${path}.length=${node.length}`)
    node.forEach((item, i) => walk(item, `${path}[${i}]`, paths, leaves))
  } else if (node !== null && typeof node === 'object') {
    for (const [k, v] of Object.entries(node)) walk(v, path ? `${path}.${k}` : k, paths, leaves)
  } else {
    paths.push(path)
    leaves.push({ path, value: node })
  }
}

function collect(dict: unknown) {
  const paths: string[] = []
  const leaves: Leaf[] = []
  walk(dict, '', paths, leaves)
  return { paths, leaves }
}

const placeholders = (s: string) =>
  [...new Set([...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]))].sort()

const idC = collect(id)
const enC = collect(en)

describe('i18n dictionaries', () => {
  it('key paths are identical between id and en', () => {
    const idSet = new Set(idC.paths)
    const enSet = new Set(enC.paths)
    const onlyId = idC.paths.filter((p) => !enSet.has(p))
    const onlyEn = enC.paths.filter((p) => !idSet.has(p))
    expect({ onlyId, onlyEn }).toEqual({ onlyId: [], onlyEn: [] })
    expect(idC.paths.length).toBeGreaterThan(100)
  })

  it.each([
    ['id', idC],
    ['en', enC],
  ] as const)('%s: every leaf is a non-empty string', (_name, c) => {
    const bad = c.leaves
      .filter((l) => typeof l.value !== 'string' || l.value.trim() === '')
      .map((l) => l.path)
    expect(bad).toEqual([])
  })

  it('placeholders match between id and en at the same path', () => {
    const enMap = new Map(enC.leaves.map((l) => [l.path, l.value]))
    const mismatches: string[] = []
    for (const { path, value } of idC.leaves) {
      const other = enMap.get(path)
      if (typeof value !== 'string' || typeof other !== 'string') continue
      const a = placeholders(value)
      const b = placeholders(other)
      if (a.join(',') !== b.join(',')) mismatches.push(`${path}: id{${a}} vs en{${b}}`)
    }
    expect(mismatches).toEqual([])
  })

  it('getDictionary returns distinct dictionaries per locale', () => {
    expect(getDictionary('id-ID')).toBe(id)
    expect(getDictionary('en-US')).toBe(en)
    expect(getDictionary('id-ID')).not.toBe(getDictionary('en-US'))
    expect(getDictionary('id-ID').validation.emailInvalid).not.toBe(
      getDictionary('en-US').validation.emailInvalid,
    )
  })

  it('unknown locale falls back to id', () => {
    expect(getDictionary('fr-FR' as LocaleKey)).toBe(id)
  })

  it('INFO: leaves where en === id in user-facing sections (not asserted)', () => {
    const sections = [
      'landing',
      'auth',
      'onboarding',
      'notFound',
      'components',
      'validation',
      'outletSwitcher',
    ]
    const enMap = new Map(enC.leaves.map((l) => [l.path, l.value]))
    const same = idC.leaves
      .filter((l) => sections.some((s) => l.path === s || l.path.startsWith(`${s}.`)))
      .filter((l) => enMap.get(l.path) === l.value)
      .map((l) => `${l.path} = ${JSON.stringify(l.value)}`)
    console.info(`[i18n] ${same.length} leaf en===id:\n${same.join('\n')}`)
    expect(Array.isArray(same)).toBe(true)
  })
})
