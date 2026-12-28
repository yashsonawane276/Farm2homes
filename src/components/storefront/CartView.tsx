/**
 * ============================================================================
 * SECTION: SHOPPING BASKET / CART PAGE
 * FILE:    src/components/storefront/CartView.tsx
 * PURPOSE: Editable item quantities, remove, save-for-later tray, coupon chips (FRESH15/FARMFREE/ORGANIC20), free-delivery progress bar, and sticky checkout CTA.
 * IMAGES:  Uses ProduceIllustration from ProduceVisual.tsx
 * API/ENV: Uses calculateCartSummary() from utils/commerce.ts
 * EDIT:    Adjust cart summary rows, coupon suggestions, or free-delivery bar styling here.
 * ============================================================================
 */
import { Bookmark, Minus, Plus, Tag, Trash2, Truck } from 'lucide-react';
import type { CartItem, Product, RegionConfig, UnitType } from '../../types';
import {
  COUPON_RULES,
  calculateCartSummary,
  formatMoney,
  getUnitDisplayLabel,
  getUnitPriceInr,
} from '../../utils/commerce';
import { ProduceIllustration } from './ProduceVisual';
import { EmptyCartState } from '../layout/StateViews';

interface CartViewProps {
  cart: CartItem[];
  savedForLater: CartItem[];
  products: Product[];
  region: RegionConfig;
  couponCode: string;
  onCouponChange: (code: string) => void;
  onUpdateQty: (productId: string, unit: UnitType, delta: number) => void;
  onRemoveItem: (productId: string, unit: UnitType) => void;
  onSaveForLater: (item: CartItem) => void;
  onMoveToCart: (item: CartItem) => void;
  onProceedCheckout: () => void;
  onBrowse: () => void;
  emptyCartLabel?: string;
  proceedLabel?: string;
}

