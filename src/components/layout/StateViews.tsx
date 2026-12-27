/**
 * ============================================================================
 * SECTION: REUSABLE EMPTY, LOADING & ERROR STATES
 * FILE:    src/components/layout/StateViews.tsx
 * PURPOSE: Shared UI states for empty cart, empty wishlist, offline banner, no search results, product skeletons, payment failed, cancelled order, and pending farmer.
 * API/ENV: None
 * EDIT:    Customize empty-state illustrations, error copy, or retry button labels here.
 * ============================================================================
 */
import {
  AlertTriangle,
  Clock,
  Heart,
  Search,
  ShoppingBasket,
  WifiOff,
  XCircle,
} from 'lucide-react';

export function EmptyCartState({
  message = 'Your basket is empty. Fill it with fresh farm produce.',
  onBrowse,
}: {
  message?: string;
  onBrowse: () => void;
}) {
  return (
    <div className="rounded-2xl bg-[var(--f2h-surface)] border border-[var(--f2h-border)] p-10 text-center max-w-lg mx-auto">
      <div className="w-16 h-16 mx-auto rounded-2xl bg-[var(--f2h-primary-light)] text-[#2E7D32] flex items-center justify-center mb-4">
        <ShoppingBasket className="w-8 h-8" aria-hidden="true" />
      </div>
      <h2 className="text-xl font-bold text-[var(--f2h-ink)] mb-2">Your basket is empty</h2>
      <p className="text-[var(--f2h-ink-muted)] text-sm mb-6">{message}</p>
      <button
        type="button"
        onClick={onBrowse}
        className="min-h-[44px] px-6 py-2.5 rounded-xl bg-[#FF6B1A] hover:bg-[#E55A0E] text-white font-semibold text-sm transition-colors cursor-pointer"
      >
        Browse Fresh Produce
      </button>
    </div>
  );
}

export function OfflineBanner({ onRetry }: { onRetry?: () => void }) {
  return (
    <div
      role="alert"
      className="rounded-xl bg-[#FFF3EB] dark:bg-[#352116] border border-[#FF6B1A]/30 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-sm"
    >
      <div className="flex items-center gap-2.5 text-[var(--f2h-ink)]">
        <WifiOff className="w-5 h-5 text-[#FF6B1A] shrink-0" aria-hidden="true" />
        <span>
          <strong>No internet connection.</strong> Showing cached farm catalog. Some live updates may pause until reconnected.
        </span>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="px-3 py-1.5 rounded-lg bg-[#FF6B1A] text-white text-xs font-semibold hover:bg-[#E55A0E] transition-colors cursor-pointer"
        >
          Retry Connection
        </button>
      )}
    </div>
  );
}

export function NoSearchResultsState({
  query,
  onClear,
  onSelectSuggestion,
}: {
  query: string;
  onClear: () => void;
  onSelectSuggestion: (term: string) => void;
}) {
  const suggestions = ['Tomatoes', 'A2 Milk', 'Spinach', 'Apples', 'Honey', 'Organic'];
  return (
    <div className="rounded-2xl bg-[var(--f2h-surface)] border border-[var(--f2h-border)] p-10 text-center">
      <div className="w-14 h-14 mx-auto rounded-2xl bg-[var(--f2h-surface-muted)] text-[var(--f2h-ink-muted)] flex items-center justify-center mb-4">
        <Search className="w-7 h-7" aria-hidden="true" />
      </div>
      <h3 className="text-lg font-bold text-[var(--f2h-ink)] mb-1">
        No produce found{query ? ` for "${query}"` : ''}
      </h3>
      <p className="text-sm text-[var(--f2h-ink-muted)] mb-5">
        Try a broader search term or explore popular farm harvests below.
      </p>
      <div className="flex flex-wrap justify-center gap-2 mb-6">
        {suggestions.map((term) => (
          <button
            key={term}
            type="button"
            onClick={() => onSelectSuggestion(term)}
            className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-[var(--f2h-primary-light)] text-[#2E7D32] text-sm font-medium hover:opacity-85 transition-opacity cursor-pointer"
          >
            {term}
          </button>
        ))}
      </div>
      <button
        type="button"
        onClick={onClear}
        className="min-h-[44px] px-5 py-2 rounded-xl border border-[var(--f2h-border)] text-sm font-semibold text-[var(--f2h-ink)] hover:bg-[var(--f2h-surface-muted)] transition-colors cursor-pointer"
      >
        Clear All Filters
      </button>
    </div>
  );
}

export function EmptyWishlistState({ onBrowse }: { onBrowse: () => void }) {
  return (
    <div className="rounded-2xl bg-[var(--f2h-surface)] border border-[var(--f2h-border)] p-10 text-center">
      <div className="w-14 h-14 mx-auto rounded-2xl bg-[#FFF3EB] dark:bg-[#352116] text-[#FF6B1A] flex items-center justify-center mb-4">
        <Heart className="w-7 h-7" aria-hidden="true" />
      </div>
      <h3 className="text-lg font-bold text-[var(--f2h-ink)] mb-1">Your wishlist is empty</h3>
      <p className="text-sm text-[var(--f2h-ink-muted)] mb-5">
        Save seasonal fruits, greens, and dairy favorites to reorder quickly each week.
      </p>
      <button
        type="button"
        onClick={onBrowse}
        className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#2E7D32] text-white text-sm font-semibold hover:bg-[#256628] transition-colors cursor-pointer"
      >
        Explore Produce
      </button>
    </div>
  );
}

export function ProductGridSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div
      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5"
      aria-busy="true"
      aria-label="Loading products"
    >
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="rounded-2xl bg-[var(--f2h-surface)] border border-[var(--f2h-border)] overflow-hidden p-3 space-y-3"
        >
          <div className="h-40 rounded-xl skeleton-shimmer" />
          <div className="h-4 w-1/2 rounded skeleton-shimmer" />
          <div className="h-5 w-3/4 rounded skeleton-shimmer" />
          <div className="h-4 w-1/3 rounded skeleton-shimmer" />
          <div className="h-10 w-full rounded-xl skeleton-shimmer" />
        </div>
      ))}
    </div>
  );
}

