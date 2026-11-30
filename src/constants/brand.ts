/**
 * KedaiMbo Brand System - Single Source of Truth
 * Controls all product titles, brand names, subheadings, and identity metadata across the application.
 */

export const BRAND_CONFIG = {
  name: 'KedaiMbo',
  shortName: 'KedaiMbo',
  tagline: 'Calm Commerce',
  subtagline: 'SaaS Kelola Usaha',
  badge: 'POS SaaS',
  company: 'KedaiMbo SaaS UMKM Indonesia',
  copyright: '© 2026 KedaiMbo UMKM Indonesia. Aman, Bersahabat & Terpercaya.',
  domain: 'kedaimbo.id',
  supportEmail: 'support@kedaimbo.id',
  supportPhone: '+62 812-3456-7890',
  defaultStoreName: 'KedaiMbo Cabang Utama',
  version: '2.4.0',
} as const

// Primary title constant as requested (Supports both PRODUCT_TITLE and TitleProduct)
export const PRODUCT_TITLE: string = BRAND_CONFIG.name
export const TitleProduct: string = BRAND_CONFIG.name
export const PRODUCT_TAGLINE: string = BRAND_CONFIG.tagline
export const PRODUCT_SUBTITLE: string = BRAND_CONFIG.subtagline
export const PRODUCT_BADGE: string = BRAND_CONFIG.badge
export const PRODUCT_COPYRIGHT: string = BRAND_CONFIG.copyright
