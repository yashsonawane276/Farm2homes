/**
 * ============================================================================
 * SECTION: ORDER CONFIRMATION & LIVE TRACKING
 * FILE:    src/components/storefront/OrderTrackingView.tsx
 * PURPOSE: Order selector, status timeline (Placed -> Packed -> Out for Delivery -> Delivered), handover OTP, live Google Maps route, partner contact, cancel/refund & reorder.
 * API/ENV: Uses FarmLiveRouteMap (VITE_GOOGLE_MAPS_API_KEY)
 * EDIT:    Edit tracking steps, receipt summary rows, or cancellation policy text here.
 * ============================================================================
 */
import { CheckCircle2, Package, Phone, RotateCcw, Truck } from 'lucide-react';
import type { Order, RegionConfig } from '../../types';
import { canCancelOrder, formatMoney } from '../../utils/commerce';
import { OrderCancelledState } from '../layout/StateViews';
import { FarmLiveRouteMap, getOrderRouteCoords } from '../maps/FarmMap';

const STEPS: Array<{ key: Order['status']; label: string; desc: string }> = [
  { key: 'placed', label: 'Order Placed', desc: 'Sent to verified farm partner' },
  { key: 'packed', label: 'Harvest Packed', desc: 'Quality checked & sealed fresh' },
  { key: 'out_for_delivery', label: 'Out for Delivery', desc: 'Partner heading to your home' },
  { key: 'delivered', label: 'Delivered', desc: 'Handed over fresh at doorstep' },
];

