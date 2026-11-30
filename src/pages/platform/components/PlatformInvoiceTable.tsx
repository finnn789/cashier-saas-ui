import React from 'react'
import { Badge } from '@/components/common/Badge'
import { Button } from '@/components/common/Button'
import { Table, type Column } from '@/components/common/Table'
import { useLocale } from '@/context/LocaleContext'
import type { PlatformInvoiceRow } from '@/api/platform.api'
import { INVOICE_STATUS_VARIANT, labelOf } from '../platformUtils'
import type { PlatformAction } from './PlatformActionDialog'

interface PlatformInvoiceTableProps {
  invoices: PlatformInvoiceRow[]
  isLoading?: boolean
  showTenant: boolean
  onAction: (action: PlatformAction) => void
}

export const PlatformInvoiceTable: React.FC<PlatformInvoiceTableProps> = ({ invoices, isLoading, showTenant, onAction }) => {
  const { t, formatCurrency, formatDate } = useLocale()
  const p = t.platform.invoices

  const columns: Column<PlatformInvoiceRow>[] = [
    { header: p.colNumber, cell: (item) => <span className="font-mono text-xs">{item.invoiceNumber}</span> },
    ...(showTenant ? [{ header: p.colTenant, cell: (item: PlatformInvoiceRow) => item.tenantName ?? '-' }] : []),
    {
      header: p.colItem,
      cell: (item) =>
        item.kind === 'AI_TOPUP'
          ? p.aiTopup.replace('{count}', String(item.aiQuestions))
          : `${labelOf(t.platform.plans, item.planCode ?? '')} · ${item.periodMonths} ${p.months}`,
    },
    { header: p.colAmount, cell: (item) => formatCurrency(Number(item.amountDue)) },
    {
      header: p.colStatus,
      cell: (item) => (
        <Badge variant={INVOICE_STATUS_VARIANT[item.status] ?? 'default'} size="sm">
          {labelOf(t.platform.invoiceStatus, item.status)}
        </Badge>
      ),
    },
    { header: p.colIssued, cell: (item) => formatDate(item.issuedAt) },
    { header: p.colRef, cell: (item) => item.providerPaymentRef ?? '-' },
    {
      header: '',
      cell: (item) =>
        item.status === 'ISSUED' ? (
          <div className="flex justify-end gap-2">
            <Button size="sm" onClick={() => onAction({ kind: 'markPaid', invoiceId: item.id })}>
              {p.markPaid}
            </Button>
            <Button size="sm" variant="outline" onClick={() => onAction({ kind: 'cancelInvoice', invoiceId: item.id })}>
              {p.cancel}
            </Button>
          </div>
        ) : null,
    },
  ]

  return <Table columns={columns} data={invoices} isLoading={isLoading} emptyMessage={p.empty} />
}
