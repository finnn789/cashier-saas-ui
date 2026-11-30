import React, { useState } from 'react'
import { useFnbOrderDetailQuery } from '@/api/fnbOrder.api'
import { getErrorMessage } from '@/api/client'
import { Button } from '@/components/common/Button'
import { Modal } from '@/components/common/Modal'
import { LoadingSpinner } from '@/components/feedback/LoadingSpinner'
import { useAuth } from '@/context/AuthContext'
import { useLocale } from '@/context/LocaleContext'
import { RefundModal } from './RefundModal'

interface Props {
  orderId?: string
  onClose: () => void
}

const Row: React.FC<{ label: string; value: React.ReactNode; strong?: boolean }> = ({ label, value, strong }) => (
  <div className={`flex justify-between gap-4 text-sm ${strong ? 'font-bold text-on-surface' : 'text-on-surface-variant'}`}>
    <dt>{label}</dt>
    <dd className={strong ? '' : 'text-on-surface'}>{value}</dd>
  </div>
)

export const TransactionDetailModal: React.FC<Props> = ({ orderId, onClose }) => {
  const { t, formatCurrency, formatDate } = useLocale()
  const d = t.transactions.detailPanel
  const l = t.transactions.listPage
  const { can } = useAuth()
  const isOwner = can('ORDER_REFUND')
  const [refundOpen, setRefundOpen] = useState(false)
  const query = useFnbOrderDetailQuery(orderId)
  const o = query.data

  let body: React.ReactNode
  if (query.isLoading) {
    body = <LoadingSpinner variant="minimal" />
  } else if (query.error || !o) {
    body = (
      <div role="alert" className="rounded-xl bg-error-container px-3.5 py-3 text-sm font-medium text-on-error-container">
        {getErrorMessage(query.error)}
      </div>
    )
  } else {
    body = (
      <div className="space-y-4">
        <p className="text-xs text-on-surface-variant">{formatDate(o.createdAt)}</p>
        <dl className="space-y-1.5">
          <Row label={d.customer} value={o.customerLabel || '-'} />
          <Row label={d.service} value={o.serviceType === 'DINE_IN' ? l.dineIn : l.takeaway} />
          <Row label={d.payment} value={o.paymentMethodName ?? '-'} />
          <Row label={d.cashier} value={o.cashierName ?? '-'} />
        </dl>
        <ul className="divide-y divide-surface-container-high rounded-xl border border-outline-variant">
          {o.items.map((it) => (
            <li key={it.itemId} className="flex justify-between gap-3 px-3.5 py-2.5 text-sm">
              <span className="min-w-0">
                <span className="font-medium text-on-surface">
                  {it.quantity}× {it.productName}
                </span>
                {it.options?.length ? (
                  <span className="block text-xs text-on-surface-variant">
                    {it.options.map((x) => x.name || x.optionName).join(', ')}
                  </span>
                ) : null}
                {it.note && <span className="block text-xs text-on-surface-variant">{it.note}</span>}
              </span>
              <span className="shrink-0">{formatCurrency(it.lineTotal)}</span>
            </li>
          ))}
        </ul>
        <dl className="space-y-1.5">
          <Row label={d.subtotal} value={formatCurrency(o.subtotal)} />
          {o.discountAmount > 0 && <Row label={d.discount} value={`-${formatCurrency(o.discountAmount)}`} />}
          {o.taxAmount > 0 && <Row label={d.tax} value={formatCurrency(o.taxAmount)} />}
          {o.serviceChargeAmount > 0 && <Row label={d.serviceCharge} value={formatCurrency(o.serviceChargeAmount)} />}
          <Row label={d.total} value={formatCurrency(o.total)} strong />
        </dl>
        {isOwner && o.paymentStatus === 'PAID' && (
          <div className="flex justify-end">
            <Button variant="outline" onClick={() => setRefundOpen(true)}>
              {d.refund}
            </Button>
          </div>
        )}
        {refundOpen && <RefundModal orderId={o.orderId} orderNumber={o.orderNumber} onClose={() => setRefundOpen(false)} />}
      </div>
    )
  }

  return (
    <Modal isOpen={Boolean(orderId)} onClose={onClose} title={o?.orderNumber ?? d.title} description={o ? d.title : undefined}>
      {body}
    </Modal>
  )
}
