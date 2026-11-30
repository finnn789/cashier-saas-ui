import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const badgeVariants = cva(
  'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2',
  {
    variants: {
      variant: {
        default: 'border-transparent bg-primary text-on-primary shadow-xs hover:bg-primary-hover',
        secondary:
          'border-transparent bg-surface-container-high text-on-surface hover:bg-surface-container-highest',
        destructive:
          'border-transparent bg-error text-on-error shadow-xs hover:bg-error/80',
        outline: 'text-on-surface border-outline-variant/60',
        success:
          'border-transparent bg-primary-container text-on-primary-container',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
)

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />
}

export { Badge, badgeVariants }
