import React from 'react'
import { Link } from 'react-router-dom'
import { PRODUCT_TITLE, PRODUCT_SUBTITLE } from '@/constants/brand'
import { cn } from '@/utils/cn'

export interface BrandLogoProps {
  /** Display variant */
  variant?: 'full' | 'icon-only' | 'text-only'
  /** Size preset */
  size?: 'sm' | 'md' | 'lg' | 'xl'
  /** Show secondary subtitle / tagline */
  showSubtitle?: boolean
  /** Custom subtitle override */
  subtitle?: string
  /** Destination route if logo is clickable */
  to?: string
  /** Additional CSS class names */
  className?: string
  /** Icon container custom class */
  iconClassName?: string
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  variant = 'full',
  size = 'md',
  showSubtitle = false,
  subtitle = PRODUCT_SUBTITLE,
  to,
  className,
  iconClassName,
}) => {
  const sizeStyles = {
    sm: {
      container: 'gap-2',
      iconBox: 'w-8 h-8 rounded-lg',
      iconSize: 'text-[18px]',
      title: 'text-lg',
      subtitle: 'text-[9px]',
    },
    md: {
      container: 'gap-2.5',
      iconBox: 'w-10 h-10 rounded-xl',
      iconSize: 'text-[22px]',
      title: 'text-xl',
      subtitle: 'text-[10px]',
    },
    lg: {
      container: 'gap-2.5',
      iconBox: 'w-11 h-11 rounded-xl',
      iconSize: 'text-[24px]',
      title: 'text-2xl',
      subtitle: 'text-[11px]',
    },
    xl: {
      container: 'gap-3',
      iconBox: 'w-14 h-14 rounded-2xl',
      iconSize: 'text-[32px]',
      title: 'text-3xl',
      subtitle: 'text-xs',
    },
  }[size]

  const logoIcon = (
    <div
      className={cn(
        'bg-primary text-on-primary flex items-center justify-center shadow-sm shadow-primary/20 shrink-0 font-bold',
        sizeStyles.iconBox,
        iconClassName
      )}
    >
      <span className={cn('material-symbols-outlined', sizeStyles.iconSize)}>
        storefront
      </span>
    </div>
  )

  const logoText = (
    <div className="flex flex-col text-left leading-tight">
      <span className={cn('font-bold tracking-tight text-on-surface block', sizeStyles.title)}>
        {PRODUCT_TITLE}
      </span>
      {showSubtitle && subtitle && (
        <span
          className={cn(
            'font-semibold text-primary uppercase tracking-wider block',
            sizeStyles.subtitle
          )}
        >
          {subtitle}
        </span>
      )}
    </div>
  )

  const content = (
    <div className={cn('inline-flex items-center group', sizeStyles.container, className)}>
      {variant !== 'text-only' && logoIcon}
      {variant !== 'icon-only' && logoText}
    </div>
  )

  if (to) {
    return (
      <Link to={to} className="cursor-pointer hover:opacity-90 transition-opacity">
        {content}
      </Link>
    )
  }

  return content
}

export default BrandLogo
