export interface LastOutletSelection {
  tenantId: string
  outletId: string
}

export const LAST_OUTLET_STORAGE_KEY = 'cashier_last_selection'

export function getLastOutletSelection(): LastOutletSelection | null {
  try {
    const raw = localStorage.getItem(LAST_OUTLET_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<LastOutletSelection>
    if (
      parsed &&
      typeof parsed.tenantId === 'string' &&
      typeof parsed.outletId === 'string' &&
      parsed.tenantId.trim() !== '' &&
      parsed.outletId.trim() !== ''
    ) {
      return {
        tenantId: parsed.tenantId,
        outletId: parsed.outletId,
      }
    }
    return null
  } catch (error) {
    console.warn('Gagal membaca last outlet selection dari localStorage:', error)
    return null
  }
}

export function setLastOutletSelection(selection: LastOutletSelection): void {
  try {
    if (selection && selection.tenantId && selection.outletId) {
      localStorage.setItem(LAST_OUTLET_STORAGE_KEY, JSON.stringify(selection))
    }
  } catch (error) {
    console.warn('Gagal menyimpan last outlet selection ke localStorage:', error)
  }
}

export function clearLastOutletSelection(): void {
  try {
    localStorage.removeItem(LAST_OUTLET_STORAGE_KEY)
  } catch (error) {
    console.warn('Gagal menghapus last outlet selection dari localStorage:', error)
  }
}
