import React from 'react'
import { motion, useScroll, useSpring } from 'motion/react'
import { cn } from '@/utils/cn'

interface ScrollProgressProps {
  className?: string
}

/**
 * ScrollProgress
 * Smooth, hardware-accelerated scroll progress bar attached to the top edge.
 * Uses spring physics for a calm and fluid indicator.
 */
export const ScrollProgress: React.FC<ScrollProgressProps> = ({ className }) => {
  const { scrollYProgress } = useScroll()
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 100,
    damping: 30,
    restDelta: 0.001,
  })

  return (
    <motion.div
      aria-hidden="true"
      className={cn(
        'fixed top-0 left-0 right-0 h-1 bg-primary z-50 origin-left shadow-xs pointer-events-none',
        className
      )}
      style={{ scaleX }}
    />
  )
}
