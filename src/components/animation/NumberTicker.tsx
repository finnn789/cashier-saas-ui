import React, { useEffect, useRef } from 'react'
import { useInView, useMotionValue, useSpring, useReducedMotion } from 'motion/react'
import { cn } from '@/utils/cn'

interface NumberTickerProps {
  value: number
  prefix?: string
  suffix?: string
  decimalPlaces?: number
  duration?: number
  delay?: number
  className?: string
}

/**
 * NumberTicker
 * High-performance animated counter triggered when scrolled into view.
 * Mutates text node directly via MotionValue listener to eliminate React rerenders.
 */
export const NumberTicker: React.FC<NumberTickerProps> = ({
  value,
  prefix = '',
  suffix = '',
  decimalPlaces = 0,
  delay = 0,
  className,
}) => {
  const ref = useRef<HTMLSpanElement>(null)
  const motionVal = useMotionValue(0)
  const springVal = useSpring(motionVal, {
    stiffness: 90,
    damping: 30,
    restDelta: 0.001,
  })
  const isInView = useInView(ref, { once: true, margin: '-40px' })
  const shouldReduceMotion = useReducedMotion()

  const formatNumber = (num: number) => {
    return (
      prefix +
      Intl.NumberFormat('id-ID', {
        minimumFractionDigits: decimalPlaces,
        maximumFractionDigits: decimalPlaces,
      }).format(num) +
      suffix
    )
  }

  useEffect(() => {
    if (shouldReduceMotion) {
      if (ref.current) {
        ref.current.textContent = formatNumber(value)
      }
      return
    }

    if (isInView) {
      const timer = setTimeout(() => {
        motionVal.set(value)
      }, delay * 1000)
      return () => clearTimeout(timer)
    }
  }, [isInView, value, delay, motionVal, shouldReduceMotion])

  useEffect(() => {
    if (shouldReduceMotion) return

    const unsubscribe = springVal.on('change', (latest) => {
      if (ref.current) {
        ref.current.textContent = formatNumber(latest)
      }
    })
    return () => unsubscribe()
  }, [springVal, decimalPlaces, prefix, suffix, shouldReduceMotion])

  return (
    <span
      ref={ref}
      className={cn('inline-block tabular-nums font-semibold tracking-tight', className)}
    >
      {shouldReduceMotion ? formatNumber(value) : formatNumber(0)}
    </span>
  )
}
