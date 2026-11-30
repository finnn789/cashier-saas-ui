import React, { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  useCreateFnbOrderMutation,
  useReplaceFnbOrderItemsMutation,
  useFnbStaffOrdersQuery,
  generateIdempotencyKey,
} from '@/api/fnbOrder.api'
import { Button } from '@/components/common/Button'
import { Modal } from '@/components/common/Modal'
import { useCurrentShiftQuery } from '@/api/fnbShift.api'
import { getErrorMessage } from '@/api/client'
import { getLastOutletSelection } from '@/api/lastOutlet'
import { env } from '@/config/env'
import { useAuth } from '@/context/AuthContext'
import { useLocale } from '@/context/LocaleContext'
import { useToast } from '@/components/notification'
import { EmptyState } from '@/components/feedback/EmptyState'
import { cn } from '@/utils/cn'
import type { FnbPaymentResponse, FnbServiceType, FnbStaffOrderResponse } from '@/types/fnbOrder'
import type { Product } from '@/types/product'
import {
  MAX_ORDER_LINES,
  addToCart,
  cartCount,
  cartSubtotal,
  changeQuantity,
  toOrderRequest,
  type CartLine,
  type NewCartLine,
} from './cart'
import { ProductGrid } from './components/ProductGrid'
import { CartPanel } from './components/CartPanel'
import { OptionPickerModal } from './components/OptionPickerModal'
import { PaymentModal } from './components/PaymentModal'
import { HeldOrdersModal } from './components/HeldOrdersModal'
import { PaymentSuccess } from './components/PaymentSuccess'
import { OpenShiftModal } from './components/OpenShiftModal'
import { CloseShiftModal } from './components/CloseShiftModal'

interface Paid {
  orderNumber: string
  payment: FnbPaymentResponse
  methodLabel: string
}

