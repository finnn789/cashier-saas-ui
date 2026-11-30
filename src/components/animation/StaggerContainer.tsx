import React from 'react'
import { motion, useReducedMotion, type Variants } from 'motion/react'
import { cn } from '@/utils/cn'

interface StaggerContainerProps {
  children: React.ReactNode
  staggerDelay?: number
  delayChildren?: number
  className?: string
  once?: boolean
  margin?: string
}

const containerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: (custom: { staggerDelay: number; delayChildren: number }) => ({
    opacity: 1,
    transition: {
      staggerChildren: custom.staggerDelay,
      delayChildren: custom.delayChildren,
    },
  }),
}

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 24 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.5,
      ease: [0.21, 0.47, 0.32, 0.98],
    },
  },
}

/**
 * StaggerContainer
 * Orchestrates staggered scroll reveals for grid lists, cards, and feature groups.
 */
export const StaggerContainer: React.FC<StaggerContainerProps> = ({
  children,
  staggerDelay = 0.1,
  delayChildren = 0.05,
  className,
  once = true,
  margin = '-40px',
}) => {
  const shouldReduceMotion = useReducedMotion()

  if (shouldReduceMotion) {
    return <div className={className}>{children}</div>
  }

  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={{ once, margin }}
      custom={{ staggerDelay, delayChildren }}
      variants={containerVariants}
      className={className}
    >
      {children}
    </motion.div>
  )
}

interface StaggerItemProps {
  children: React.ReactNode
  className?: string
}

/**
 * StaggerItem
 * Individual element animated sequentially by parent StaggerContainer.
 */
export const StaggerItem: React.FC<StaggerItemProps> = ({ children, className }) => {
  const shouldReduceMotion = useReducedMotion()

  if (shouldReduceMotion) {
    return <div className={className}>{children}</div>
  }

  return (
    <motion.div
      variants={itemVariants}
      className={cn('will-change-[transform,opacity]', className)}
    >
      {children}
    </motion.div>
  )
}
