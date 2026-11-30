import React from 'react'
import { useLocation } from 'react-router-dom'
import { motion, useReducedMotion } from 'motion/react'
import { cn } from '@/utils/cn'

export interface PageTransitionProps {
  children: React.ReactNode
  className?: string
}

/**
 * PageTransition
 * Wraps page routes with a subtle and smooth fade & slide-up transition upon route changes.
 * Automatically respects user preferences for reduced motion (0 duration / no transform).
 */
export const PageTransition: React.FC<PageTransitionProps> = ({
  children,
  className,
}) => {
  const location = useLocation()
  const shouldReduceMotion = useReducedMotion()

  return (
    <motion.div
      key={location.pathname}
      initial={shouldReduceMotion ? false : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={
        shouldReduceMotion
          ? { duration: 0 }
          : { duration: 0.18, ease: [0.21, 0.47, 0.32, 0.98] }
      }
      className={cn('w-full', className)}
    >
      {children}
    </motion.div>
  )
}

export default PageTransition