export const PosPage: React.FC = () => {
  const { t, formatCurrency, formatDate } = useLocale()
  const { user, can } = useAuth()
  const navigate = useNavigate()
  const toast = useToast()
  const p = t.pos.page
  const ts = t.shiftPage
  const create = useCreateFnbOrderMutation()
  const replace = useReplaceFnbOrderItemsMutation()
  const open = useFnbStaffOrdersQuery({ status: 'OPEN', paymentStatus: 'UNPAID', size: 50 })
  const shiftQuery = useCurrentShiftQuery()
  const shift = shiftQuery.data ?? null

  const [lines, setLines] = useState<CartLine[]>([])
  const [serviceType, setServiceType] = useState<FnbServiceType>('DINE_IN')
  const [customer, setCustomer] = useState('')
  const [optionProduct, setOptionProduct] = useState<Product | null>(null)
  const [pending, setPending] = useState<FnbStaffOrderResponse | null>(null)
  const [paid, setPaid] = useState<Paid | null>(null)
  const [createError, setCreateError] = useState<string | null>(null)
  const [openShiftModalOpen, setOpenShiftModalOpen] = useState(false)
  const [closeShiftModalOpen, setCloseShiftModalOpen] = useState(false)
  const [heldOpen, setHeldOpen] = useState(false)
  // A held order paid from the list must not wipe the cart being built.
  const [pendingFromHeld, setPendingFromHeld] = useState(false)
  // Held order loaded into the cart: saving replaces its items instead of creating a new order.
  const [editing, setEditing] = useState<{ orderId: string; orderNumber: string } | null>(null)
  // Reopen waiting for the cashier to confirm replacing the unsaved cart.
  const [reopenConfirm, setReopenConfirm] = useState<{ order: FnbStaffOrderResponse; lines: CartLine[] } | null>(null)

  // Reused for retries of the same cart; any cart edit starts a new order attempt.
  const createKey = useRef<string | null>(null)
  const submitting = useRef(false)

  const edit = (fn: (cur: CartLine[]) => CartLine[]) => {
    createKey.current = null
    setCreateError(null)
    setLines(fn)
  }

  const addLine = (item: NewCartLine) => {
    edit((cur) => addToCart(cur, item, generateIdempotencyKey('line')))
    setOptionProduct(null)
  }

  const submit = async (mode: 'pay' | 'hold') => {
    if (submitting.current || lines.length === 0 || lines.length > MAX_ORDER_LINES) return
    submitting.current = true
    setCreateError(null)
    createKey.current ??= generateIdempotencyKey('pos')
    try {
      const payload = toOrderRequest(lines, serviceType, customer.trim() || p.walkIn)
      const order = editing
        ? await replace.mutateAsync({ orderId: editing.orderId, payload })
        : await create.mutateAsync({ payload, idempotencyKey: createKey.current })
      createKey.current = null
      if (mode === 'pay') {
        setPendingFromHeld(false)
        setPending(order)
      } else {
        toast.success(p.title, p.holdSuccess.replace('{number}', order.orderNumber))
        resetCart()
      }
    } catch (e) {
      setCreateError(getErrorMessage(e))
    } finally {
      submitting.current = false
    }
  }

  const applyReopen = (order: FnbStaffOrderResponse, reopened: CartLine[]) => {
    createKey.current = null
    setCreateError(null)
    setLines(reopened)
    setServiceType(order.serviceType)
    setCustomer(order.customerLabel && order.customerLabel !== p.walkIn ? order.customerLabel : '')
    setEditing({ orderId: order.orderId, orderNumber: order.orderNumber })
    setReopenConfirm(null)
    setHeldOpen(false)
  }

  const resetCart = () => {
    createKey.current = null
    setEditing(null)
    setLines([])
    setCustomer('')
    setCreateError(null)
  }

  // Mock mode runs without an outlet; the real API always needs one.
  if (!(user?.outletId || getLastOutletSelection()?.outletId) && env.apiMode !== 'mock') {
    return (
      <EmptyState
        title={p.noOutletTitle}
        description={p.noOutletDesc}
        actionLabel={p.noOutletAction}
        onAction={() => navigate('/select-outlet')}
      />
    )
  }

  if (paid) {
    return (
      <PaymentSuccess
        orderNumber={paid.orderNumber}
        payment={paid.payment}
        methodLabel={paid.methodLabel}
        onNew={() => setPaid(null)}
      />
    )
  }

  const pill = 'inline-flex cursor-pointer items-center gap-2 self-start rounded-full border px-3.5 py-1.5 text-xs font-bold transition-colors sm:self-auto'

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <h1 className="text-2xl font-bold tracking-tight text-on-surface">{p.title}</h1>
        {shiftQuery.error ? (
          <p role="alert" className="text-xs font-medium text-error">
            {p.shiftError}: {getErrorMessage(shiftQuery.error)}
          </p>
        ) : shift ? (
          <button
            type="button"
            onClick={() => setCloseShiftModalOpen(true)}
            title={ts.closeHint}
            className={cn(pill, 'border-primary/20 bg-primary/10 text-primary hover:bg-primary/20')}
          >
            <span className="h-2 w-2 animate-pulse rounded-full bg-current" aria-hidden="true" />
            <span>{ts.statusActive.replace('{time}', formatDate(shift.openedAt))}</span>
            <span className="ml-1 text-[11px] underline">{ts.closeShift}</span>
          </button>
        ) : (
          !shiftQuery.isLoading && (
            <button
              type="button"
              onClick={() => setOpenShiftModalOpen(true)}
              className={cn(pill, 'border-outline-variant bg-tertiary-fixed text-on-tertiary-fixed-variant hover:opacity-90')}
            >
              <span className="h-2 w-2 rounded-full bg-current" aria-hidden="true" />
              <span>{ts.statusClosed}</span>
              <span className="ml-1 text-[11px] underline">{ts.openShift}</span>
            </button>
          )
        )}
      </div>

      <div className="grid items-start gap-6 pb-16 lg:grid-cols-[minmax(0,1fr)_380px] lg:pb-0">
        <ProductGrid onSelect={setOptionProduct} />
        <div className="lg:sticky lg:top-24">
          <CartPanel
            lines={lines}
            serviceType={serviceType}
            customer={customer}
            heldCount={open.data?.orders.length ?? 0}
            busy={create.isPending || replace.isPending}
            editingNumber={editing?.orderNumber ?? null}
            onDiscardEdit={resetCart}
            shiftOpen={shift !== null}
            error={createError}
            onServiceType={setServiceType}
            onCustomer={setCustomer}
            onQuantity={(id, d) => edit((cur) => changeQuantity(cur, id, d))}
            onNote={(id, note) => edit((cur) => cur.map((l) => (l.lineId === id ? { ...l, note } : l)))}
            onHold={() => void submit('hold')}
            onPay={() => void submit('pay')}
            onShowHeld={() => setHeldOpen(true)}
          />
        </div>
      </div>

      {/* Below lg the cart is stacked under the grid; this bar jumps to it. */}
      {lines.length > 0 && (
        <button
          type="button"
          onClick={() => document.getElementById('pos-cart')?.scrollIntoView({ behavior: 'smooth' })}
          className="fixed inset-x-4 bottom-4 z-30 flex cursor-pointer items-center justify-between rounded-2xl bg-primary px-5 py-3 text-sm font-semibold text-on-primary shadow-lg lg:hidden"
        >
          <span>{p.cartToggle.replace('{count}', String(cartCount(lines)))}</span>
          <span>{formatCurrency(cartSubtotal(lines))}</span>
        </button>
      )}

      {optionProduct && (
        <OptionPickerModal product={optionProduct} onClose={() => setOptionProduct(null)} onConfirm={addLine} />
      )}

      {heldOpen && (
        <HeldOrdersModal
          onClose={() => !reopenConfirm && setHeldOpen(false)}
          onPay={(order) => {
            setHeldOpen(false)
            setPendingFromHeld(true)
            setPending(order)
          }}
          onReopen={(order, reopened) => {
            if (lines.length > 0) setReopenConfirm({ order, lines: reopened })
            else applyReopen(order, reopened)
          }}
        />
      )}

      {reopenConfirm && (
        <Modal isOpen onClose={() => setReopenConfirm(null)} title={p.reopenConfirmTitle} maxWidth="md">
          <div className="space-y-4">
            <p className="text-sm text-on-surface">{p.reopenConfirmDesc.replace('{number}', reopenConfirm.order.orderNumber)}</p>
            <div className="flex items-center justify-end gap-3">
              <Button variant="outline" onClick={() => setReopenConfirm(null)}>
                {p.cancelBack}
              </Button>
              <Button onClick={() => applyReopen(reopenConfirm.order, reopenConfirm.lines)}>{p.reopenConfirmYes}</Button>
            </div>
          </div>
        </Modal>
      )}

      {pending && (
        <PaymentModal
          // Remount on a new total so the tendered amount and payment key restart for the new amount.
          key={`${pending.orderId}-${pending.total}`}
          order={pending}
          canDiscount={can('ORDER_DISCOUNT')}
          onDiscounted={(d) => setPending({ ...pending, discountAmount: d.amount, total: d.total })}
          onHold={() => {
            // Closing the payment window never cancels: the order stays OPEN on the server.
            toast.success(p.title, p.holdSuccess.replace('{number}', pending.orderNumber))
            setPending(null)
            if (!pendingFromHeld) resetCart()
          }}
          onCancelled={() => {
            // The edited order no longer exists on the server; the next save creates a new one.
            setPending(null)
            setEditing(null)
          }}
          onPaid={(payment, methodLabel) => {
            setPaid({ orderNumber: pending.orderNumber, payment, methodLabel })
            setPending(null)
            if (!pendingFromHeld) resetCart()
          }}
        />
      )}

      {openShiftModalOpen && <OpenShiftModal onClose={() => setOpenShiftModalOpen(false)} />}

      {closeShiftModalOpen && shift && <CloseShiftModal shift={shift} onClose={() => setCloseShiftModalOpen(false)} />}
    </div>
  )
}
