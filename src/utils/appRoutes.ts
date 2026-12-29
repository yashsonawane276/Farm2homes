/**
 * ============================================================================
 * SECTION: CENTRALIZED ROUTE PARSER & URL BUILDER
 * FILE:    src/utils/appRoutes.ts
 * PURPOSE: Pure URL <-> App navigation state mapping for React Router HashRouter
 *          across all 4 roles (customer, farmer, delivery, admin) and Design System.
 * API/ENV: Pure TypeScript (unit-tested with node:test)
 * EDIT:    Add new routes, portal tabs, or query parameters here.
 * ============================================================================
 */
import type { AppRole, AuthRole, Category, CustomerPage } from '../types';

export type AccountTab =
  | 'profile'
  | 'orders'
  | 'wishlist'
  | 'subscriptions'
  | 'rewards'
  | 'notifications'
  | 'support';

export type FarmerTab =
  | 'dashboard'
  | 'products'
  | 'orders'
  | 'earnings'
  | 'profile'
  | 'onboarding';

export type AdminTab =
  | 'analytics'
  | 'approvals'
  | 'moderation'
  | 'orders'
  | 'users'
  | 'banners'
  | 'tickets';

export type DsTab = 'ia' | 'wireframes' | 'tokens' | 'states' | 'handoff';

export interface ParsedAppRoute {
  role: AppRole;
  page: CustomerPage;
  isLoginRoute: boolean;
  shopCategory: Category | 'All';
  shopQuery: string;
  shopPage: number;
  productId?: string;
  farmerId?: string;
  orderId?: string;
  accountTab: AccountTab;
  farmerTab: FarmerTab;
  adminTab: AdminTab;
  designTab: DsTab;
}

const VALID_ACCOUNT_TABS = new Set<AccountTab>([
  'profile',
  'orders',
  'wishlist',
  'subscriptions',
  'rewards',
  'notifications',
  'support',
]);

const VALID_FARMER_TABS = new Set<FarmerTab>([
  'dashboard',
  'products',
  'orders',
  'earnings',
  'profile',
  'onboarding',
]);

const VALID_ADMIN_TABS = new Set<AdminTab>([
  'analytics',
  'approvals',
  'moderation',
  'orders',
  'users',
  'banners',
  'tickets',
]);

const VALID_DS_TABS = new Set<DsTab>(['ia', 'wireframes', 'tokens', 'states', 'handoff']);

export function getRoleHomePath(role: AppRole): string {
  switch (role) {
    case 'farmer':
      return '/farmer/dashboard';
    case 'delivery':
      return '/delivery';
    case 'admin':
      return '/admin/analytics';
    case 'design':
      return '/design/ia';
    default:
      return '/';
  }
}

export function buildAppRoutePath(target: {
  role?: AppRole;
  page?: CustomerPage;
  shopCategory?: Category | 'All';
  shopQuery?: string;
  shopPage?: number;
  productId?: string;
  farmerId?: string;
  orderId?: string;
  accountTab?: AccountTab;
  farmerTab?: FarmerTab;
  adminTab?: AdminTab;
  designTab?: DsTab;
}): string {
  const role = target.role ?? 'customer';

  if (role === 'farmer') {
    const tab = target.farmerTab ?? 'dashboard';
    return `/farmer/${tab}`;
  }
  if (role === 'delivery') {
    return '/delivery';
  }
  if (role === 'admin') {
    const tab = target.adminTab ?? 'analytics';
    return `/admin/${tab}`;
  }
  if (role === 'design') {
    const tab = target.designTab ?? 'ia';
    return `/design/${tab}`;
  }

  const page = target.page ?? 'home';
  switch (page) {
    case 'home':
      return '/';
    case 'shop': {
      const params = new URLSearchParams();
      if (target.shopCategory && target.shopCategory !== 'All') {
        params.set('category', target.shopCategory);
      }
      if (target.shopQuery && target.shopQuery.trim()) {
        params.set('q', target.shopQuery.trim());
      }
      if (typeof target.shopPage === 'number' && Number.isInteger(target.shopPage) && target.shopPage > 1) {
        params.set('page', String(target.shopPage));
      }
      const qs = params.toString();
      return qs ? `/shop?${qs}` : '/shop';
    }
    case 'product':
      return target.productId ? `/product/${encodeURIComponent(target.productId)}` : '/shop';
    case 'farmer':
      return target.farmerId ? `/farmer-profile/${encodeURIComponent(target.farmerId)}` : '/';
    case 'cart':
      return '/cart';
    case 'checkout':
      return '/checkout';
    case 'tracking': {
      const params = new URLSearchParams();
      if (target.orderId) params.set('id', target.orderId);
      const qs = params.toString();
      return qs ? `/orders?${qs}` : '/orders';
    }
    case 'support':
      return '/support';
    case 'account': {
      const tab = target.accountTab ?? 'profile';
      if (tab === 'profile') return '/account';
      return `/account?tab=${encodeURIComponent(tab)}`;
    }
    default:
      return '/';
  }
}

