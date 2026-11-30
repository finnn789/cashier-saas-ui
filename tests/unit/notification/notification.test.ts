import { describe, expect, it } from 'vitest'
import {
  ErrorModal,
  SuccessModal,
  ErrorMessage,
  SuccessMessage,
  NotificationToast,
  ToastContainer,
  ToastProvider,
  useToast,
  SystemBanner,
  OfflineBanner,
} from '@/components/notification'

describe('Notification Components Module', () => {
  it('exports all notification components correctly', () => {
    expect(ErrorModal).toBeDefined()
    expect(SuccessModal).toBeDefined()
    expect(ErrorMessage).toBeDefined()
    expect(SuccessMessage).toBeDefined()
    expect(NotificationToast).toBeDefined()
    expect(ToastContainer).toBeDefined()
    expect(ToastProvider).toBeDefined()
    expect(useToast).toBeDefined()
    expect(SystemBanner).toBeDefined()
    expect(OfflineBanner).toBeDefined()
  })
})
