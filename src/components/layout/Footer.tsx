/**
 * ============================================================================
 * SECTION: SITE FOOTER & TRUST STRIP
 * FILE:    src/components/layout/Footer.tsx
 * PURPOSE: Trust highlights, app store badges, quick links to storefront & portals, and payment/privacy notice.
 * IMAGES:  /assets/farmtohome/fam2home-logo.png (brand logo)
 * API/ENV: None
 * EDIT:    Edit footer columns, store links, or copyright/payment copy here.
 * ============================================================================
 */
import { ShieldCheck, Smartphone, Truck, RotateCcw } from 'lucide-react';
import type { AppRole, CustomerPage } from '../../types';
import { resolveAssetUrl } from '../../utils/assetUrl';

export function Footer({
  onRoleChange,
  onNavigate,
}: {
  onRoleChange: (role: AppRole) => void;
  onNavigate: (page: CustomerPage) => void;
}) {
  return (
    <footer className="mt-16 border-t border-[var(--f2h-border)] bg-[var(--f2h-surface)] pb-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        {/* Trust strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 pb-10 mb-10 border-b border-[var(--f2h-border)]">
          <div className="flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-[#2E7D32] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <h3 className="text-sm font-semibold text-[var(--f2h-ink)]">NPOP Organic Verified</h3>
              <p className="text-xs text-[var(--f2h-ink-muted)] mt-0.5">Lab-tested residue-free farm lots.</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Truck className="w-5 h-5 text-[#2E7D32] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <h3 className="text-sm font-semibold text-[var(--f2h-ink)]">Dawn-to-Door Freshness</h3>
              <p className="text-xs text-[var(--f2h-ink-muted)] mt-0.5">Express 10–30 min neighborhood hubs.</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <RotateCcw className="w-5 h-5 text-[#2E7D32] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <h3 className="text-sm font-semibold text-[var(--f2h-ink)]">24-Hour Fresh Guarantee</h3>
              <p className="text-xs text-[var(--f2h-ink-muted)] mt-0.5">Instant replacement or full refund policy.</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Smartphone className="w-5 h-5 text-[#FF6B1A] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <h3 className="text-sm font-semibold text-[var(--f2h-ink)]">Mobile Apps</h3>
              <p className="text-xs text-[var(--f2h-ink-muted)] mt-0.5">Available for iOS & Android households.</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              {/*
                PICTURE SECTION: Footer Brand Logo
                File path: /public/assets/farmtohome/fam2home-logo.png
              */}
              <img
                src={resolveAssetUrl('assets/farmtohome/fam2home-logo.png')}
                alt="Fam2Home"
                width={512}
                height={423}
                className="h-12 sm:h-14 w-auto aspect-[512/423] max-w-none object-contain shrink-0 dark:bg-white/95 dark:rounded-xl dark:px-1.5 dark:py-1"
              />
              <span className="text-xl font-extrabold tracking-tight leading-none text-[var(--f2h-ink)]">
                Fam<span className="text-[#FF6B1A]">2</span>Home
              </span>
            </div>
            <p className="text-sm text-[var(--f2h-ink-muted)]">
              Fresh from Farmers, Direct to Your Home. Transparent farm-gate pricing and zero middlemen.
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={() => onNavigate('support')}
                className="btn-tactile px-4 py-2 rounded-xl bg-[#1F2A24] dark:bg-[#2E7D32] text-white text-xs font-semibold hover:opacity-95 shadow-xs cursor-pointer"
              >
                Get on Google Play
              </button>
              <button
                type="button"
                onClick={() => onNavigate('support')}
                className="btn-tactile px-4 py-2 rounded-xl bg-[#1F2A24] dark:bg-[#2E7D32] text-white text-xs font-semibold hover:opacity-95 shadow-xs cursor-pointer"
              >
                Download on App Store
              </button>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-[var(--f2h-ink)] mb-3">Shop</h4>
            <ul className="space-y-2 text-sm text-[var(--f2h-ink-muted)]">
              <li>
                <button type="button" onClick={() => { onRoleChange('customer'); onNavigate('shop'); }} className="hover:text-[#2E7D32] cursor-pointer">
                  All Produce
                </button>
              </li>
              <li>
                <button type="button" onClick={() => { onRoleChange('customer'); onNavigate('account'); }} className="hover:text-[#2E7D32] cursor-pointer">
                  Weekly Veggie Box
                </button>
              </li>
              <li>
                <button type="button" onClick={() => { onRoleChange('customer'); onNavigate('tracking'); }} className="hover:text-[#2E7D32] cursor-pointer">
                  Track Delivery
                </button>
              </li>
              <li>
                <button type="button" onClick={() => { onRoleChange('customer'); onNavigate('support'); }} className="hover:text-[#2E7D32] cursor-pointer">
                  Return & Refund Policy
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-[var(--f2h-ink)] mb-3">Workspaces</h4>
            <ul className="space-y-2 text-sm text-[var(--f2h-ink-muted)]">
              <li>
                <button type="button" onClick={() => onRoleChange('farmer')} className="hover:text-[#2E7D32] cursor-pointer">
                  Farmer Portal
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onRoleChange('delivery')} className="hover:text-[#2E7D32] cursor-pointer">
                  Delivery Partner View
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onRoleChange('admin')} className="hover:text-[#2E7D32] cursor-pointer">
                  Admin Panel
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onRoleChange('design')} className="hover:text-[#2E7D32] cursor-pointer">
                  Design System & Tokens
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-[var(--f2h-ink)] mb-3">Payments & Privacy</h4>
            <p className="text-sm text-[var(--f2h-ink-muted)] mb-3">
              UPI / QR, Debit & Credit Cards, Digital Wallets, and Cash on Delivery supported with encrypted checkout.
            </p>
            <p className="text-xs text-[var(--f2h-ink-subtle)]">
              We respect your data privacy and never sell household purchase history.
            </p>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-[var(--f2h-border)] flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--f2h-ink-subtle)]">
          <span>© 2026 Fam2Home Marketplace. Direct farm commerce platform.</span>
          <span>WCAG 2.1 AA · Multilingual & RTL Ready</span>
        </div>
      </div>
    </footer>
  );
}
