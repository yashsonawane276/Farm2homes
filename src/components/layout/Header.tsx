/**
 * ============================================================================
 * SECTION: SITE HEADER & RESPONSIVE MENU DRAWER
 * FILE:    src/components/layout/Header.tsx
 * PURPOSE: Top navigation bar, portal tabs (Storefront/Farmer/Admin/Delivery/Design System), pin code/currency/language selectors, and mobile menu drawer.
 * IMAGES:  /assets/farmtohome/fam2home-logo.png (brand logo)
 * API/ENV: None directly (delegates sign-in/logout & navigation callbacks to App.tsx)
 * EDIT:    Edit top navigation links, logo sizing, or utility strip options here.
 * ============================================================================
 */
import { useState } from 'react';
import {
  MapPin,
  Moon,
  ShoppingBasket,
  Sun,
  Globe,
  Wifi,
  WifiOff,
  Lock,
  LogIn,
  LogOut,
  Menu,
  X,
  CheckCircle2,
  Heart,
} from 'lucide-react';
import type { AppRole, AuthRole, AuthUser, CustomerPage, LocaleCode, RegionCode } from '../../types';
import { LOCALE_LABELS, PIN_LOCATIONS, REGIONS, type UiStrings } from '../../data/seed';
import { resolveAssetUrl } from '../../utils/assetUrl';

interface HeaderProps {
  role: AppRole;
  onRoleChange: (role: AppRole) => void;
  page: CustomerPage;
  onNavigate: (page: CustomerPage) => void;
  cartCount: number;
  wishlistCount?: number;
  cartBadgePop: boolean;
  strings: UiStrings;
  pinCode: string;
  onPinChange: (pin: string) => void;
  locale: LocaleCode;
  onLocaleChange: (locale: LocaleCode) => void;
  region: RegionCode;
  onRegionChange: (region: RegionCode) => void;
  darkMode: boolean;
  onToggleDark: () => void;
  offline: boolean;
  onToggleOffline: () => void;
  authenticatedRoles: Record<AuthRole, AuthUser | null>;
  activeAuthUser: AuthUser | null;
  onOpenCustomerLogin: () => void;
  onOpenWishlist?: () => void;
  onLogoutRole: (role: AuthRole) => void;
}