export function parseAppRoute(pathname: string, search = ''): ParsedAppRoute {
  const cleanPath = (pathname || '/').replace(/\/+$/, '') || '/';
  const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
  const parts = cleanPath.split('/').filter(Boolean);

  const base: ParsedAppRoute = {
    role: 'customer',
    page: 'home',
    isLoginRoute: false,
    shopCategory: 'All',
    shopQuery: '',
    shopPage: 1,
    accountTab: 'profile',
    farmerTab: 'dashboard',
    adminTab: 'analytics',
    designTab: 'ia',
  };

  if (parts.length === 0) return base;

  const head = parts[0].toLowerCase();
  const second = parts[1] ? decodeURIComponent(parts[1]) : undefined;

  if (head === 'login') {
    return { ...base, isLoginRoute: true };
  }

  if (head === 'farmer') {
    const tab = second && VALID_FARMER_TABS.has(second as FarmerTab) ? (second as FarmerTab) : 'dashboard';
    return { ...base, role: 'farmer', farmerTab: tab };
  }

  if (head === 'delivery') {
    return { ...base, role: 'delivery' };
  }

  if (head === 'admin') {
    const tab = second && VALID_ADMIN_TABS.has(second as AdminTab) ? (second as AdminTab) : 'analytics';
    return { ...base, role: 'admin', adminTab: tab };
  }

  if (head === 'design') {
    const tab = second && VALID_DS_TABS.has(second as DsTab) ? (second as DsTab) : 'ia';
    return { ...base, role: 'design', designTab: tab };
  }

  if (head === 'shop' || head === 'categories') {
    const rawCat = params.get('category');
    const q = params.get('q') ?? '';
    const rawPage = Number(params.get('page'));
    const shopPage = Number.isInteger(rawPage) && rawPage > 1 ? rawPage : 1;
    return {
      ...base,
      role: 'customer',
      page: 'shop',
      shopCategory: (rawCat && rawCat.trim() ? rawCat.trim() : 'All') as Category | 'All',
      shopQuery: q,
      shopPage,
    };
  }

  if (head === 'product' && second) {
    return { ...base, role: 'customer', page: 'product', productId: second };
  }

  if (head === 'farmer-profile' && second) {
    return { ...base, role: 'customer', page: 'farmer', farmerId: second };
  }

  if (head === 'cart') {
    return { ...base, role: 'customer', page: 'cart' };
  }

  if (head === 'checkout') {
    return { ...base, role: 'customer', page: 'checkout' };
  }

  if (head === 'orders' || head === 'tracking') {
    const orderId = params.get('id') || second || undefined;
    return { ...base, role: 'customer', page: 'tracking', orderId };
  }

  if (head === 'support') {
    return { ...base, role: 'customer', page: 'support', accountTab: 'support' };
  }

  if (head === 'wishlist') {
    return { ...base, role: 'customer', page: 'account', accountTab: 'wishlist' };
  }

  if (head === 'account' || head === 'profile') {
    const rawTab = params.get('tab') as AccountTab | null;
    const tab = rawTab && VALID_ACCOUNT_TABS.has(rawTab) ? rawTab : 'profile';
    return { ...base, role: 'customer', page: 'account', accountTab: tab };
  }

  return base;
}

/**
 * Only clear a persisted auth session on an explicit 401/expired response from
 * the backend — never on transient network errors, 5xx outages, or static hosts.
 */
export function shouldClearSessionOnVerifyFailure(res: {
  ok: boolean;
  status: number;
  isStaticFallback?: boolean;
}): boolean {
  if (res.ok || res.isStaticFallback) return false;
  return res.status === 401;
}

/** Resolve which protected AuthRole applies to a given AppRole. */
export function getAuthRoleForAppRole(role: AppRole): AuthRole {
  return role === 'farmer' || role === 'admin' || role === 'delivery' ? role : 'customer';
}

/**
 * React Router stores the zero-based history stack position on `window.history.state.idx`.
 * Return true only when a real prior in-app history entry exists so Back never exits the site.
 */
export function canNavigateBackInApp(historyState: unknown): boolean {
  if (!historyState || typeof historyState !== 'object') return false;
  const idx = (historyState as { idx?: unknown }).idx;
  return typeof idx === 'number' && Number.isFinite(idx) && idx > 0;
}
