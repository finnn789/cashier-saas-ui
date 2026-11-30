import { useState, useEffect } from 'react'
import { getRateLimitedUntil } from '@/api/client'

/**
 * Hook to retrieve and reactively count down rate-limiting cooldown in seconds.
 */
export function useRateLimitCooldown(): number {
  const [secondsLeft, setSecondsLeft] = useState<number>(() => {
    const until = getRateLimitedUntil()
    return Math.max(0, Math.ceil((until - Date.now()) / 1000))
  })

  useEffect(() => {
    const calculateRemaining = () => {
      const until = getRateLimitedUntil()
      return Math.max(0, Math.ceil((until - Date.now()) / 1000))
    }

    const updateCooldown = () => {
      setSecondsLeft(calculateRemaining())
    }

    updateCooldown()

    if (typeof window !== 'undefined') {
      window.addEventListener('api:rate-limited', updateCooldown)
    }

    const interval = setInterval(() => {
      const remaining = calculateRemaining()
      setSecondsLeft(remaining)
    }, 1000)

    return () => {
      clearInterval(interval)
      if (typeof window !== 'undefined') {
        window.removeEventListener('api:rate-limited', updateCooldown)
      }
    }
  }, [])

  return secondsLeft
}
