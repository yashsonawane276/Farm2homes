/**
 * ============================================================================
 * SECTION: DESIGN SYSTEM & TOKEN PREVIEW
 * FILE:    src/components/portals/DesignSystemView.tsx
 * PURPOSE: Live showcase of Fam2Home color palette, typography, copyable CSS tokens, and every required empty/loading/error UI state.
 * API/ENV: Uses src/tokens/designTokens.ts
 * EDIT:    Add previews for newly created shared UI components here.
 * ============================================================================
 */
import { useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';
import { designTokens, generateTokensCSS } from '../../tokens/designTokens';
import {
  EmptyCartState,
  EmptyWishlistState,
  FarmerPendingBanner,
  NoSearchResultsState,
  OfflineBanner,
  OrderCancelledState,
  PaymentFailedState,
  ProductGridSkeleton,
} from '../layout/StateViews';

type DsTab = 'ia' | 'wireframes' | 'tokens' | 'states' | 'handoff';

export function DesignSystemView({
  activeTab,
  onTabChange,
}: {
  activeTab?: DsTab;
  onTabChange?: (tab: DsTab) => void;
} = {}) {
  const [internalTab, setInternalTab] = useState<DsTab>('ia');
  const tab = activeTab ?? internalTab;
  const setTab = (next: DsTab) => {
    setInternalTab(next);
    onTabChange?.(next);
  };
  const [tokenFmt, setTokenFmt] = useState<'css' | 'json'>('css');
  const [copied, setCopied] = useState(false);

  const tokenText =
    tokenFmt === 'css' ? generateTokensCSS() : JSON.stringify(designTokens, null, 2);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(tokenText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleDownload = () => {
    const blob = new Blob([tokenText], {
      type: tokenFmt === 'css' ? 'text/css' : 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = tokenFmt === 'css' ? 'fam2home-tokens.css' : 'fam2home-tokens.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[var(--f2h-ink)]">
          Design System, IA & Developer Handoff
        </h1>
        <p className="text-sm text-[var(--f2h-ink-muted)] mt-1">
          Complete Fam2Home deliverables: architecture flows, wireframe blueprints, exportable tokens, required UI states, and responsive specs.
        </p>
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto pb-3 border-b border-[var(--f2h-border)]">
        {[
          { id: 'ia' as const, label: 'IA & User Flows' },
          { id: 'wireframes' as const, label: 'Wireframe Blueprints' },
          { id: 'tokens' as const, label: 'Design Tokens' },
          { id: 'states' as const, label: 'All 9 Required States' },
          { id: 'handoff' as const, label: 'Handoff Specs' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`min-h-[42px] px-4 rounded-xl text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer ${
              tab === t.id
                ? 'bg-[#2E7D32] text-white'
                : 'bg-[var(--f2h-surface)] border border-[var(--f2h-border)] text-[var(--f2h-ink)]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'ia' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[
            {
              role: 'Customer Flow (< 4 min checkout)',
              steps: [
                'Home (Pin code, Search/Voice/AI, Hero, Categories)',
                'Shop Catalog (Filter sidebar, Sort, Grid/List)',
                'Product Detail (Zoom, Unit toggle, Farmer Card, Reviews)',
                'Cart (Free-delivery bar, Coupons, Editable Qty)',
                'Checkout (Address, Slot, UPI/Card/COD, Coins)',
                'Order Tracking (Live Timeline, Map, OTP, Reorder)',
              ],
            },
            {
              role: 'Farmer Portal (< 3 min listing)',
              steps: [
                'Onboarding (Farm details, Location pin, Cert upload, KYC)',
                'Dashboard (Orders, 7/30d Sales chart, Low-stock alerts)',
                'Products (Add/Edit, Bulk CSV upload, Pause/Activate)',
                'Orders (Accept/Reject, Packing checklist, Dispatch)',
                'Earnings & Payouts (Transactions, UTR Schedule)',
              ],
            },
            {
              role: 'Admin Panel',
              steps: [
                'Analytics (GMV, Active farmers, On-time performance)',
                'Farmer Approval Queue (Verify or reject KYC)',
                'Product Moderation (Approve or flag listings)',
                'Orders & Refunds (Issue customer refunds)',
                'Banners & Support Tickets',
              ],
            },
            {
              role: 'Delivery Partner Flow',
              steps: [
                'Toggle Availability (Online / Offline)',
                'View Assigned Orders & Optimized Route Map',
                'Confirm Farm Hub Pickup via QR Scan',
                'Verify Customer Handover OTP & Complete Drop',
                'Review Instant Payout Summary',
              ],
            },
          ].map((flow) => (
            <div
              key={flow.role}
              className="rounded-2xl bg-[var(--f2h-surface)] border border-[var(--f2h-border)] p-6 space-y-4"
            >
              <h2 className="font-bold text-lg text-[#2E7D32]">{flow.role}</h2>
              <ol className="space-y-2.5 text-sm text-[var(--f2h-ink)]">
                {flow.steps.map((step, i) => (
                  <li key={step} className="flex items-start gap-3">
                    <span className="w-6 h-6 rounded-full bg-[var(--f2h-primary-light)] text-[#2E7D32] text-xs font-bold flex items-center justify-center shrink-0 tabular-nums">
                      {i + 1}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </div>
      )}

      {tab === 'wireframes' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[
            {
              name: 'Home (Desktop 1440 / Mobile 390)',
              blocks: ['3-Zone Header + Utility Strip', 'Search + Voice + AI Bar', 'Hero Carousel (12-col Split)', 'Category Chips Row', 'Popular Items Grid (4-col)', 'Farmer Stories + Organic Grid'],
            },
            {
              name: 'Shop & Product Detail',
              blocks: ['Active Filter Chips Bar', 'Left Filter Rail (3-col)', 'Product Grid / List (9-col)', 'PDP Zoom Gallery + Sticky CTA', 'Farmer Card + Certs', 'Nutrition + Reviews'],
            },
            {
              name: 'Cart, Checkout & Tracking',
              blocks: ['Free-Delivery Progress Bar', 'Item Rows + Stepper', 'Sticky Order Summary', 'Address + Slot + Payment', '4-Step Live Status Timeline', 'Route Map + OTP Handover'],
            },
          ].map((wf) => (
            <div
              key={wf.name}
              className="rounded-2xl bg-[var(--f2h-surface)] border border-[var(--f2h-border)] p-5 space-y-3"
            >
              <h3 className="font-bold text-sm text-[var(--f2h-ink)]">{wf.name}</h3>
              <div className="space-y-2">
                {wf.blocks.map((b) => (
                  <div
                    key={b}
                    className="rounded-lg border border-dashed border-[var(--f2h-border)] bg-[var(--f2h-bg)] px-3 py-2 text-xs text-[var(--f2h-ink-muted)] font-mono"
                  >
                    {b}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'tokens' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[
              { name: 'Primary Green', hex: '#2E7D32' },
              { name: 'Light Surface', hex: '#E8F5E9' },
              { name: 'Accent Orange', hex: '#FF6B1A' },
              { name: 'Neutral Dark', hex: '#1F2A24' },
            ].map((sw) => (
              <div key={sw.hex} className="rounded-2xl bg-[var(--f2h-surface)] border border-[var(--f2h-border)] overflow-hidden">
                <div className="h-20" style={{ backgroundColor: sw.hex }} />
                <div className="p-3">
                  <div className="text-xs font-bold text-[var(--f2h-ink)]">{sw.name}</div>
                  <div className="text-xs font-mono text-[var(--f2h-ink-muted)]">{sw.hex}</div>
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-2xl bg-[var(--f2h-surface)] border border-[var(--f2h-border)] overflow-hidden">
            <div className="px-5 py-3 border-b border-[var(--f2h-border)] flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex rounded-lg bg-[var(--f2h-surface-muted)] p-0.5 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setTokenFmt('css')}
                  className={`px-3 py-1 rounded-md cursor-pointer ${tokenFmt === 'css' ? 'bg-[var(--f2h-surface)] text-[#2E7D32]' : ''}`}
                >
                  CSS Variables
                </button>
                <button
                  type="button"
                  onClick={() => setTokenFmt('json')}
                  className={`px-3 py-1 rounded-md cursor-pointer ${tokenFmt === 'json' ? 'bg-[var(--f2h-surface)] text-[#2E7D32]' : ''}`}
                >
                  JSON Tokens
                </button>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--f2h-border)] text-xs font-semibold cursor-pointer"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-[#2E7D32]" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
                <button
                  type="button"
                  onClick={handleDownload}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#2E7D32] text-white text-xs font-semibold cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export
                </button>
              </div>
            </div>
            <pre className="p-5 text-xs font-mono overflow-x-auto text-[var(--f2h-ink)] leading-relaxed">
              {tokenText}
            </pre>
          </div>
        </div>
      )}

      {tab === 'states' && (
        <div className="space-y-6">
          <div className="space-y-2">
            <h3 className="text-sm font-bold text-[var(--f2h-ink-muted)]">1. Empty Cart</h3>
            <EmptyCartState onBrowse={() => {}} />
          </div>
          <div className="space-y-2">
            <h3 className="text-sm font-bold text-[var(--f2h-ink-muted)]">2. No Internet Connection</h3>
            <OfflineBanner onRetry={() => {}} />
          </div>
          <div className="space-y-2">
            <h3 className="text-sm font-bold text-[var(--f2h-ink-muted)]">3. Search with No Results</h3>
            <NoSearchResultsState query="Dragonfruit" onClear={() => {}} onSelectSuggestion={() => {}} />
          </div>
          <div className="space-y-2">
            <h3 className="text-sm font-bold text-[var(--f2h-ink-muted)]">4. Empty Wishlist</h3>
            <EmptyWishlistState onBrowse={() => {}} />
          </div>
          <div className="space-y-2">
            <h3 className="text-sm font-bold text-[var(--f2h-ink-muted)]">5. Loading Skeletons</h3>
            <ProductGridSkeleton count={4} />
          </div>
          <div className="space-y-2">
            <h3 className="text-sm font-bold text-[var(--f2h-ink-muted)]">6. Payment Failed & Retry</h3>
            <PaymentFailedState amountLabel="₹418" onRetry={() => {}} onSwitchCod={() => {}} />
          </div>
          <div className="space-y-2">
            <h3 className="text-sm font-bold text-[var(--f2h-ink-muted)]">7. Order Cancelled & Refund Status</h3>
            <OrderCancelledState orderId="F2H-9402" refundStatus="Refund Initiated" totalLabel="₹418" onReorder={() => {}} />
          </div>
          <div className="space-y-2">
            <h3 className="text-sm font-bold text-[var(--f2h-ink-muted)]">8. Farmer Pending Verification</h3>
            <FarmerPendingBanner farmName="Satpura Millet Homestead" />
          </div>
          <div className="rounded-2xl bg-[var(--f2h-surface)] border border-[var(--f2h-border)] p-5 text-sm text-[var(--f2h-ink-muted)]">
            <strong className="text-[var(--f2h-ink)]">9. Out of Stock:</strong> Live on the Shop page on &ldquo;Wild Blackberries (Seasonal)&rdquo; (both product card overlay and PDP disabled buy controls).
          </div>
        </div>
      )}

      {tab === 'handoff' && (
        <div className="rounded-2xl bg-[var(--f2h-surface)] border border-[var(--f2h-border)] p-6 space-y-4">
          <h2 className="text-lg font-bold text-[var(--f2h-ink)]">Developer Handoff Specifications</h2>
          <table className="w-full text-sm">
            <tbody className="divide-y divide-[var(--f2h-border)]">
              {[
                ['Responsive Breakpoints', 'Mobile 390px · Tablet 768px · Desktop 1440px (max-w-7xl container)'],
                ['Minimum Touch Targets', '44×44px for all primary buttons, steppers, and bottom nav items'],
                ['Contrast & Accessibility', 'WCAG 2.1 AA (≥4.5:1 text), keyboard focus-visible rings, aria-labels on icon buttons, alt text on all artwork'],
                ['Typography Scale', 'H1 32–40px · H2 24px · Body 16px · Minimum caption 14px (dense tags 12px UI controls)'],
                ['Motion & Latency', '160–220ms cubic-bezier(0.16, 1, 0.3, 1) · compositor-only (transform/opacity) · prefers-reduced-motion compliant'],
                ['Localization & Currency', 'EN, HI, ES, AR (full dir="rtl" switch) · Region tax/currency config (INR 5%, USD 8%, EUR 7%)'],
              ].map(([k, v]) => (
                <tr key={k}>
                  <td className="py-3 pe-4 font-semibold text-[var(--f2h-ink)] w-56 align-top">{k}</td>
                  <td className="py-3 text-[var(--f2h-ink-muted)]">{v}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
