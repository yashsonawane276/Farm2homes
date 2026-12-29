/**
 * ============================================================================
 * SECTION: CUSTOMER ACCOUNT & SUPPORT HUB
 * FILE:    src/components/storefront/AccountView.tsx
 * PURPOSE: Tabs for profile, addresses, saved payments, order history, wishlist, weekly veggie box subscriptions, Farm Coins wallet, referrals, notifications, and Support/FAQ.
 * API/ENV: Local app state persisted in App.tsx
 * EDIT:    Add new account tabs or support ticket fields here.
 * ============================================================================
 */
import { useState } from 'react';
import {
  Bell,
  ChevronDown,
  Coins,
  CreditCard,
  Gift,
  Heart,
  HelpCircle,
  LogIn,
  LogOut,
  MapPin,
  Package,
  RefreshCw,
  User,
} from 'lucide-react';
import type {
  AuthUser,
  Farmer,
  NotificationItem,
  Order,
  Product,
  RegionConfig,
  SavedAddress,
  SubscriptionBox,
  UnitType,
} from '../../types';
import { FAQS } from '../../data/seed';
import { formatMoney } from '../../utils/commerce';
import { ProductCard } from './ProductCard';
import { EmptyWishlistState } from '../layout/StateViews';

type AccountTab =
  | 'profile'
  | 'orders'
  | 'wishlist'
  | 'subscriptions'
  | 'rewards'
  | 'notifications'
  | 'support';