export function CartView({
  cart,
  savedForLater,
  products,
  region,
  couponCode,
  onCouponChange,
  onUpdateQty,
  onRemoveItem,
  onSaveForLater,
  onMoveToCart,
  onProceedCheckout,
  onBrowse,
  emptyCartLabel,
  proceedLabel = 'Proceed to Checkout',
}: CartViewProps) {
  const productMap = new Map(products.map((p) => [p.id, p]));
  const summary = calculateCartSummary(cart, products, region, couponCode, 0);

  if (cart.length === 0 && savedForLater.length === 0) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <EmptyCartState message={emptyCartLabel} onBrowse={onBrowse} />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 pb-24">
      <h1 className="text-2xl sm:text-3xl font-bold text-[var(--f2h-ink)] mb-6">
        Your Fresh Basket ({cart.reduce((sum, i) => sum + i.quantity, 0)})
      </h1>

      {cart.length === 0 ? (
        <EmptyCartState message={emptyCartLabel} onBrowse={onBrowse} />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Cart Items */}
          <div className="lg:col-span-8 space-y-4">
            {/* Free delivery progress bar */}
            <div className="rounded-2xl bg-[var(--f2h-primary-light)] border border-[var(--f2h-border)] p-4">
              <div className="flex items-center justify-between gap-2 text-sm mb-2">
                <span className="inline-flex items-center gap-2 font-semibold text-[#2E7D32]">
                  <Truck className="w-4 h-4" aria-hidden="true" />
                  {summary.amountToFreeDeliveryInr === 0
                    ? 'You unlocked Free Farm-Direct Delivery!'
                    : `Add ${formatMoney(summary.amountToFreeDeliveryInr, region)} more for free delivery`}
                </span>
                <span className="font-mono text-xs font-semibold text-[#2E7D32] tabular-nums">
                  {summary.freeDeliveryProgress}%
                </span>
              </div>
              <div className="h-2.5 rounded-full bg-white/80 overflow-hidden shadow-inner">
                <div
                  className="h-full bg-[#2E7D32] progress-striped rounded-full transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
                  style={{ width: `${summary.freeDeliveryProgress}%` }}
                />
              </div>
            </div>

            {cart.map((item) => {
              const product = productMap.get(item.productId);
              if (!product) return null;
              const unitPrice = getUnitPriceInr(product, item.unit);
              return (
                <div
                  key={`${item.productId}-${item.unit}`}
                  className="card-elevate rounded-2xl bg-[var(--f2h-surface)] border border-[var(--f2h-border)] p-4 flex flex-col sm:flex-row gap-4"
                >
                  <div
                    className="w-full sm:w-32 aspect-[4/3] sm:aspect-square rounded-xl shrink-0 overflow-hidden"
                    style={{ backgroundColor: product.bgTone }}
                  >
                    <ProduceIllustration
                      productId={product.id}
                      visualKey={product.visualKey}
                      imageUrl={product.imageUrl}
                      alt={product.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1 flex flex-col justify-between gap-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <h3 className="font-bold text-base text-[var(--f2h-ink)]">{product.name}</h3>
                        <p className="text-xs text-[var(--f2h-ink-muted)] mt-0.5 tabular-nums">
                          {getUnitDisplayLabel(product.baseUnit, item.unit)} ·{' '}
                          {formatMoney(unitPrice, region)} each
                          {product.pricePerKgInr
                            ? ` (${formatMoney(product.pricePerKgInr, region)}/kg)`
                            : ''}
                        </p>
                      </div>
                      <div className="text-lg font-bold text-[var(--f2h-ink)] tabular-nums">
                        {formatMoney(unitPrice * item.quantity, region)}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="inline-flex items-center rounded-xl border border-[var(--f2h-border)] bg-[var(--f2h-bg)]">
                        <button
                          type="button"
                          aria-label={`Decrease quantity of ${product.name}`}
                          onClick={() => onUpdateQty(item.productId, item.unit, -1)}
                          className="min-h-[40px] min-w-[40px] flex items-center justify-center hover:bg-[var(--f2h-surface-muted)] rounded-s-xl cursor-pointer"
                        >
                          <Minus className="w-4 h-4" aria-hidden="true" />
                        </button>
                        <span className="w-9 text-center text-sm font-bold tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          aria-label={`Increase quantity of ${product.name}`}
                          onClick={() => onUpdateQty(item.productId, item.unit, 1)}
                          className="min-h-[40px] min-w-[40px] flex items-center justify-center hover:bg-[var(--f2h-surface-muted)] rounded-e-xl cursor-pointer"
                        >
                          <Plus className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>

                      <div className="flex items-center gap-3 text-xs font-semibold">
                        <button
                          type="button"
                          onClick={() => onSaveForLater(item)}
                          className="inline-flex items-center gap-1 text-[#2E7D32] hover:underline cursor-pointer"
                        >
                          <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
                          Save for later
                        </button>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(item.productId, item.unit)}
                          className="inline-flex items-center gap-1 text-[#C62828] hover:underline cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          Remove
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Sticky Price Summary */}
          <aside className="lg:col-span-4 lg:sticky lg:top-20 rounded-2xl bg-[var(--f2h-surface)] border border-[var(--f2h-border)] p-5 space-y-5 shadow-sm">
            <h2 className="text-lg font-bold text-[var(--f2h-ink)]">Order Summary</h2>

            {/* Coupon field */}
            <div className="space-y-2">
              <label htmlFor="coupon-input" className="text-xs font-semibold text-[var(--f2h-ink-muted)] inline-flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 text-[#FF6B1A]" aria-hidden="true" />
                Apply Coupon Code
              </label>
              <div className="flex gap-2">
                <input
                  id="coupon-input"
                  type="text"
                  value={couponCode}
                  onChange={(e) => onCouponChange(e.target.value.toUpperCase())}
                  placeholder="FRESH15"
                  className="flex-1 min-h-[42px] px-3 rounded-xl bg-[var(--f2h-bg)] border border-[var(--f2h-border)] text-sm font-mono uppercase text-[var(--f2h-ink)]"
                />
                {couponCode && (
                  <button
                    type="button"
                    onClick={() => onCouponChange('')}
                    className="px-3 rounded-xl border border-[var(--f2h-border)] text-xs font-semibold text-[var(--f2h-ink-muted)] cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>
              {summary.couponMessage && (
                <p
                  className={`text-xs font-medium ${
                    summary.couponValid ? 'text-[#2E7D32]' : 'text-[#B45309]'
                  }`}
                >
                  {summary.couponMessage}
                </p>
              )}
              <div className="flex flex-wrap gap-1.5 pt-1">
                {Object.keys(COUPON_RULES).map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => onCouponChange(code)}
                    className="px-2 py-1 rounded-md bg-[var(--f2h-surface-muted)] hover:bg-[var(--f2h-primary-light)] text-[11px] font-mono font-semibold text-[#2E7D32] cursor-pointer"
                  >
                    {code}
                  </button>
                ))}
              </div>
            </div>

            {/* Totals breakdown */}
            <dl className="space-y-2.5 text-sm border-t border-[var(--f2h-border)] pt-4 tabular-nums">
              <div className="flex justify-between">
                <dt className="text-[var(--f2h-ink-muted)]">Subtotal</dt>
                <dd className="font-medium text-[var(--f2h-ink)]">
                  {formatMoney(summary.subtotalInr, region)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[var(--f2h-ink-muted)]">Delivery Fee</dt>
                <dd className="font-medium text-[#2E7D32]">
                  {summary.deliveryFeeInr === 0
                    ? 'Free'
                    : formatMoney(summary.deliveryFeeInr, region)}
                </dd>
              </div>
              {summary.discountInr > 0 && (
                <div className="flex justify-between text-[#2E7D32]">
                  <dt>Discount</dt>
                  <dd className="font-semibold">−{formatMoney(summary.discountInr, region)}</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-[var(--f2h-ink-muted)]">Estimated Tax ({region.taxRate}%)</dt>
                <dd className="font-medium text-[var(--f2h-ink)]">
                  {formatMoney(summary.taxInr, region)}
                </dd>
              </div>
              <div className="flex justify-between text-lg font-extrabold pt-3 border-t border-[var(--f2h-border)]">
                <dt>Total</dt>
                <dd className="text-[var(--f2h-ink)]">{formatMoney(summary.totalInr, region)}</dd>
              </div>
            </dl>

            <button
              type="button"
              onClick={onProceedCheckout}
              className="btn-primary-orange w-full min-h-[50px] rounded-xl bg-[#FF6B1A] hover:bg-[#E55A0E] text-white font-bold text-sm cursor-pointer shadow-sm"
            >
              {proceedLabel}
            </button>
            <p className="text-xs text-center text-[var(--f2h-ink-subtle)]">
              Transparent farm-gate pricing · 24h freshness guarantee
            </p>
          </aside>
        </div>
      )}

      {/* Saved for Later */}
      {savedForLater.length > 0 && (
        <section className="mt-12">
          <h2 className="text-xl font-bold text-[var(--f2h-ink)] mb-4">
            Saved for Later ({savedForLater.length})
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {savedForLater.map((item) => {
              const p = productMap.get(item.productId);
              if (!p) return null;
              return (
                <div
                  key={`saved-${item.productId}-${item.unit}`}
                  className="rounded-2xl bg-[var(--f2h-surface)] border border-[var(--f2h-border)] p-4 flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="h-28 rounded-xl overflow-hidden mb-3" style={{ backgroundColor: p.bgTone }}>
                      <ProduceIllustration
                        productId={p.id}
                        visualKey={p.visualKey}
                        imageUrl={p.imageUrl}
                        alt={p.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="font-bold text-sm text-[var(--f2h-ink)]">{p.name}</div>
                    <div className="text-xs text-[var(--f2h-ink-muted)] tabular-nums">
                      {formatMoney(getUnitPriceInr(p, item.unit), region)} ·{' '}
                      {getUnitDisplayLabel(p.baseUnit, item.unit)}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onMoveToCart(item)}
                    className="min-h-[40px] w-full rounded-xl bg-[var(--f2h-primary-light)] text-[#2E7D32] text-xs font-bold hover:opacity-85 cursor-pointer"
                  >
                    Move to Basket
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
