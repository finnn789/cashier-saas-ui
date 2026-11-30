/**
 * KedaiMbo Design System - Single Source of Truth Theme Tokens
 * Sourced directly from Stitch with Google Design System (Nexa / KedaiMbo Merchant Utility)
 */

export const themeColors = {
  // Primary: Warm Olive brand identity
  primary: '#53613c',
  primaryHover: '#455132',
  primaryActive: '#3b462a',
  primaryContainer: '#6b7a53',
  onPrimary: '#ffffff',
  onPrimaryContainer: '#faffe9',
  primaryFixed: '#d8e9ba',
  primaryFixedDim: '#bccca0',
  onPrimaryFixed: '#131f03',
  onPrimaryFixedVariant: '#3e4b29',

  // Secondary: Warm Taupe / Khaki for secondary actions & metadata
  secondary: '#655e51',
  secondaryHover: '#544e43',
  secondaryContainer: '#e9dece',
  onSecondary: '#ffffff',
  onSecondaryContainer: '#696255',
  secondaryFixed: '#ece1d1',
  secondaryFixedDim: '#cfc5b5',
  onSecondaryFixed: '#201b11',
  onSecondaryFixedVariant: '#4c463a',

  // Tertiary: Warm Bronze / Caramel accents
  tertiary: '#7d5325',
  tertiaryContainer: '#996b3b',
  onTertiary: '#ffffff',
  onTertiaryContainer: '#fffbff',
  tertiaryFixed: '#ffdcbd',
  tertiaryFixedDim: '#f4bc84',
  onTertiaryFixed: '#2c1600',
  onTertiaryFixedVariant: '#643e11',

  // Surfaces: Light Cream Canvas & White Cards
  background: '#fbf9f4',
  surface: '#fbf9f4',
  surfaceCard: '#ffffff',
  surfaceBright: '#fbf9f4',
  surfaceDim: '#dbdad5',
  surfaceContainerLowest: '#ffffff',
  surfaceContainerLow: '#f5f3ee',
  surfaceContainer: '#f0eee9',
  surfaceContainerHigh: '#eae8e3',
  surfaceContainerHighest: '#e4e2dd',
  surfaceVariant: '#e4e2dd',

  // Text / Typography colors
  onSurface: '#1b1c19',
  onSurfaceVariant: '#655e51',
  onBackground: '#1b1c19',

  // Outlines / Borders
  outline: '#76786d',
  outlineVariant: '#e4e2dd',
  outlineSubtle: 'rgba(228, 226, 221, 0.6)',

  // Inverse (Dark surfaces)
  inverseSurface: '#30312e',
  inverseOnSurface: '#f2f1ec',
  inversePrimary: '#bccca0',

  // Status & Feedback
  error: '#ba1a1a',
  errorContainer: '#ffdad6',
  onError: '#ffffff',
  onErrorContainer: '#93000a',
  success: '#53613c',
  warning: '#7d5325',

  // Dedicated Dark Mode Palette (Warm Earthy Charcoal, not harsh cold slate)
  dark: {
    background: '#181a15',
    surface: '#181a15',
    surfaceCard: '#20221c',
    surfaceContainerLow: '#23261f',
    surfaceContainer: '#2a2d25',
    surfaceContainerHigh: '#32362d',
    surfaceContainerHighest: '#3b3f35',
    onSurface: '#f2f1ec',
    onSurfaceVariant: '#cfc5b5',
    outline: '#55584e',
    outlineVariant: '#3b3e35',
  },
} as const

export type ThemeColors = typeof themeColors
export default themeColors