export function AccountView({
  initialTab = 'profile',
  activeTab,
  onTabChange,
  addresses,
  orders,
  products,
  farmers,
  wishlist,
  subscriptions,
  coinsBalance,
  notifications,
  region,
  onToggleWishlist,
  onAddToCart,
  onOpenProduct,
  onOpenFarmer,
  onTrackOrder,
  onToggleSubscription,
  onMarkNotificationsRead,
  onSubmitTicket,
  authUser,
  onOpenLogin,
  onLogout,
}: {
  initialTab?: AccountTab;
  activeTab?: AccountTab;
  onTabChange?: (tab: AccountTab) => void;
  addresses: SavedAddress[];
  orders: Order[];
  products: Product[];
  farmers: Farmer[];
  wishlist: string[];
  subscriptions: SubscriptionBox[];
  coinsBalance: number;
  notifications: NotificationItem[];
  region: RegionConfig;
  onToggleWishlist: (id: string) => void;
  onAddToCart: (p: Product, unit: UnitType, qty: number) => void;
  onOpenProduct: (id: string) => void;
  onOpenFarmer: (id: string) => void;
  onTrackOrder: (orderId: string) => void;
  onToggleSubscription: (id: string) => void;
  onMarkNotificationsRead: () => void;
  onSubmitTicket: (subject: string, category: string, message: string) => void;
  authUser?: AuthUser | null;
  onOpenLogin?: () => void;
  onLogout?: () => void;
}) {
  const [internalTab, setInternalTab] = useState<AccountTab>(initialTab);
  const tab = activeTab ?? internalTab;
  const setTab = (next: AccountTab) => {
    setInternalTab(next);
    onTabChange?.(next);
  };
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketCat, setTicketCat] = useState('Delivery');
  const [ticketMsg, setTicketMsg] = useState('');

  const farmerMap = new Map(farmers.map((f) => [f.id, f]));
  const wishlistedProducts = products.filter((p) => wishlist.includes(p.id));
  const unreadCount = notifications.filter((n) => !n.read).length;

  const tabs: Array<{ id: AccountTab; label: string; Icon: typeof User }> = [
    { id: 'profile', label: 'Profile & Addresses', Icon: User },
    { id: 'orders', label: 'Order History', Icon: Package },
    { id: 'wishlist', label: `Wishlist (${wishlist.length})`, Icon: Heart },
    { id: 'subscriptions', label: 'Veggie Boxes', Icon: RefreshCw },
    { id: 'rewards', label: 'Coins & Refer', Icon: Coins },
    { id: 'notifications', label: `Alerts${unreadCount ? ` (${unreadCount})` : ''}`, Icon: Bell },
    { id: 'support', label: 'Support & FAQ', Icon: HelpCircle },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <h1 className="text-2xl sm:text-3xl font-bold text-[var(--f2h-ink)]">
          {tab === 'support' ? 'Help Center & Support' : 'My Household Account'}
        </h1>

        {authUser ? (
          <div className="flex flex-wrap items-center gap-3 rounded-xl bg-[var(--f2h-surface)] border border-[var(--f2h-border)] px-4 py-2 text-xs">
            <div>
              <div className="font-bold text-[var(--f2h-ink)]">{authUser.name}</div>
              <div className="text-[var(--f2h-ink-muted)]">{authUser.email}</div>
            </div>
            {onLogout && (
              <button
                type="button"
                onClick={onLogout}
                className="min-h-[34px] inline-flex items-center gap-1.5 px-3 rounded-lg border border-[#C62828]/40 text-[#C62828] hover:bg-[#FEF2F2] font-semibold cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                Log Out
              </button>
            )}
          </div>
        ) : (
          onOpenLogin && (
            <button
              type="button"
              onClick={onOpenLogin}
              className="btn-primary-green min-h-[40px] inline-flex items-center gap-2 px-4 rounded-xl bg-[#2E7D32] text-white text-xs font-semibold cursor-pointer"
            >
              <LogIn className="w-4 h-4" aria-hidden="true" />
              Sign In / Register
            </button>
          )
        )}
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto pb-4 mb-6 border-b border-[var(--f2h-border)]">
        {tabs.map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              tab === id
                ? 'bg-[#2E7D32] text-white'
                : 'bg-[var(--f2h-surface)] border border-[var(--f2h-border)] text-[var(--f2h-ink)] hover:bg-[var(--f2h-primary-light)]'
            }`}
          >
            <Icon className="w-4 h-4" aria-hidden="true" />
            {label}
          </button>
        ))}
      </div>

      {tab === 'profile' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="rounded-2xl bg-[var(--f2h-surface)] border border-[var(--f2h-border)] p-6 space-y-3">
            <h2 className="text-lg font-bold text-[var(--f2h-ink)]">Household Profile</h2>
            <p className="text-sm text-[var(--f2h-ink-muted)]">Yash Sonawane · yashsonawane0561@gmail.com</p>
            <p className="text-sm text-[var(--f2h-ink-muted)]">Member since 2026 · Privacy preference: Minimal telemetry</p>
            <div className="pt-3 border-t border-[var(--f2h-border)] space-y-2">
              <div className="text-sm font-semibold inline-flex items-center gap-2 text-[var(--f2h-ink)]">
                <CreditCard className="w-4 h-4 text-[#2E7D32]" aria-hidden="true" />
                Saved Payments
              </div>
              <div className="text-xs text-[var(--f2h-ink-muted)]">
                UPI: yash@okaxis (Default) · Visa ending in 4242
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-[var(--f2h-surface)] border border-[var(--f2h-border)] p-6 space-y-3">
            <h2 className="text-lg font-bold text-[var(--f2h-ink)] inline-flex items-center gap-2">
              <MapPin className="w-4 h-4 text-[#2E7D32]" aria-hidden="true" />
              Saved Addresses
            </h2>
            {addresses.map((a) => (
              <div key={a.id} className="rounded-xl bg-[var(--f2h-bg)] border border-[var(--f2h-border)] p-3 text-sm">
                <div className="font-semibold text-[var(--f2h-ink)]">
                  {a.label} · {a.recipient}
                </div>
                <div className="text-xs text-[var(--f2h-ink-muted)]">
                  {a.line1}, {a.city} – {a.pinCode}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'orders' && (
        <div className="space-y-4">
          {orders.map((o) => (
            <div
              key={o.id}
              className="rounded-2xl bg-[var(--f2h-surface)] border border-[var(--f2h-border)] p-5 flex flex-wrap items-center justify-between gap-4"
            >
              <div>
                <div className="font-mono font-bold text-sm text-[#2E7D32]">{o.id}</div>
                <div className="text-sm font-semibold text-[var(--f2h-ink)] mt-0.5">
                  {o.items.map((i) => i.name).join(', ')}
                </div>
                <div className="text-xs text-[var(--f2h-ink-muted)] mt-0.5">
                  {o.slot} · Status: <strong className="capitalize">{o.status.replace(/_/g, ' ')}</strong>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <span className="font-bold tabular-nums">{formatMoney(o.totalInr, region)}</span>
                <button
                  type="button"
                  onClick={() => onTrackOrder(o.id)}
                  className="min-h-[40px] px-4 rounded-xl bg-[var(--f2h-primary-light)] text-[#2E7D32] text-xs font-semibold cursor-pointer"
                >
                  Track / Details
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'wishlist' &&
        (wishlistedProducts.length === 0 ? (
          <EmptyWishlistState onBrowse={() => onOpenProduct(products[0].id)} />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {wishlistedProducts.map((p) => (
              <ProductCard
                key={p.id}
                product={p}
                farmer={farmerMap.get(p.farmerId)}
                region={region}
                wishlisted={true}
                onToggleWishlist={onToggleWishlist}
                onAddToCart={onAddToCart}
                onOpenProduct={onOpenProduct}
                onOpenFarmer={onOpenFarmer}
              />
            ))}
          </div>
        ))}

      {tab === 'subscriptions' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {subscriptions.map((sub) => (
            <div
              key={sub.id}
              className="rounded-2xl bg-[var(--f2h-surface)] border border-[var(--f2h-border)] p-6 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-bold text-lg text-[var(--f2h-ink)]">{sub.name}</h2>
                  <span
                    className={`text-xs font-bold px-2.5 py-1 rounded-lg ${
                      sub.active
                        ? 'bg-[var(--f2h-primary-light)] text-[#2E7D32]'
                        : 'bg-[var(--f2h-surface-muted)] text-[var(--f2h-ink-muted)]'
                    }`}
                  >
                    {sub.active ? 'Active' : 'Paused'}
                  </span>
                </div>
                <p className="text-sm text-[var(--f2h-ink-muted)] mt-2">{sub.contents}</p>
                <p className="text-xs text-[var(--f2h-ink-subtle)] mt-2 tabular-nums">
                  {sub.frequency} · {formatMoney(sub.priceInr, region)} / box · Next: {sub.nextDelivery}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onToggleSubscription(sub.id)}
                className="min-h-[42px] px-4 rounded-xl border border-[var(--f2h-border)] text-sm font-semibold hover:bg-[var(--f2h-surface-muted)] cursor-pointer"
              >
                {sub.active ? 'Pause Subscription' : 'Resume Subscription'}
              </button>
            </div>
          ))}
        </div>
      )}

      {tab === 'rewards' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="rounded-2xl bg-[var(--f2h-primary-light)] border border-[var(--f2h-border)] p-6 space-y-2">
            <div className="inline-flex items-center gap-2 text-sm font-semibold text-[#2E7D32]">
              <Coins className="w-5 h-5" aria-hidden="true" />
              Farm Coins Wallet
            </div>
            <div className="text-4xl font-extrabold text-[#1F2A24] tabular-nums">
              {coinsBalance} Coins
            </div>
            <p className="text-sm text-[#516158]">
              Worth {formatMoney(coinsBalance, region)} off your next harvest baskets. Earn 5% coins on every order and rating.
            </p>
          </div>
          <div className="rounded-2xl bg-[#FFF3EB] dark:bg-[#352116] border border-[#FF6B1A]/30 p-6 space-y-3">
            <div className="inline-flex items-center gap-2 text-sm font-semibold text-[#FF6B1A]">
              <Gift className="w-5 h-5" aria-hidden="true" />
              Refer & Earn
            </div>
            <p className="text-sm text-[var(--f2h-ink)]">
              Invite friends to Fam2Home. They get {formatMoney(100, region)} off their first box, and you earn 100 Farm Coins.
            </p>
            <div className="rounded-xl bg-[var(--f2h-surface)] border border-[var(--f2h-border)] px-4 py-2.5 font-mono font-bold text-sm tracking-wider text-center">
              YASHFARM100
            </div>
          </div>
        </div>
      )}

      {tab === 'notifications' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={onMarkNotificationsRead}
              className="text-xs font-semibold text-[#2E7D32] hover:underline cursor-pointer"
            >
              Mark all as read
            </button>
          </div>
          {notifications.map((n) => (
            <div
              key={n.id}
              className={`rounded-2xl border p-4 ${
                n.read
                  ? 'bg-[var(--f2h-surface)] border-[var(--f2h-border)]'
                  : 'bg-[var(--f2h-primary-light)] border-[#2E7D32]/30'
              }`}
            >
              <div className="flex justify-between gap-2 text-sm font-bold text-[var(--f2h-ink)]">
                <span>{n.title}</span>
                <span className="text-xs font-normal text-[var(--f2h-ink-subtle)]">{n.time}</span>
              </div>
              <p className="text-sm text-[var(--f2h-ink-muted)] mt-1">{n.body}</p>
            </div>
          ))}
        </div>
      )}

      {tab === 'support' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 space-y-3">
            <h2 className="text-xl font-bold text-[var(--f2h-ink)] mb-2">Frequently Asked Questions</h2>
            {FAQS.map((faq, idx) => (
              <div
                key={faq.q}
                className="rounded-2xl bg-[var(--f2h-surface)] border border-[var(--f2h-border)] overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                  aria-expanded={openFaq === idx}
                  className="w-full px-5 py-4 text-start flex items-center justify-between gap-3 font-semibold text-sm text-[var(--f2h-ink)] cursor-pointer"
                >
                  <span>{faq.q}</span>
                  <ChevronDown
                    className={`w-4 h-4 shrink-0 transition-transform ${openFaq === idx ? 'rotate-180' : ''}`}
                    aria-hidden="true"
                  />
                </button>
                {openFaq === idx && (
                  <p className="px-5 pb-4 text-sm text-[var(--f2h-ink-muted)] leading-relaxed">
                    {faq.a}
                  </p>
                )}
              </div>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!ticketSubject.trim() || !ticketMsg.trim()) return;
              onSubmitTicket(ticketSubject.trim(), ticketCat, ticketMsg.trim());
              setTicketSubject('');
              setTicketMsg('');
            }}
            className="lg:col-span-5 rounded-2xl bg-[var(--f2h-surface)] border border-[var(--f2h-border)] p-6 space-y-4 h-fit"
          >
            <h2 className="text-lg font-bold text-[var(--f2h-ink)]">Raise a Support Ticket</h2>
            <input
              value={ticketSubject}
              onChange={(e) => setTicketSubject(e.target.value)}
              placeholder="Subject"
              required
              className="w-full min-h-[42px] px-3 rounded-xl bg-[var(--f2h-bg)] border border-[var(--f2h-border)] text-sm"
            />
            <select
              value={ticketCat}
              onChange={(e) => setTicketCat(e.target.value)}
              className="w-full min-h-[42px] px-3 rounded-xl bg-[var(--f2h-bg)] border border-[var(--f2h-border)] text-sm"
            >
              <option>Delivery</option>
              <option>Product Quality</option>
              <option>Payments & Refunds</option>
              <option>Farmer Onboarding</option>
            </select>
            <textarea
              value={ticketMsg}
              onChange={(e) => setTicketMsg(e.target.value)}
              rows={4}
              placeholder="Tell us how we can help..."
              required
              className="w-full p-3 rounded-xl bg-[var(--f2h-bg)] border border-[var(--f2h-border)] text-sm"
            />
            <button
              type="submit"
              className="w-full min-h-[46px] rounded-xl bg-[#2E7D32] text-white font-semibold text-sm hover:bg-[#256628] cursor-pointer"
            >
              Submit Ticket
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