export function PaymentFailedState({
  amountLabel,
  onRetry,
  onSwitchCod,
}: {
  amountLabel: string;
  onRetry: () => void;
  onSwitchCod: () => void;
}) {
  return (
    <div
      role="alert"
      className="rounded-2xl bg-[#FEF2F2] dark:bg-[#2F1A1A] border border-[#C62828]/30 p-6 text-center space-y-3"
    >
      <div className="w-12 h-12 mx-auto rounded-full bg-[#C62828]/10 text-[#C62828] flex items-center justify-center">
        <AlertTriangle className="w-6 h-6" aria-hidden="true" />
      </div>
      <h3 className="text-lg font-bold text-[#991B1B] dark:text-[#FCA5A5]">
        Payment could not be completed
      </h3>
      <p className="text-sm text-[var(--f2h-ink-muted)] max-w-md mx-auto">
        No money was deducted for {amountLabel}. Please retry your payment method or switch to Cash on Delivery.
      </p>
      <div className="flex flex-wrap justify-center gap-3 pt-2">
        <button
          type="button"
          onClick={onRetry}
          className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#C62828] text-white text-sm font-semibold hover:bg-[#B71C1C] transition-colors cursor-pointer"
        >
          Retry Payment
        </button>
        <button
          type="button"
          onClick={onSwitchCod}
          className="min-h-[44px] px-5 py-2.5 rounded-xl border border-[var(--f2h-border)] bg-[var(--f2h-surface)] text-sm font-semibold text-[var(--f2h-ink)] cursor-pointer"
        >
          Pay Cash on Delivery
        </button>
      </div>
    </div>
  );
}

export function OrderCancelledState({
  orderId,
  refundStatus,
  totalLabel,
  onReorder,
}: {
  orderId: string;
  refundStatus: string;
  totalLabel: string;
  onReorder: () => void;
}) {
  return (
    <div className="rounded-2xl bg-[#FEF2F2] dark:bg-[#2F1A1A] border border-[#C62828]/25 p-5 flex flex-wrap items-center justify-between gap-4">
      <div className="flex items-start gap-3">
        <XCircle className="w-6 h-6 text-[#C62828] shrink-0 mt-0.5" aria-hidden="true" />
        <div>
          <h3 className="font-bold text-[var(--f2h-ink)]">Order {orderId} Cancelled</h3>
          <p className="text-sm text-[var(--f2h-ink-muted)]">
            Refund status: <strong className="text-[#2E7D32]">{refundStatus}</strong> · Amount: {totalLabel} (3–5 business days to original payment source).
          </p>
        </div>
      </div>
      <button
        type="button"
        onClick={onReorder}
        className="min-h-[44px] px-4 py-2 rounded-xl bg-[#FF6B1A] text-white text-sm font-semibold hover:bg-[#E55A0E] cursor-pointer"
      >
        Reorder Items
      </button>
    </div>
  );
}

export function FarmerPendingBanner({
  farmName,
  onGoAdmin,
}: {
  farmName: string;
  onGoAdmin?: () => void;
}) {
  return (
    <div className="rounded-2xl bg-[#FFF8E1] dark:bg-[#332B15] border border-[#D97706]/35 p-5 flex flex-wrap items-center justify-between gap-4">
      <div className="flex items-start gap-3">
        <Clock className="w-6 h-6 text-[#B45309] shrink-0 mt-0.5" aria-hidden="true" />
        <div>
          <h3 className="font-bold text-[var(--f2h-ink)]">
            {farmName} — Pending Verification
          </h3>
          <p className="text-sm text-[var(--f2h-ink-muted)]">
            Our quality team is reviewing your NPOP certification, location pin, and bank KYC. Estimated review time: under 24 hours.
          </p>
        </div>
      </div>
      {onGoAdmin && (
        <button
          type="button"
          onClick={onGoAdmin}
          className="min-h-[40px] px-4 py-2 rounded-xl bg-[#2E7D32] text-white text-xs font-semibold hover:bg-[#256628] cursor-pointer whitespace-nowrap"
        >
          Review in Admin Queue
        </button>
      )}
    </div>
  );
}
