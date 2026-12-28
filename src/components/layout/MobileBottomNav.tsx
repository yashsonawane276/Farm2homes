/**
 * ============================================================================
 * SECTION: MOBILE STICKY BOTTOM NAVIGATION
 * FILE:    src/components/layout/MobileBottomNav.tsx
 * PURPOSE: Thumb-friendly sticky bottom navigation bar on mobile viewports (< md) with live Wishlist & Cart count badges.
 * API/ENV: None
 * EDIT:    Adjust tab items, badge colors, or icons here.
 * ============================================================================
 */
import { Heart, Home, ShoppingBag, ShoppingBasket, User } from 'lucide-react';
import type { CustomerPage } from '../../types';

interface MobileBottomNavProps {
  page: CustomerPage;
  activeTab: 'home' | 'shop' | 'wishlist' | 'cart' | 'account';
  cartCount: number;
  wishlistCount: number;
  onSelectHome: () => void;
  onSelectShop: () => void;
  onSelectWishlist: () => void;
  onSelectCart: () => void;
  onSelectAccount: () => void;
}

export function MobileBottomNav({
  activeTab,
  cartCount,
  wishlistCount,
  onSelectHome,
  onSelectShop,
  onSelectWishlist,
  onSelectCart,
  onSelectAccount,
}: MobileBottomNavProps) {
  const items: Array<{
    id: 'home' | 'shop' | 'wishlist' | 'cart' | 'account';
    label: string;
    badge?: number;
    icon: typeof Home;
    onClick: () => void;
  }> = [
    { id: 'home', label: 'Home', icon: Home, onClick: onSelectHome },
    { id: 'shop', label: 'Shop', icon: ShoppingBag, onClick: onSelectShop },
    { id: 'wishlist', label: 'Wishlist', icon: Heart, badge: wishlistCount, onClick: onSelectWishlist },
    { id: 'cart', label: 'Cart', icon: ShoppingBasket, badge: cartCount, onClick: onSelectCart },
    { id: 'account', label: 'Account', icon: User, onClick: onSelectAccount },
  ];

  return (
    <nav
      aria-label="Mobile quick navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-[var(--f2h-surface)]/95 backdrop-blur-md border-t border-[var(--f2h-border)] shadow-[0_-4px_20px_rgba(0,0,0,0.06)] pb-[env(safe-area-inset-bottom)]"
    >
      <div className="grid grid-cols-5 h-[62px] px-1">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={item.onClick}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex flex-col items-center justify-center gap-0.5 rounded-xl transition-colors cursor-pointer ${
                isActive
                  ? 'text-[#2E7D32] dark:text-[#66BB6A]'
                  : 'text-[var(--f2h-ink-muted)] hover:text-[var(--f2h-ink)]'
              }`}
            >
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 w-8 h-[3px] rounded-b-full bg-[#2E7D32] dark:bg-[#66BB6A]"
                />
              )}
              <span className="relative inline-flex items-center justify-center">
                <Icon className={`w-5 h-5 ${isActive ? 'stroke-[2.4]' : 'stroke-[1.9]'}`} aria-hidden="true" />
                {typeof item.badge === 'number' && item.badge > 0 && (
                  <span
                    className={`absolute -top-1.5 -end-2.5 min-w-[17px] h-[17px] px-1 rounded-full text-[10px] font-bold flex items-center justify-center tabular-nums text-white ${
                      item.id === 'cart' ? 'bg-[#D86E00]' : 'bg-[#2E7D32]'
                    }`}
                  >
                    {item.badge > 99 ? '99+' : item.badge}
                  </span>
                )}
              </span>
              <span className={`text-[11px] leading-none mt-0.5 ${isActive ? 'font-bold' : 'font-medium'}`}>
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
