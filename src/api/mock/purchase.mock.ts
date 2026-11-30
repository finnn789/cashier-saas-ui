import type {
  PurchaseRequest,
  PurchaseResponse,
  PurchaseSummary,
} from '@/types/purchase'
import { previewLineTotal } from '@/types/purchase'
import { mockInventoryAdapter } from './inventory.mock'

// In-memory only (resets on reload), mirrors the backend contract incl. replay by idempotency key.
const purchases: PurchaseResponse[] = []
const byKey = new Map<string, { fingerprint: string; purchaseId: string }>()

const todayIso = () => new Date().toLocaleDateString('en-CA')

export const mockPurchaseAdapter = {
  async list(page: number, size: number): Promise<PurchaseSummary[]> {
    await new Promise((r) => setTimeout(r, 40))
    return [...purchases]
      .sort((a, b) => b.purchasedOn.localeCompare(a.purchasedOn) || b.createdAt.localeCompare(a.createdAt))
      .slice(page * size, page * size + size)
      .map((p) => ({
        purchaseId: p.purchaseId,
        supplierName: p.supplierName,
        purchasedOn: p.purchasedOn,
        total: p.total,
        lineCount: p.lines.length,
        createdAt: p.createdAt,
        actorName: p.actorName,
      }))
  },

  async get(purchaseId: string): Promise<PurchaseResponse> {
    await new Promise((r) => setTimeout(r, 30))
    const found = purchases.find((p) => p.purchaseId === purchaseId)
    if (!found) throw new Error('Pembelian tidak ditemukan.')
    return found
  },

  async create(input: PurchaseRequest): Promise<PurchaseResponse> {
    await new Promise((r) => setTimeout(r, 80))
    const supplierName = input.supplierName?.trim() || undefined
    const fingerprint = JSON.stringify({ ...input, supplierName })
    const previous = byKey.get(input.idempotencyKey)
    if (previous) {
      if (previous.fingerprint !== fingerprint) throw new Error('Kunci idempotensi telah digunakan.')
      const first = purchases.find((p) => p.purchaseId === previous.purchaseId)!
      return { ...first, marginWarnings: undefined }
    }

    if (input.purchasedOn > todayIso()) throw new Error('Tanggal pembelian tidak boleh di masa depan.')
    if (new Set(input.lines.map((l) => l.inventoryItemId)).size !== input.lines.length) {
      throw new Error('Bahan duplikat dalam pembelian.')
    }

    const items = await mockInventoryAdapter.getItems()
    const lines = []
    for (const line of [...input.lines].sort((a, b) => a.inventoryItemId.localeCompare(b.inventoryItemId))) {
      const item = items.find((i) => i.id === line.inventoryItemId)
      if (!item) throw new Error('Bahan baku tidak ditemukan')
      const movement = await mockInventoryAdapter.recordMovement(item.id, {
        type: 'RESTOCK',
        quantity: line.quantity,
        unitCost: line.unitCost,
        reason: supplierName ? `Pembelian: ${supplierName}` : 'Pembelian',
      })
      lines.push({
        inventoryItemId: item.id,
        name: item.name,
        unit: item.unit,
        quantity: line.quantity,
        unitCost: line.unitCost,
        lineTotal: previewLineTotal(line.quantity, line.unitCost),
        movementId: movement.id,
      })
    }
    lines.sort((a, b) => a.name.localeCompare(b.name))

    const totalCents = lines.reduce((acc, l) => acc + Math.round(l.lineTotal * 100), 0)
    const purchase: PurchaseResponse = {
      purchaseId: 'pur_' + Math.random().toString(36).substring(2, 9),
      supplierName,
      purchasedOn: input.purchasedOn,
      note: input.note?.trim() || undefined,
      total: totalCents / 100,
      createdAt: new Date().toISOString(),
      actorName: 'Budi Santoso (Owner)',
      lines,
    }
    purchases.unshift(purchase)
    byKey.set(input.idempotencyKey, { fingerprint, purchaseId: purchase.purchaseId })
    return { ...purchase, marginWarnings: [] }
  },
}
