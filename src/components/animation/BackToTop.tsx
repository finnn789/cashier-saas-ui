import React, { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import { cn } from '@/utils/cn'
import { useLocale } from '@/context/LocaleContext'

interface BackToTopProps {
  threshold?: number
  className?: string
}

/**
 * BackToTop
 * Floating Action Button appearing smoothly once user scrolls down.
 * Provides instant, smooth return to the top of the page.
 */
export const BackToTop: React.FC<BackToTopProps> = ({
  threshold = 350,
  className,
}) => {
  const { t } = useLocale()
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > threshold) {
        setVisible(true)
      } else {
        setVisible(false)
      }
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [threshold])

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    })
  }

  return (
    <AnimatePresence>
      {visible && (
        <motion.button
          type="button"
          onClick={scrollToTop}
          initial={{ opacity: 0, scale: 0.8, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.8, y: 16 }}
          whileHover={{ scale: 1.08 }}
          whileTap={{ scale: 0.94 }}
          transition={{ duration: 0.2 }}
          aria-label={t.components.backToTop.label}
          className={cn(
            'fixed bottom-6 right-6 z-40 w-11 h-11 rounded-full bg-primary text-on-primary shadow-lg',
            'flex items-center justify-center hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2',
            'transition-colors duration-150',
            className
          )}
        >
          <span className="material-symbols-outlined text-xl select-none" aria-hidden="true">
            arrow_upward
          </span>
        </motion.button>
      )}
    </AnimatePresence>
  )
}