export function Header({
  role,
  onRoleChange,
  page,
  onNavigate,
  cartCount,
  wishlistCount = 0,
  cartBadgePop,
  strings,
  pinCode,
  onPinChange,
  locale,
  onLocaleChange,
  region,
  onRegionChange,
  darkMode,
  onToggleDark,
  offline,
  onToggleOffline,
  authenticatedRoles,
  activeAuthUser,
  onOpenCustomerLogin,
  onOpenWishlist,
  onLogoutRole,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems: Array<{ id: CustomerPage; label: string }> = [
    { id: 'home', label: strings.navHome },
    { id: 'shop', label: strings.navShop },
    { id: 'tracking', label: strings.navOrders },
    { id: 'account', label: strings.navAccount },
    { id: 'support', label: strings.navSupport },
  ];

  const roles: Array<{ id: AppRole; label: string; protectedRole?: AuthRole }> = [
    { id: 'customer', label: 'Storefront' },
    { id: 'farmer', label: 'Farmer Portal', protectedRole: 'farmer' },
    { id: 'delivery', label: 'Delivery Partner', protectedRole: 'delivery' },
    { id: 'admin', label: 'Admin Panel', protectedRole: 'admin' },
    { id: 'design', label: 'Design System' },
  ];

  return (
    <>
      {/* Main Desktop-First Website Navigation Bar */}
      <header className="sticky top-0 z-40 bg-[var(--f2h-surface)]/95 backdrop-blur border-b border-[var(--f2h-border)]">
        <div className="max-w-7xl mx-auto h-16 sm:h-[72px] lg:h-[78px] px-4 sm:px-5 lg:px-6 flex items-center justify-between gap-2 sm:gap-3 lg:gap-8">
          {/* Zone 1: Brand mark */}
          <button
            type="button"
            onClick={() => {
              onRoleChange('customer');
              onNavigate('home');
              setMobileMenuOpen(false);
            }}
            className="btn-tactile flex items-center gap-2 sm:gap-2.5 lg:gap-3 shrink-0 whitespace-nowrap cursor-pointer rounded-lg focus-visible:outline-2"
            aria-label="Fam2Home Home"
          >
            {/*
              PICTURE SECTION: Main Header Brand Logo
              File path: /public/assets/farmtohome/fam2home-logo.png
              How to edit: Replace the PNG file in public/assets/farmtohome/ to update across the entire site.
            */}
            <img
              src={resolveAssetUrl('assets/farmtohome/fam2home-logo.png')}
              alt="Fam2Home logo"
              width={512}
              height={423}
              className="h-11 sm:h-[50px] lg:h-[58px] w-auto aspect-[512/423] max-w-none object-contain shrink-0 dark:bg-white/95 dark:rounded-xl dark:px-1.5 dark:py-0.5"
            />
            <span className="text-lg sm:text-xl lg:text-[22px] font-extrabold tracking-tight leading-none text-[#1F2A24] dark:text-[#EDF3EE]">
              Fam<span className="text-[#FF6B1A]">2</span>Home
            </span>
          </button>

          {/* Zone 2: Primary website links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center md:gap-4 lg:gap-6 text-sm font-medium"
          >
            {navItems.map((item) => {
              const active = role === 'customer' && page === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-active={active}
                  onClick={() => {
                    onRoleChange('customer');
                    onNavigate(item.id);
                  }}
                  className={`nav-link-animated py-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'text-[#2E7D32] font-semibold'
                      : 'text-[var(--f2h-ink-muted)] hover:text-[var(--f2h-ink)]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Auth & Basket actions + Mobile website menu button */}
          <div className="flex items-center gap-2 shrink-0">
            {activeAuthUser ? (
              <button
                type="button"
                onClick={() => onLogoutRole(activeAuthUser.role)}
                title={`Signed in as ${activeAuthUser.email} — Click to log out`}
                className="btn-tactile hidden sm:inline-flex min-h-[40px] items-center gap-1.5 px-2.5 lg:px-3.5 rounded-xl border border-[var(--f2h-border)] bg-[var(--f2h-surface)] hover:border-[#C62828]/50 hover:text-[#C62828] text-xs font-semibold text-[var(--f2h-ink)] whitespace-nowrap cursor-pointer"
              >
                <span className="max-w-[90px] lg:max-w-[100px] truncate">{activeAuthUser.name.split(' ')[0]}</span>
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenCustomerLogin}
                className="btn-tactile hidden sm:inline-flex min-h-[40px] items-center gap-1.5 px-2.5 lg:px-3.5 rounded-xl border border-[var(--f2h-border)] bg-[var(--f2h-surface)] hover:border-[#2E7D32] hover:text-[#2E7D32] text-xs font-semibold text-[var(--f2h-ink)] whitespace-nowrap cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Sign In</span>
              </button>
            )}

            {onOpenWishlist && (
              <button
                type="button"
                onClick={() => {
                  onRoleChange('customer');
                  onOpenWishlist();
                }}
                aria-label={`Open wishlist with ${wishlistCount} saved items`}
                title="Saved wishlist"
                className="btn-tactile hidden lg:inline-flex relative min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-[var(--f2h-border)] bg-[var(--f2h-surface)] hover:border-[#FF8F00] text-[var(--f2h-ink-muted)] hover:text-[#D86E00] cursor-pointer"
              >
                <Heart className="w-4 h-4" aria-hidden="true" />
                {wishlistCount > 0 && (
                  <span className="absolute -top-1.5 -end-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#D86E00] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {wishlistCount}
                  </span>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                onRoleChange('customer');
                onNavigate('cart');
                setMobileMenuOpen(false);
              }}
              aria-label={`Open cart with ${cartCount} items`}
              className="btn-primary-green min-h-[42px] inline-flex items-center gap-1.5 lg:gap-2 px-3 lg:px-4 py-2 rounded-xl bg-[#2E7D32] hover:bg-[#256628] text-white text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
            >
              <ShoppingBasket className="w-4 h-4" aria-hidden="true" />
              <span className="hidden lg:inline">Basket</span>
              <span
                className={`inline-flex items-center justify-center min-w-[22px] h-[22px] px-1.5 rounded-full bg-[#FF6B1A] text-white text-xs font-bold tabular-nums ${
                  cartBadgePop ? 'animate-badge-pop' : ''
                }`}
              >
                {cartCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className="md:hidden min-h-[42px] min-w-[42px] inline-flex items-center justify-center rounded-xl border border-[var(--f2h-border)] bg-[var(--f2h-surface)] text-[var(--f2h-ink)] cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" aria-hidden="true" /> : <Menu className="w-5 h-5" aria-hidden="true" />}
            </button>
          </div>
        </div>

        {/* Standard Responsive Website Mobile Menu Drawer (No app-style bottom bar) */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-[var(--f2h-border)] bg-[var(--f2h-surface)] px-4 py-4 space-y-4 shadow-lg">
            <nav aria-label="Mobile website navigation" className="grid grid-cols-1 gap-1">
              {navItems.map((item) => {
                const active = role === 'customer' && page === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onRoleChange('customer');
                      onNavigate(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`min-h-[44px] text-start px-3 rounded-xl text-sm font-semibold cursor-pointer ${
                      active
                        ? 'bg-[var(--f2h-primary-light)] text-[#2E7D32]'
                        : 'text-[var(--f2h-ink)] hover:bg-[var(--f2h-surface-muted)]'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </nav>

            <div className="pt-3 border-t border-[var(--f2h-border)] flex items-center justify-between gap-2">
              {activeAuthUser ? (
                <button
                  type="button"
                  onClick={() => {
                    onLogoutRole(activeAuthUser.role);
                    setMobileMenuOpen(false);
                  }}
                  className="min-h-[42px] w-full inline-flex items-center justify-center gap-2 rounded-xl border border-[#C62828]/40 text-[#C62828] text-sm font-semibold cursor-pointer"
                >
                  <LogOut className="w-4 h-4" aria-hidden="true" />
                  Log Out ({activeAuthUser.name.split(' ')[0]})
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    onOpenCustomerLogin();
                    setMobileMenuOpen(false);
                  }}
                  className="min-h-[42px] w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#2E7D32] text-white text-sm font-semibold cursor-pointer"
                >
                  <LogIn className="w-4 h-4" aria-hidden="true" />
                  Sign In / Create Account
                </button>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Secondary Website Utility & Portal Directory Bar */}
      <div className="bg-[var(--f2h-surface-muted)] border-b border-[var(--f2h-border)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
          {/* Portal Switcher with live auth indicators */}
          <div className="flex items-center gap-1 overflow-x-auto max-w-full no-scrollbar" role="tablist" aria-label="Website portals">
            {roles.map((r) => {
              const isAuthed = r.protectedRole ? Boolean(authenticatedRoles[r.protectedRole]) : false;
              return (
                <button
                  key={r.id}
                  role="tab"
                  aria-selected={role === r.id}
                  type="button"
                  onClick={() => onRoleChange(r.id)}
                  className={`min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1 rounded-lg font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    role === r.id
                      ? 'bg-[var(--f2h-surface)] text-[#2E7D32] font-semibold shadow-sm border border-[var(--f2h-border)]'
                      : 'text-[var(--f2h-ink-muted)] hover:text-[var(--f2h-ink)]'
                  }`}
                >
                  {r.protectedRole &&
                    (isAuthed ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#2E7D32]" aria-label="Signed in" />
                    ) : (
                      <Lock className="w-3 h-3 opacity-70" aria-label="Sign in required" />
                    ))}
                  <span>{r.label}</span>
                </button>
              );
            })}
          </div>

          {/* Location, Region/Currency, Language/RTL, Theme, Offline toggle */}
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-1.5 bg-[var(--f2h-surface)] border border-[var(--f2h-border)] rounded-lg px-2 py-1 text-[var(--f2h-ink)]">
              <MapPin className="w-3.5 h-3.5 text-[#2E7D32]" aria-hidden="true" />
              <span className="sr-only">Delivery Pin Code</span>
              <select
                value={pinCode}
                onChange={(e) => onPinChange(e.target.value)}
                className="bg-transparent text-xs font-medium focus:outline-none cursor-pointer"
              >
                {PIN_LOCATIONS.map((loc) => (
                  <option key={loc.pin} value={loc.pin} className="text-[#1F2A24] bg-white">
                    {loc.pin} · {loc.area}
                  </option>
                ))}
              </select>
            </label>

            <label className="inline-flex items-center gap-1 bg-[var(--f2h-surface)] border border-[var(--f2h-border)] rounded-lg px-2 py-1 text-[var(--f2h-ink)]">
              <span className="sr-only">Currency region</span>
              <select
                value={region}
                onChange={(e) => onRegionChange(e.target.value as RegionCode)}
                className="bg-transparent text-xs font-medium focus:outline-none cursor-pointer"
              >
                {Object.values(REGIONS).map((r) => (
                  <option key={r.code} value={r.code} className="text-[#1F2A24] bg-white">
                    {r.currency} ({r.symbol})
                  </option>
                ))}
              </select>
            </label>

            <label className="inline-flex items-center gap-1 bg-[var(--f2h-surface)] border border-[var(--f2h-border)] rounded-lg px-2 py-1 text-[var(--f2h-ink)]">
              <Globe className="w-3.5 h-3.5 text-[var(--f2h-ink-muted)]" aria-hidden="true" />
              <span className="sr-only">Language</span>
              <select
                value={locale}
                onChange={(e) => onLocaleChange(e.target.value as LocaleCode)}
                className="bg-transparent text-xs font-medium focus:outline-none cursor-pointer"
              >
                {(Object.keys(LOCALE_LABELS) as LocaleCode[]).map((code) => (
                  <option key={code} value={code} className="text-[#1F2A24] bg-white">
                    {LOCALE_LABELS[code].label}
                  </option>
                ))}
              </select>
            </label>

            <button
              type="button"
              onClick={onToggleOffline}
              aria-label={offline ? 'Go back online' : 'Simulate offline mode'}
              title={offline ? 'Offline mode active (click to reconnect)' : 'Simulate no internet connection'}
              className={`min-h-[30px] inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-xs font-medium cursor-pointer transition-colors ${
                offline
                  ? 'bg-[#FFF3EB] border-[#FF6B1A] text-[#C2410C]'
                  : 'bg-[var(--f2h-surface)] border-[var(--f2h-border)] text-[var(--f2h-ink-muted)] hover:text-[var(--f2h-ink)]'
              }`}
            >
              {offline ? <WifiOff className="w-3.5 h-3.5" aria-hidden="true" /> : <Wifi className="w-3.5 h-3.5" aria-hidden="true" />}
              <span className="hidden sm:inline">{offline ? 'Offline' : 'Online'}</span>
            </button>

            <button
              type="button"
              onClick={onToggleDark}
              aria-label={darkMode ? 'Switch to light theme' : 'Switch to dark theme'}
              className="min-h-[30px] min-w-[30px] inline-flex items-center justify-center rounded-lg bg-[var(--f2h-surface)] border border-[var(--f2h-border)] text-[var(--f2h-ink)] hover:bg-[var(--f2h-primary-light)] transition-colors cursor-pointer"
            >
              {darkMode ? <Sun className="w-3.5 h-3.5" aria-hidden="true" /> : <Moon className="w-3.5 h-3.5" aria-hidden="true" />}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
