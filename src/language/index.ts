import { id, type TranslationDictionary } from './id'
import { en } from './en'

export const dictionaries = {
  'id-ID': id,
  'en-US': en,
} as const

export type LocaleKey = keyof typeof dictionaries

export function getDictionary(locale: LocaleKey): TranslationDictionary {
  return dictionaries[locale] || id
}

export * from './id'