export function OrderTrackingView({
  orders,
  selectedOrderId,
  region,
  onSelectOrder,
  onCancelOrder,
  onReorder,
  onAdvanceStatus,
}: {
  orders: Order[];
  selectedOrderId: string;
  region: RegionConfig;
  onSelectOrder: (id: string) => void;
  onCancelOrder: (id: string) => void;
  onReorder: (order: Order) => void;
  onAdvanceStatus: (id: string) => void;
}) {
  const activeOrder = orders.find((o) => o.id === selectedOrderId) ?? orders[0];

  if (!activeOrder) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 text-center">
        <h1 className="text-2xl font-bold text-[var(--f2h-ink)] mb-2">No orders yet</h1>
        <p className="text-sm text-[var(--f2h-ink-muted)]">
          Place your first farm-direct order to track live harvest delivery here.
        </p>
      </div>
    );
  }

  const currentIdx = STEPS.findIndex((s) => s.key === activeOrder.status);
  const routeCoords = getOrderRouteCoords(activeOrder);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[var(--f2h-ink)]">
            Order Tracking & Confirmation
          </h1>
          <p className="text-sm text-[var(--f2h-ink-muted)] mt-1">
            Follow your produce live from dawn harvest to doorstep delivery.
          </p>
        </div>

        <label className="text-xs font-medium text-[var(--f2h-ink-muted)] flex items-center gap-2">
          <span>Order:</span>
          <select
            value={activeOrder.id}
            onChange={(e) => onSelectOrder(e.target.value)}
            className="min-h-[40px] px-3 rounded-xl bg-[var(--f2h-surface)] border border-[var(--f2h-border)] text-sm font-mono font-semibold text-[var(--f2h-ink)]"
          >
            {orders.map((o) => (
              <option key={o.id} value={o.id}>
                {o.id} · {formatMoney(o.totalInr, region)}
              </option>
            ))}
          </select>
        </label>
      </div>

      {activeOrder.status === 'cancelled' && (
        <OrderCancelledState
          orderId={activeOrder.id}
          refundStatus={activeOrder.refundStatus ?? 'Initiated'}
          totalLabel={formatMoney(activeOrder.totalInr, region)}
          onReorder={() => onReorder(activeOrder)}
        />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Status Timeline + Route Map */}
        <div className="lg:col-span-8 space-y-6">
          {activeOrder.status !== 'cancelled' && (
            <div className="rounded-2xl bg-[var(--f2h-surface)] border border-[var(--f2h-border)] p-6 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold text-[#2E7D32] font-mono">{activeOrder.id}</div>
                  <h2 className="text-xl font-bold text-[var(--f2h-ink)] mt-0.5">
                    {STEPS[Math.max(0, currentIdx)]?.label}
                  </h2>
                  <p className="text-sm text-[var(--f2h-ink-muted)]">Slot: {activeOrder.slot}</p>
                </div>
                <div className="text-end">
                  <div className="text-xs text-[var(--f2h-ink-muted)]">Handover OTP</div>
                  <div className="text-2xl font-mono font-bold text-[#FF6B1A] tabular-nums">
                    {activeOrder.otp}
                  </div>
                </div>
              </div>

              {/* Timeline */}
              <ol className="grid grid-cols-1 sm:grid-cols-4 gap-4 pt-2">
                {STEPS.map((step, idx) => {
                  const done = idx <= currentIdx;
                  return (
                    <li
                      key={step.key}
                      className={`rounded-xl border p-3.5 transition-colors ${
                        done
                          ? 'border-[#2E7D32] bg-[var(--f2h-primary-light)]'
                          : 'border-[var(--f2h-border)] bg-[var(--f2h-bg)] opacity-70'
                      }`}
                    >
                      <div className="flex items-center gap-2 mb-1">
                        {done ? (
                          <CheckCircle2 className="w-4 h-4 text-[#2E7D32] shrink-0" aria-hidden="true" />
                        ) : (
                          <Package className="w-4 h-4 text-[var(--f2h-ink-subtle)] shrink-0" aria-hidden="true" />
                        )}
                        <span className="text-xs font-bold text-[var(--f2h-ink)]">{step.label}</span>
                      </div>
                      <p className="text-xs text-[var(--f2h-ink-muted)]">{step.desc}</p>
                    </li>
                  );
                })}
              </ol>

              {activeOrder.status !== 'delivered' && (
                <button
                  type="button"
                  onClick={() => onAdvanceStatus(activeOrder.id)}
                  className="text-xs font-semibold text-[#2E7D32] hover:underline cursor-pointer"
                >
                  Advance delivery status
                </button>
              )}
            </div>
          )}

          {/* Real Interactive Google Maps Live Route */}
          <div className="rounded-2xl bg-[var(--f2h-surface)] border border-[var(--f2h-border)] p-4 sm:p-5">
            <FarmLiveRouteMap
              origin={routeCoords.origin}
              destination={routeCoords.destination}
              riderPosition={activeOrder.status === 'cancelled' ? undefined : routeCoords.rider}
              regionCode={region.code}
              heightClass="h-[340px]"
              title="Live Neighborhood Route"
              fallbackDistanceKm={2.8}
              fallbackEtaMin={8}
            />
          </div>
        </div>

        {/* Right: Partner & Items Summary */}
        <aside className="lg:col-span-4 space-y-5">
          <div className="rounded-2xl bg-[var(--f2h-surface)] border border-[var(--f2h-border)] p-5 space-y-3">
            <h3 className="font-bold text-base text-[var(--f2h-ink)] inline-flex items-center gap-2">
              <Truck className="w-4 h-4 text-[#2E7D32]" aria-hidden="true" />
              Delivery Partner
            </h3>
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="font-semibold text-sm text-[var(--f2h-ink)]">
                  {activeOrder.deliveryPartnerName}
                </div>
                <div className="text-xs text-[var(--f2h-ink-muted)] tabular-nums">
                  {activeOrder.deliveryPartnerPhone}
                </div>
              </div>
              <a
                href={`tel:${activeOrder.deliveryPartnerPhone}`}
                className="min-h-[40px] px-3.5 rounded-xl bg-[var(--f2h-primary-light)] text-[#2E7D32] text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                Call
              </a>
            </div>
          </div>

          <div className="rounded-2xl bg-[var(--f2h-surface)] border border-[var(--f2h-border)] p-5 space-y-4">
            <h3 className="font-bold text-base text-[var(--f2h-ink)]">Receipt Summary</h3>
            <ul className="divide-y divide-[var(--f2h-border)] text-sm">
              {activeOrder.items.map((it) => (
                <li key={`${it.productId}-${it.unit}`} className="py-2 flex justify-between gap-2 tabular-nums">
                  <span className="text-[var(--f2h-ink-muted)]">
                    {it.name} × {it.quantity}
                  </span>
                  <span className="font-medium text-[var(--f2h-ink)]">
                    {formatMoney(it.unitPriceInr * it.quantity, region)}
                  </span>
                </li>
              ))}
            </ul>
            <div className="pt-3 border-t border-[var(--f2h-border)] flex justify-between font-bold text-base tabular-nums">
              <span>Total Paid</span>
              <span>{formatMoney(activeOrder.totalInr, region)}</span>
            </div>

            <div className="flex flex-col gap-2 pt-1">
              <button
                type="button"
                onClick={() => onReorder(activeOrder)}
                className="min-h-[44px] w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#FF6B1A] hover:bg-[#E55A0E] text-white text-sm font-semibold cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                Reorder Basket
              </button>
              {canCancelOrder(activeOrder.status) && (
                <button
                  type="button"
                  onClick={() => onCancelOrder(activeOrder.id)}
                  className="min-h-[42px] w-full rounded-xl border border-[#C62828]/40 text-[#C62828] text-sm font-semibold hover:bg-[#FEF2F2] cursor-pointer"
                >
                  Cancel Order & Refund
                </button>
              )}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
