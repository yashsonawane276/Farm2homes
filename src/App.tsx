/**
 * ============================================================================
 * SECTION: ROOT APP SHELL, ROUTER & STATE STORE
 * FILE:    src/App.tsx
 * PURPOSE: Gates website behind MainLoginScreen until signed in, manages navigation across Customer/Farmer/Admin/Delivery portals, cart, orders, and Google Maps provider.
 * API/ENV: authApi (/api/auth/*) | Shared Google Maps Provider (VITE_GOOGLE_MAPS_API_KEY) | localStorage `fam2home_state_v1` (non-auth UI state only)
 * EDIT:    Add new top-level pages, portal tabs, or shared state handlers in this file.
 * ============================================================================
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useNavigationType } from 'react-router-dom';
import type {
  AppRole,
  AuthRole,
  AuthUser,
  CartItem,
  Category,
  CustomerPage,
  DeliveryTask,
  Farmer,
  HeroBanner,
  LocaleCode,
  NotificationItem,
  Order,
  PaymentMethod,
  Product,
  RegionCode,
  Review,
  SavedAddress,
  SubscriptionBox,
  SupportTicket,
  UnitType,
} from './types';
import {
  INITIAL_ADDRESSES,
  INITIAL_BANNERS,
  INITIAL_DELIVERY_TASKS,
  INITIAL_FARMERS,
  INITIAL_NOTIFICATIONS,
  INITIAL_ORDERS,
  INITIAL_PAYOUTS,
  INITIAL_PRODUCTS,
  INITIAL_REVIEWS,
  INITIAL_SUBSCRIPTIONS,
  INITIAL_TICKETS,
  LOCALE_LABELS,
  REGIONS,
  TRANSLATIONS,
} from './data/seed';
import { EXTENDED_CATALOG_PRODUCTS } from './data/catalog';
import { calculateCartSummary, getNextOrderStatus, getUnitPriceInr } from './utils/commerce';
import {
  buildAppRoutePath,
  canNavigateBackInApp,
  getAuthRoleForAppRole,
  getRoleHomePath,
  parseAppRoute,
  shouldClearSessionOnVerifyFailure,
  type AccountTab,
  type AdminTab,
  type DsTab,
  type FarmerTab,
} from './utils/appRoutes';
import {
  loadPersistedPreviewMode,
  loadPersistedSessions,
  savePersistedPreviewMode,
  savePersistedSessions,
} from './utils/sessionStorage';
import { authApi, stateApi } from './services/api';
import { Header } from './components/layout/Header';
import { Footer } from './components/layout/Footer';
import { MobileBottomNav } from './components/layout/MobileBottomNav';
import { StorefrontHome } from './components/storefront/StorefrontHome';
import { ShopView } from './components/storefront/ShopView';
import { ProductDetailView } from './components/storefront/ProductDetailView';
import { FarmerProfileView } from './components/storefront/FarmerProfileView';
import { CartView } from './components/storefront/CartView';
import { CheckoutView } from './components/storefront/CheckoutView';
import { OrderTrackingView } from './components/storefront/OrderTrackingView';
import { AccountView } from './components/storefront/AccountView';
import { FarmerPortal } from './components/portals/FarmerPortal';
import { AdminPanel } from './components/portals/AdminPanel';
import { DeliveryPartnerView } from './components/portals/DeliveryPartnerView';
import { DesignSystemView } from './components/portals/DesignSystemView';
import { OfflineBanner } from './components/layout/StateViews';
import { Toast, type ToastState } from './components/layout/Toast';
import { AuthGate, MainLoginScreen, PanelSessionBar, type AuthSession } from './components/auth/AuthGate';
import { FarmMapsProvider } from './components/maps/FarmMap';
import { AiAssistantWidget } from './components/assistant/AiAssistantWidget';

function mergeLegacySeedCatalog(loaded: Product[]): Product[] {
  const isLegacyTwelveOnly =
    loaded.length <= 12 && loaded.every((p) => /^p([1-9]|1[0-2])$/.test(p.id));
  if (!isLegacyTwelveOnly) return loaded;
  const existingIds = new Set(loaded.map((p) => p.id));
  const additions = EXTENDED_CATALOG_PRODUCTS.filter((p) => !existingIds.has(p.id));
  return [...loaded, ...additions];
}

const STORAGE_KEY = 'fam2home_state_v1';

interface PersistedState {
  cart: CartItem[];
  savedForLater: CartItem[];
  wishlist: string[];
  recentlyViewed: string[];
  followedFarmers: string[];
  orders: Order[];
  products: Product[];
  farmers: Farmer[];
  reviews: Review[];
  addresses: SavedAddress[];
  coinsBalance: number;
  subscriptions: SubscriptionBox[];
  banners: HeroBanner[];
  tickets: SupportTicket[];
  notifications: NotificationItem[];
  deliveryTasks: DeliveryTask[];
  pinCode: string;
  locale: LocaleCode;
  region: RegionCode;
  darkMode: boolean;
}

function loadPersisted(): Partial<PersistedState> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const p = parsed as Partial<PersistedState>;
    return {
      cart: Array.isArray(p.cart) ? p.cart : undefined,
      savedForLater: Array.isArray(p.savedForLater) ? p.savedForLater : undefined,
      wishlist: Array.isArray(p.wishlist) ? p.wishlist : undefined,
      recentlyViewed: Array.isArray(p.recentlyViewed) ? p.recentlyViewed : undefined,
      followedFarmers: Array.isArray(p.followedFarmers) ? p.followedFarmers : undefined,
      orders: Array.isArray(p.orders) && p.orders.length > 0 ? p.orders : undefined,
      products:
        Array.isArray(p.products) && p.products.length > 0
          ? mergeLegacySeedCatalog(p.products)
          : undefined,
      farmers: Array.isArray(p.farmers) && p.farmers.length > 0 ? p.farmers : undefined,
      reviews: Array.isArray(p.reviews) ? p.reviews : undefined,
      addresses: Array.isArray(p.addresses) && p.addresses.length > 0 ? p.addresses : undefined,
      coinsBalance: typeof p.coinsBalance === 'number' && Number.isFinite(p.coinsBalance) ? p.coinsBalance : undefined,
      subscriptions: Array.isArray(p.subscriptions) ? p.subscriptions : undefined,
      banners: Array.isArray(p.banners) && p.banners.length > 0 ? p.banners : undefined,
      tickets: Array.isArray(p.tickets) ? p.tickets : undefined,
      notifications: Array.isArray(p.notifications) ? p.notifications : undefined,
      deliveryTasks: Array.isArray(p.deliveryTasks) ? p.deliveryTasks : undefined,
      pinCode: typeof p.pinCode === 'string' ? p.pinCode : undefined,
      locale: p.locale && p.locale in TRANSLATIONS ? p.locale : 'en',
      region: p.region && p.region in REGIONS ? p.region : 'IN',
      darkMode: typeof p.darkMode === 'boolean' ? p.darkMode : false,
    };
  } catch {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    return {};
  }
}

export default function App() {
  const initial = useMemo(() => loadPersisted(), []);
  const location = useLocation();
  const navigate = useNavigate();
  const navigationType = useNavigationType();

  // Derive current route, role, filters, selected entities, and sub-tabs from URL (single source of truth)
  const currentRoute = useMemo(
    () => parseAppRoute(location.pathname, location.search),
    [location.pathname, location.search],
  );
  const currentUrlPath = `${location.pathname}${location.search}`;

  const role: AppRole = currentRoute.role;
  const page: CustomerPage = currentRoute.page;
  const shopCategory: Category | 'All' = currentRoute.shopCategory;
  const shopQuery: string = currentRoute.shopQuery;
  const shopPage: number = currentRoute.shopPage;
  const accountTab: AccountTab = currentRoute.accountTab;
  const farmerTab: FarmerTab = currentRoute.farmerTab;
  const adminTab: AdminTab = currentRoute.adminTab;
  const designTab: DsTab = currentRoute.designTab;

  const [portalFarmerId, setPortalFarmerId] = useState(INITIAL_FARMERS[0].id);
  const [fallbackOrderId, setFallbackOrderId] = useState(
    initial.orders?.[0]?.id ?? INITIAL_ORDERS[0].id,
  );
  const selectedProductId = currentRoute.productId ?? INITIAL_PRODUCTS[0].id;
  const selectedFarmerId = currentRoute.farmerId ?? INITIAL_FARMERS[0].id;
  const selectedOrderId = currentRoute.orderId ?? fallbackOrderId;
  const [couponCode, setCouponCode] = useState('');

  const [cart, setCart] = useState<CartItem[]>(initial.cart ?? []);
  const [savedForLater, setSavedForLater] = useState<CartItem[]>(initial.savedForLater ?? []);
  const [wishlist, setWishlist] = useState<string[]>(initial.wishlist ?? ['p1', 'p3']);
  const [recentlyViewed, setRecentlyViewed] = useState<string[]>(initial.recentlyViewed ?? []);
  const [followedFarmers, setFollowedFarmers] = useState<string[]>(initial.followedFarmers ?? ['f1']);
  const [orders, setOrders] = useState<Order[]>(initial.orders ?? INITIAL_ORDERS);
  const [products, setProducts] = useState<Product[]>(initial.products ?? INITIAL_PRODUCTS);
  const [farmers, setFarmers] = useState<Farmer[]>(initial.farmers ?? INITIAL_FARMERS);
  const [reviews, setReviews] = useState<Review[]>(initial.reviews ?? INITIAL_REVIEWS);
  const [addresses, setAddresses] = useState<SavedAddress[]>(initial.addresses ?? INITIAL_ADDRESSES);
  const [coinsBalance, setCoinsBalance] = useState<number>(initial.coinsBalance ?? 185);
  const [subscriptions, setSubscriptions] = useState<SubscriptionBox[]>(
    initial.subscriptions ?? INITIAL_SUBSCRIPTIONS,
  );
  const [banners, setBanners] = useState<HeroBanner[]>(initial.banners ?? INITIAL_BANNERS);
  const [tickets, setTickets] = useState<SupportTicket[]>(initial.tickets ?? INITIAL_TICKETS);
  const [notifications, setNotifications] = useState<NotificationItem[]>(
    initial.notifications ?? INITIAL_NOTIFICATIONS,
  );
  const [deliveryTasks, setDeliveryTasks] = useState<DeliveryTask[]>(
    initial.deliveryTasks ?? INITIAL_DELIVERY_TASKS,
  );
  const [pinCode, setPinCode] = useState(initial.pinCode ?? '400001');
  const [locale, setLocale] = useState<LocaleCode>(initial.locale ?? 'en');
  const [regionCode, setRegionCode] = useState<RegionCode>(initial.region ?? 'IN');
  const [darkMode, setDarkMode] = useState(initial.darkMode ?? false);
  const [offline, setOffline] = useState(false);

  const [toast, setToast] = useState<ToastState | null>(null);
  const [cartBadgePop, setCartBadgePop] = useState(false);

  // Case A Google Maps Platform quota exhaustion state (persists across child unmounts)
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);

  // Persisted auth sessions per panel — restored synchronously on refresh so users stay signed in
  const [sessions, setSessions] = useState<Partial<Record<AuthRole, AuthSession>>>(() =>
    loadPersistedSessions(),
  );
  const [previewMode, setPreviewMode] = useState<boolean>(() => loadPersistedPreviewMode());
  const [showCustomerAuthModal, setShowCustomerAuthModal] = useState(false);
  const [loggingOutRole, setLoggingOutRole] = useState<AuthRole | null>(null);

  const region = REGIONS[regionCode];
  const strings = TRANSLATIONS[locale];
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const authenticatedRoles: Record<AuthRole, AuthUser | null> = {
    customer: sessions.customer?.user ?? null,
    farmer: sessions.farmer?.user ?? null,
    admin: sessions.admin?.user ?? null,
    delivery: sessions.delivery?.user ?? null,
  };

  const activeAuthRole: AuthRole = getAuthRoleForAppRole(role);
  const activeAuthUser = authenticatedRoles[activeAuthRole];
  const hasEnteredSite = Boolean(
    previewMode || sessions.customer || sessions.farmer || sessions.admin || sessions.delivery,
  );
  const currentSessionUser =
    activeAuthUser ??
    sessions.customer?.user ??
    sessions.farmer?.user ??
    sessions.admin?.user ??
    sessions.delivery?.user ??
    null;

  const activeToken =
    sessions[activeAuthRole]?.token ??
    sessions.customer?.token ??
    sessions.farmer?.token ??
    sessions.admin?.token ??
    sessions.delivery?.token ??
    null;

  // Keep persisted auth sessions & preview mode in sync with React state
  useEffect(() => {
    savePersistedSessions(sessions);
  }, [sessions]);

  useEffect(() => {
    savePersistedPreviewMode(previewMode);
  }, [previewMode]);

  // Scroll to top on forward/replace navigations; let browser preserve scroll position on POP (Back/Forward)
  useEffect(() => {
    if (navigationType === 'PUSH' || navigationType === 'REPLACE') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [currentUrlPath, navigationType]);

  // Centralized history-safe navigation helper (prevents duplicate stacked entries)
  const goToPath = (nextPath: string, options?: { replace?: boolean }) => {
    const normalized = nextPath || '/';
    if (normalized === currentUrlPath && !options?.replace) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    navigate(normalized, { replace: options?.replace ?? false });
  };

  const handleRoleChange = (nextRole: AppRole) => {
    goToPath(getRoleHomePath(nextRole));
  };

  const handleBackFromDetail = (fallbackPath: string) => {
    // Trust React Router's real window.history.state.idx (survives refreshes & Forward)
    if (canNavigateBackInApp(window.history.state)) {
      navigate(-1);
    } else {
      goToPath(fallbackPath, { replace: true });
    }
  };

  // Redirect already-authenticated users away from /login (prevents login redirect loops)
  useEffect(() => {
    if (hasEnteredSite && currentRoute.isLoginRoute) {
      const targetRole =
        sessions.customer?.user.role ??
        sessions.farmer?.user.role ??
        sessions.delivery?.user.role ??
        sessions.admin?.user.role ??
        'customer';
      goToPath(getRoleHomePath(targetRole), { replace: true });
    }
  }, [hasEnteredSite, currentRoute.isLoginRoute]);

  const dbHydratedRef = useRef(false);
  const skipNextDbSaveRef = useRef(false);

  // Hydrate marketplace state from PostgreSQL once user signs in
  useEffect(() => {
    if (!activeToken) {
      dbHydratedRef.current = false;
      return;
    }
    if (dbHydratedRef.current) return;
    let active = true;
    stateApi
      .load(activeToken)
      .then((res) => {
        if (!active || !res.ok || !res.data?.payload) {
          dbHydratedRef.current = true;
          return;
        }
        const p = res.data.payload as Partial<PersistedState>;
        skipNextDbSaveRef.current = true;
        if (Array.isArray(p.cart)) setCart(p.cart);
        if (Array.isArray(p.savedForLater)) setSavedForLater(p.savedForLater);
        if (Array.isArray(p.wishlist)) setWishlist(p.wishlist);
        if (Array.isArray(p.recentlyViewed)) setRecentlyViewed(p.recentlyViewed);
        if (Array.isArray(p.followedFarmers)) setFollowedFarmers(p.followedFarmers);
        if (Array.isArray(p.orders) && p.orders.length > 0) setOrders(p.orders);
        if (Array.isArray(p.products) && p.products.length > 0) setProducts(mergeLegacySeedCatalog(p.products));
        if (Array.isArray(p.farmers) && p.farmers.length > 0) setFarmers(p.farmers);
        if (Array.isArray(p.reviews)) setReviews(p.reviews);
        if (Array.isArray(p.addresses) && p.addresses.length > 0) setAddresses(p.addresses);
        if (typeof p.coinsBalance === 'number' && Number.isFinite(p.coinsBalance)) setCoinsBalance(p.coinsBalance);
        if (Array.isArray(p.subscriptions)) setSubscriptions(p.subscriptions);
        if (Array.isArray(p.banners) && p.banners.length > 0) setBanners(p.banners);
        if (Array.isArray(p.tickets)) setTickets(p.tickets);
        if (Array.isArray(p.notifications)) setNotifications(p.notifications);
        if (Array.isArray(p.deliveryTasks)) setDeliveryTasks(p.deliveryTasks);
        if (typeof p.pinCode === 'string') setPinCode(p.pinCode);
        if (p.locale && p.locale in TRANSLATIONS) setLocale(p.locale);
        if (p.region && p.region in REGIONS) setRegionCode(p.region);
        if (typeof p.darkMode === 'boolean') setDarkMode(p.darkMode);
        dbHydratedRef.current = true;
      })
      .catch(() => {
        dbHydratedRef.current = true;
      });
    return () => {
      active = false;
    };
  }, [activeToken]);

  // Persist changes to localStorage cache AND debounced PostgreSQL sync when signed in
  useEffect(() => {
    const payload: PersistedState = {
      cart,
      savedForLater,
      wishlist,
      recentlyViewed,
      followedFarmers,
      orders,
      products,
      farmers,
      reviews,
      addresses,
      coinsBalance,
      subscriptions,
      banners,
      tickets,
      notifications,
      deliveryTasks,
      pinCode,
      locale,
      region: regionCode,
      darkMode,
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore storage quota errors
    }

    if (!activeToken || !dbHydratedRef.current) return;
    if (skipNextDbSaveRef.current) {
      skipNextDbSaveRef.current = false;
      return;
    }

    const timer = window.setTimeout(() => {
      stateApi.save(activeToken, payload as unknown as Record<string, unknown>).catch(() => {
        // Silent background sync fallback; local cache retains edits until next sync
      });
    }, 800);
    return () => window.clearTimeout(timer);
  }, [
    activeToken,
    cart,
    savedForLater,
    wishlist,
    recentlyViewed,
    followedFarmers,
    orders,
    products,
    farmers,
    reviews,
    addresses,
    coinsBalance,
    subscriptions,
    banners,
    tickets,
    notifications,
    deliveryTasks,
    pinCode,
    locale,
    regionCode,
    darkMode,
  ]);

  // Apply dark mode & RTL direction cleanly on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  useEffect(() => {
    document.documentElement.dir = LOCALE_LABELS[locale].dir;
    document.documentElement.lang = locale;
  }, [locale]);

  // Listen for Case A global Google Maps quota / auth events
  useEffect(() => {
    const onQuotaExceeded = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
  }, []);

  // Re-verify persisted panel Bearer token with server; ONLY clear on genuine 401 expiry
  const verifiedTokensRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    const activeSession = sessions[activeAuthRole];
    if (!activeSession) return;
    if (verifiedTokensRef.current.has(activeSession.token)) return;
    let mounted = true;
    authApi
      .me(activeSession.token)
      .then((res) => {
        if (!mounted) return;
        if (res.ok) {
          verifiedTokensRef.current.add(activeSession.token);
          return;
        }
        if (shouldClearSessionOnVerifyFailure(res)) {
          verifiedTokensRef.current.delete(activeSession.token);
          setSessions((prev) => {
            if (prev[activeAuthRole]?.token !== activeSession.token) return prev;
            const next = { ...prev };
            delete next[activeAuthRole];
            return next;
          });
          showToast(`Your ${activeAuthRole} session expired. Please sign in again.`, 'info');
        }
      })
      .catch(() => {
        // Keep session intact on transient network errors or offline reloads
      });
    return () => {
      mounted = false;
    };
  }, [activeAuthRole, sessions]);

  const handleAuthSuccess = (session: AuthSession) => {
    const enteringFromGate = !hasEnteredSite;
    verifiedTokensRef.current.add(session.token);
    setSessions((prev) => ({ ...prev, [session.user.role]: session }));
    if (session.user.role === 'customer') {
      setShowCustomerAuthModal(false);
    }
    if (enteringFromGate || currentRoute.isLoginRoute) {
      // Preserve intended protected destination if user refreshed /farmer/products, /admin/users, etc.
      const keepCurrentPortal = role === session.user.role && !currentRoute.isLoginRoute;
      if (!keepCurrentPortal) {
        goToPath(getRoleHomePath(session.user.role), { replace: true });
      }
    }
    showToast(`Signed in as ${session.user.name} (${session.user.role})`, 'success');
  };

  const handleLogoutRole = async (targetRole: AuthRole) => {
    const session = sessions[targetRole];
    setLoggingOutRole(targetRole);
    try {
      if (session) {
        verifiedTokensRef.current.delete(session.token);
        await authApi.logout(session.token);
      }
    } catch {
      // Clear client session even if network drops
    } finally {
      setSessions((prev) => {
        const next = { ...prev };
        delete next[targetRole];
        return next;
      });
      setLoggingOutRole(null);
      showToast(`Signed out from ${targetRole} panel`, 'info');
    }
  };

  const showToast = (
    message: string,
    tone: 'success' | 'info' | 'error' = 'success',
    undo?: { label?: string; onUndo: () => void },
  ) => {
    const id = Date.now();
    setToast({ id, message, tone, undoLabel: undo?.label, onUndo: undo?.onUndo });
    setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 3600);
  };

  const triggerBadgePop = () => {
    setCartBadgePop(false);
    requestAnimationFrame(() => setCartBadgePop(true));
    setTimeout(() => setCartBadgePop(false), 320);
  };

  const handleAddToCart = (product: Product, unit: UnitType, qty: number) => {
    if (product.stock <= 0) return;
    const prevCart = cart;
    setCart((current) => {
      const idx = current.findIndex((i) => i.productId === product.id && i.unit === unit);
      if (idx >= 0) {
        return current.map((item, i) =>
          i === idx ? { ...item, quantity: item.quantity + qty } : item,
        );
      }
      return [...current, { productId: product.id, unit, quantity: qty }];
    });
    triggerBadgePop();
    showToast(`Added ${product.name} to basket`, 'success', {
      label: 'Undo',
      onUndo: () => {
        setCart(prevCart);
        setToast(null);
      },
    });
  };

  const handleUpdateQty = (productId: string, unit: UnitType, delta: number) => {
    setCart((current) =>
      current
        .map((item) =>
          item.productId === productId && item.unit === unit
            ? { ...item, quantity: item.quantity + delta }
            : item,
        )
        .filter((item) => item.quantity > 0),
    );
  };

  const handleUpdateProductCartQty = (product: Product, unit: UnitType, delta: number) => {
    setCart((current) => {
      const existing = current.find((i) => i.productId === product.id && i.unit === unit);
      if (!existing && delta > 0) {
        return [...current, { productId: product.id, unit, quantity: delta }];
      }
      return current
        .map((item) =>
          item.productId === product.id && item.unit === unit
            ? { ...item, quantity: Math.min(product.stock, item.quantity + delta) }
            : item,
        )
        .filter((item) => item.quantity > 0);
    });
    if (delta > 0) triggerBadgePop();
  };

  const openProductDetail = (id: string) => {
    setRecentlyViewed((prev) => [id, ...prev.filter((item) => item !== id)].slice(0, 6));
    goToPath(buildAppRoutePath({ role: 'customer', page: 'product', productId: id }));
  };

  const handleRemoveCartItem = (productId: string, unit: UnitType) => {
    const prev = cart;
    setCart((c) => c.filter((i) => !(i.productId === productId && i.unit === unit)));
    showToast('Item removed from basket', 'info', {
      label: 'Undo',
      onUndo: () => {
        setCart(prev);
        setToast(null);
      },
    });
  };

  const handleSaveForLater = (item: CartItem) => {
    setCart((c) => c.filter((i) => !(i.productId === item.productId && i.unit === item.unit)));
    setSavedForLater((s) =>
      s.some((i) => i.productId === item.productId && i.unit === item.unit) ? s : [...s, item],
    );
    showToast('Saved for later', 'info');
  };

  const handleMoveToCart = (item: CartItem) => {
    setSavedForLater((s) => s.filter((i) => !(i.productId === item.productId && i.unit === item.unit)));
    setCart((c) => [...c, item]);
    triggerBadgePop();
    showToast('Moved to basket', 'success');
  };

  const handleToggleWishlist = (productId: string) => {
    setWishlist((w) =>
      w.includes(productId) ? w.filter((id) => id !== productId) : [...w, productId],
    );
  };

  const handlePlaceOrder = (payload: {
    address: SavedAddress;
    slot: string;
    paymentMethod: PaymentMethod;
    transactionRef?: string;
    coinsUsed: number;
  }) => {
    const summary = calculateCartSummary(cart, products, region, couponCode, payload.coinsUsed);
    const productMap = new Map(products.map((p) => [p.id, p]));
    const newOrderId = `F2H-${Math.floor(1000 + Math.random() * 8999)}`;
    const otp = String(Math.floor(1000 + Math.random() * 8999));

    const newOrder: Order = {
      id: newOrderId,
      createdAt: new Date().toISOString(),
      items: cart.map((i) => {
        const p = productMap.get(i.productId)!;
        return {
          productId: p.id,
          name: p.name,
          unit: i.unit,
          quantity: i.quantity,
          unitPriceInr: getUnitPriceInr(p, i.unit),
          farmerId: p.farmerId,
        };
      }),
      address: payload.address,
      slot: payload.slot,
      paymentMethod: payload.paymentMethod,
      transactionRef: payload.transactionRef,
      couponCode: summary.couponValid ? couponCode.trim().toUpperCase() : undefined,
      coinsUsed: summary.coinsDiscountInr,
      subtotalInr: summary.subtotalInr,
      discountInr: summary.discountInr,
      deliveryFeeInr: summary.deliveryFeeInr,
      taxInr: summary.taxInr,
      totalInr: summary.totalInr,
      status: 'placed',
      refundStatus: 'none',
      deliveryPartnerName: 'Rohan Shinde',
      deliveryPartnerPhone: '+91 98671 22014',
      otp,
      packingChecklist: Object.fromEntries(cart.map((i) => [i.productId, false])),
      farmerAccepted: false,
    };

    const earnedCoins = Math.round(summary.subtotalInr * 0.05);
    setOrders((prev) => [newOrder, ...prev]);
    setDeliveryTasks((prev) => [
      {
        orderId: newOrderId,
        pickupFarm: 'Fam2Home Morning Hub',
        dropAddress: `${payload.address.line1}, ${payload.address.city}`,
        distanceKm: 3.2,
        payoutInr: 72,
        etaMinutes: 14,
        stage: 'assigned',
        otp,
      },
      ...prev,
    ]);
    setCart([]);
    setCouponCode('');
    setCoinsBalance((c) => Math.max(0, c - summary.coinsDiscountInr + earnedCoins));
    setFallbackOrderId(newOrderId);
    goToPath(buildAppRoutePath({ role: 'customer', page: 'tracking', orderId: newOrderId }));
    showToast(`Order ${newOrderId} placed! Earned ${earnedCoins} Farm Coins.`, 'success');
  };

  const handleReorder = (order: Order) => {
    const newItems: CartItem[] = order.items.map((it) => ({
      productId: it.productId,
      unit: it.unit,
      quantity: it.quantity,
    }));
    setCart(newItems);
    triggerBadgePop();
    goToPath(buildAppRoutePath({ role: 'customer', page: 'cart' }));
    showToast(`Items from ${order.id} added to your basket`, 'success');
  };

  const navigateCustomer = (next: CustomerPage) => {
    if (next === 'support') {
      goToPath(buildAppRoutePath({ role: 'customer', page: 'support' }));
      return;
    }
    if (next === 'account') {
      goToPath(buildAppRoutePath({ role: 'customer', page: 'account', accountTab: 'profile' }));
      return;
    }
    if (next === 'product') {
      goToPath(buildAppRoutePath({ role: 'customer', page: 'product', productId: selectedProductId }));
      return;
    }
    if (next === 'farmer') {
      goToPath(buildAppRoutePath({ role: 'customer', page: 'farmer', farmerId: selectedFarmerId }));
      return;
    }
    if (next === 'tracking') {
      goToPath(buildAppRoutePath({ role: 'customer', page: 'tracking', orderId: selectedOrderId }));
      return;
    }
    goToPath(buildAppRoutePath({ role: 'customer', page: next }));
  };

  const openWishlistTab = () => {
    goToPath(buildAppRoutePath({ role: 'customer', page: 'account', accountTab: 'wishlist' }));
  };

  const selectedProduct = products.find((p) => p.id === selectedProductId) ?? products[0];
  const selectedFarmer = farmers.find((f) => f.id === selectedFarmerId) ?? farmers[0];

  if (!hasEnteredSite || currentRoute.isLoginRoute) {
    return (
      <div className="min-h-screen bg-[var(--f2h-bg)] text-[var(--f2h-ink)] transition-colors duration-200">
        <MainLoginScreen
          darkMode={darkMode}
          onToggleDark={() => setDarkMode((d) => !d)}
          onSuccess={handleAuthSuccess}
          onEnterPreview={() => {
            setPreviewMode(true);
            goToPath('/', { replace: true });
            showToast('Viewing storefront in static preview mode (local data)', 'info');
          }}
        />
        <Toast toast={toast} onDismiss={() => setToast(null)} />
      </div>
    );
  }

  return (
    <FarmMapsProvider regionCode={regionCode}>
      <div className={`min-h-screen flex flex-col bg-[var(--f2h-bg)] text-[var(--f2h-ink)] transition-colors duration-200 ${role === 'customer' ? 'pb-[68px] md:pb-0' : ''}`}>
      {mapsQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      <Header
        role={role}
        onRoleChange={handleRoleChange}
        page={page}
        onNavigate={navigateCustomer}
        cartCount={cartCount}
        wishlistCount={wishlist.length}
        cartBadgePop={cartBadgePop}
        strings={strings}
        pinCode={pinCode}
        onPinChange={(pin) => {
          setPinCode(pin);
          showToast(`Delivery hub updated to PIN ${pin}`, 'info');
        }}
        locale={locale}
        onLocaleChange={setLocale}
        region={regionCode}
        onRegionChange={setRegionCode}
        darkMode={darkMode}
        onToggleDark={() => setDarkMode((d) => !d)}
        offline={offline}
        onToggleOffline={() => setOffline((o) => !o)}
        authenticatedRoles={authenticatedRoles}
        activeAuthUser={currentSessionUser}
        onOpenCustomerLogin={() => setShowCustomerAuthModal(true)}
        onOpenWishlist={openWishlistTab}
        onLogoutRole={handleLogoutRole}
      />

      {offline && (
        <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 pt-4">
          <OfflineBanner onRetry={() => setOffline(false)} />
        </div>
      )}

      <main className="flex-1">
        {role === 'customer' && page === 'home' && (
          <StorefrontHome
            products={products}
            farmers={farmers}
            banners={banners}
            region={region}
            strings={strings}
            wishlist={wishlist}
            cart={cart}
            recentlyViewedIds={recentlyViewed}
            onToggleWishlist={handleToggleWishlist}
            onAddToCart={handleAddToCart}
            onUpdateCartQty={handleUpdateProductCartQty}
            onOpenProduct={openProductDetail}
            onOpenFarmer={(id) => {
              goToPath(buildAppRoutePath({ role: 'customer', page: 'farmer', farmerId: id }));
            }}
            onBrowseCategory={(cat, query = '') => {
              goToPath(
                buildAppRoutePath({
                  role: 'customer',
                  page: 'shop',
                  shopCategory: cat,
                  shopQuery: query,
                }),
              );
            }}
            onShowToast={(msg, tone) => showToast(msg, tone)}
          />
        )}

        {role === 'customer' && page === 'shop' && (
          <ShopView
            products={products}
            farmers={farmers}
            region={region}
            strings={strings}
            wishlist={wishlist}
            cart={cart}
            initialCategory={shopCategory}
            initialQuery={shopQuery}
            initialPage={shopPage}
            onCategoryChange={(nextCat) => {
              goToPath(
                buildAppRoutePath({
                  role: 'customer',
                  page: 'shop',
                  shopCategory: nextCat,
                  shopQuery,
                  shopPage: 1,
                }),
              );
            }}
            onQueryChange={(nextQuery) => {
              goToPath(
                buildAppRoutePath({
                  role: 'customer',
                  page: 'shop',
                  shopCategory,
                  shopQuery: nextQuery,
                  shopPage: 1,
                }),
              );
            }}
            onPageChange={(nextPage) => {
              goToPath(
                buildAppRoutePath({
                  role: 'customer',
                  page: 'shop',
                  shopCategory,
                  shopQuery,
                  shopPage: nextPage,
                }),
              );
            }}
            onClearFilters={() => {
              goToPath(buildAppRoutePath({ role: 'customer', page: 'shop' }));
            }}
            onSelectSuggestion={(term) => {
              goToPath(
                buildAppRoutePath({
                  role: 'customer',
                  page: 'shop',
                  shopCategory: 'All',
                  shopQuery: term,
                  shopPage: 1,
                }),
              );
            }}
            onToggleWishlist={handleToggleWishlist}
            onAddToCart={handleAddToCart}
            onUpdateCartQty={handleUpdateProductCartQty}
            onOpenProduct={openProductDetail}
            onOpenFarmer={(id) => {
              goToPath(buildAppRoutePath({ role: 'customer', page: 'farmer', farmerId: id }));
            }}
          />
        )}

        {role === 'customer' && page === 'product' && (
          <ProductDetailView
            product={selectedProduct}
            farmer={farmers.find((f) => f.id === selectedProduct.farmerId)}
            relatedProducts={products
              .filter(
                (p) =>
                  p.id !== selectedProduct.id &&
                  p.active &&
                  p.moderationStatus === 'approved',
              )
              .slice(0, 4)}
            recentlyViewedProducts={recentlyViewed
              .filter((id) => id !== selectedProduct.id)
              .map((id) => products.find((p) => p.id === id))
              .filter((p): p is Product => Boolean(p && p.active && p.moderationStatus === 'approved'))
              .slice(0, 4)}
            farmers={farmers}
            reviews={reviews}
            region={region}
            wishlisted={wishlist.includes(selectedProduct.id)}
            wishlist={wishlist}
            cart={cart}
            onToggleWishlist={handleToggleWishlist}
            onAddToCart={handleAddToCart}
            onUpdateCartQty={handleUpdateProductCartQty}
            onBuyNow={(p, unit, qty) => {
              handleAddToCart(p, unit, qty);
              navigateCustomer('checkout');
            }}
            onAddReview={(productId, rating, comment) => {
              setReviews((prev) => [
                {
                  id: `r-${Date.now()}`,
                  productId,
                  author: currentSessionUser?.name ?? 'Fam2Home Customer',
                  rating,
                  comment,
                  date: new Date().toISOString().slice(0, 10),
                  verifiedPurchase: true,
                },
                ...prev,
              ]);
              setCoinsBalance((c) => c + 15);
              showToast('Review posted! Earned 15 Farm Coins.', 'success');
            }}
            onOpenProduct={(id) => {
              openProductDetail(id);
            }}
            onOpenFarmer={(id) => {
              goToPath(buildAppRoutePath({ role: 'customer', page: 'farmer', farmerId: id }));
            }}
            onBack={() => handleBackFromDetail('/shop')}
          />
        )}

        {role === 'customer' && page === 'farmer' && (
          <FarmerProfileView
            farmer={selectedFarmer}
            products={products}
            region={region}
            followed={followedFarmers.includes(selectedFarmer.id)}
            wishlist={wishlist}
            onToggleFollow={(fid) =>
              setFollowedFarmers((prev) =>
                prev.includes(fid) ? prev.filter((id) => id !== fid) : [...prev, fid],
              )
            }
            onToggleWishlist={handleToggleWishlist}
            onAddToCart={handleAddToCart}
            onOpenProduct={(id) => {
              openProductDetail(id);
            }}
            onBack={() => handleBackFromDetail('/')}
          />
        )}

        {role === 'customer' && page === 'cart' && (
          <CartView
            cart={cart}
            savedForLater={savedForLater}
            products={products}
            region={region}
            couponCode={couponCode}
            onCouponChange={setCouponCode}
            onUpdateQty={handleUpdateQty}
            onRemoveItem={handleRemoveCartItem}
            onSaveForLater={handleSaveForLater}
            onMoveToCart={handleMoveToCart}
            onProceedCheckout={() => navigateCustomer('checkout')}
            onBrowse={() => navigateCustomer('shop')}
            emptyCartLabel={strings.emptyCart}
            proceedLabel={strings.proceedCheckout}
          />
        )}

        {role === 'customer' && page === 'checkout' && (
          <CheckoutView
            cart={cart}
            products={products}
            addresses={addresses}
            region={region}
            couponCode={couponCode}
            coinsBalance={coinsBalance}
            onAddAddress={(addr) => {
              const newAddr: SavedAddress = { ...addr, id: `addr-${Date.now()}` };
              setAddresses((prev) => [...prev, newAddr]);
              showToast('Address saved', 'success');
            }}
            onPlaceOrder={handlePlaceOrder}
            onBackToCart={() => navigateCustomer('cart')}
          />
        )}

        {role === 'customer' && page === 'tracking' && (
          <OrderTrackingView
            orders={orders}
            selectedOrderId={selectedOrderId}
            region={region}
            onSelectOrder={(oid) => {
              setFallbackOrderId(oid);
              goToPath(buildAppRoutePath({ role: 'customer', page: 'tracking', orderId: oid }));
            }}
            onCancelOrder={(id) => {
              setOrders((prev) =>
                prev.map((o) =>
                  o.id === id ? { ...o, status: 'cancelled', refundStatus: 'initiated' } : o,
                ),
              );
              showToast(`Order ${id} cancelled. Refund initiated.`, 'info');
            }}
            onReorder={handleReorder}
            onAdvanceStatus={(id) => {
              setOrders((prev) =>
                prev.map((o) => (o.id === id ? { ...o, status: getNextOrderStatus(o.status) } : o)),
              );
            }}
          />
        )}

        {role === 'customer' && (page === 'account' || page === 'support') && (
          <AccountView
            activeTab={page === 'support' ? 'support' : accountTab}
            onTabChange={(nextTab) => {
              if (nextTab === 'support') {
                goToPath(buildAppRoutePath({ role: 'customer', page: 'support' }));
              } else {
                goToPath(buildAppRoutePath({ role: 'customer', page: 'account', accountTab: nextTab }));
              }
            }}
            addresses={addresses}
            orders={orders}
            products={products}
            farmers={farmers}
            wishlist={wishlist}
            subscriptions={subscriptions}
            coinsBalance={coinsBalance}
            notifications={notifications}
            region={region}
            onToggleWishlist={handleToggleWishlist}
            onAddToCart={handleAddToCart}
            onOpenProduct={(id) => {
              openProductDetail(id);
            }}
            onOpenFarmer={(id) => {
              goToPath(buildAppRoutePath({ role: 'customer', page: 'farmer', farmerId: id }));
            }}
            onTrackOrder={(orderId) => {
              setFallbackOrderId(orderId);
              goToPath(buildAppRoutePath({ role: 'customer', page: 'tracking', orderId }));
            }}
            onToggleSubscription={(id) => {
              setSubscriptions((prev) =>
                prev.map((s) => (s.id === id ? { ...s, active: !s.active } : s)),
              );
              showToast('Subscription updated', 'success');
            }}
            onMarkNotificationsRead={() =>
              setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
            }
            onSubmitTicket={(subject, category, message) => {
              const id = `TKT-${Math.floor(300 + Math.random() * 699)}`;
              setTickets((prev) => [
                { id, user: currentSessionUser?.name ?? 'Fam2Home Customer', subject, category, status: 'open', createdAt: new Date().toISOString().slice(0, 10), message },
                ...prev,
              ]);
              showToast(`Support ticket ${id} submitted`, 'success');
            }}
            authUser={sessions.customer?.user ?? null}
            onOpenLogin={() => setShowCustomerAuthModal(true)}
            onLogout={() => handleLogoutRole('customer')}
          />
        )}

        {role === 'farmer' && !sessions.farmer && (
          <AuthGate role="farmer" onSuccess={handleAuthSuccess} />
        )}

        {role === 'farmer' && sessions.farmer && (
          <>
            <PanelSessionBar
              user={sessions.farmer.user}
              onLogout={() => handleLogoutRole('farmer')}
              loggingOut={loggingOutRole === 'farmer'}
            />
            <FarmerPortal
            activeTab={farmerTab}
            onTabChange={(nextTab) =>
              goToPath(buildAppRoutePath({ role: 'farmer', farmerTab: nextTab }))
            }
            farmers={farmers}
            activeFarmerId={portalFarmerId}
            products={products}
            orders={orders}
            payouts={INITIAL_PAYOUTS}
            reviews={reviews}
            region={region}
            onSelectFarmer={setPortalFarmerId}
            onAddProduct={(p) => {
              const newProd: Product = {
                ...p,
                id: `p-${Date.now()}`,
                rating: 5.0,
                reviewCount: 0,
                moderationStatus: 'approved',
                popular: true,
              };
              setProducts((prev) => [newProd, ...prev]);
              showToast(`${newProd.name} published live!`, 'success');
            }}
            onToggleProductActive={(id) => {
              setProducts((prev) =>
                prev.map((p) => (p.id === id ? { ...p, active: !p.active } : p)),
              );
            }}
            onUpdateProductImage={(pid, imageUrl) => {
              setProducts((prev) =>
                prev.map((p) => (p.id === pid ? { ...p, imageUrl } : p)),
              );
              showToast(imageUrl ? 'Product photo updated and saved!' : 'Product photo reset to default.', 'success');
            }}
            onDeleteProduct={(pid) => {
              setProducts((prev) => prev.filter((p) => p.id !== pid));
              setCart((prev) => prev.filter((c) => c.productId !== pid));
              setSavedForLater((prev) => prev.filter((c) => c.productId !== pid));
              setWishlist((prev) => prev.filter((id) => id !== pid));
              showToast('Product removed from catalog.', 'info');
            }}
            onBulkAddProducts={(rows) => {
              const added: Product[] = rows.map((r, idx) => ({
                id: `p-csv-${Date.now()}-${idx}`,
                name: r.name,
                category: r.category,
                farmerId: portalFarmerId,
                description: r.description,
                priceInr: r.priceInr,
                mrpInr: Math.round(r.priceInr * 1.15),
                baseUnit: r.baseUnit,
                unitLabel: r.baseUnit === 'g' ? '500 g' : `1 ${r.baseUnit}`,
                pricePerKgInr: r.baseUnit === 'kg' ? r.priceInr : undefined,
                availableUnits: r.baseUnit === 'kg' ? ['kg', 'g'] : [r.baseUnit],
                stock: r.stock,
                harvestDate: new Date().toISOString().slice(0, 10),
                shelfLifeDays: 5,
                organic: r.organic,
                pesticideFree: true,
                deliveryMinutes: 20,
                rating: 4.8,
                reviewCount: 0,
                active: true,
                moderationStatus: 'approved',
                visualKey: r.category === 'Fruits' ? 'apples' : 'carrots',
                bgTone: '#F2F9F2',
                nutrition: {
                  calories: '35 kcal / 100g',
                  protein: '1.5 g',
                  carbs: '7.0 g',
                  fiber: '2.4 g',
                  vitaminHighlight: 'Natural farm nutrients',
                },
              }));
              setProducts((prev) => [...added, ...prev]);
              showToast(`Imported ${added.length} products from CSV`, 'success');
            }}
            onUpdateOrderAccept={(orderId, accepted) => {
              setOrders((prev) =>
                prev.map((o) =>
                  o.id === orderId
                    ? {
                        ...o,
                        farmerAccepted: accepted,
                        status: accepted ? 'packed' : 'cancelled',
                        refundStatus: accepted ? 'none' : 'initiated',
                      }
                    : o,
                ),
              );
              showToast(accepted ? `Order ${orderId} accepted` : `Order ${orderId} rejected`, accepted ? 'success' : 'info');
            }}
            onTogglePackingItem={(orderId, productId) => {
              setOrders((prev) =>
                prev.map((o) =>
                  o.id === orderId
                    ? {
                        ...o,
                        packingChecklist: {
                          ...o.packingChecklist,
                          [productId]: !o.packingChecklist[productId],
                        },
                      }
                    : o,
                ),
              );
            }}
            onDispatchOrder={(orderId) => {
              setOrders((prev) =>
                prev.map((o) => (o.id === orderId ? { ...o, status: 'out_for_delivery' } : o)),
              );
              showToast(`Order ${orderId} handed over for delivery`, 'success');
            }}
            onSubmitOnboarding={(ob) => {
              const newFarmer: Farmer = {
                id: `f-${Date.now()}`,
                name: ob.name,
                ownerName: ob.ownerName,
                location: ob.location,
                pinCode: ob.pinCode,
                distanceKm: 24,
                rating: 4.7,
                reviewCount: 0,
                verified: false,
                verificationStatus: 'pending',
                story: `Newly registered family farm cultivating fresh seasonal harvests in ${ob.location}.`,
                sinceYear: 2026,
                certifications: [ob.cert],
                followers: 1,
                avatarVariant: 'farmer-e',
                acres: ob.acres,
                totalSalesInr: 0,
                bankLast4: ob.bankLast4,
                nextPayoutDate: 'Pending KYC',
              };
              setFarmers((prev) => [newFarmer, ...prev]);
              setPortalFarmerId(newFarmer.id);
              showToast(`${newFarmer.name} submitted for admin verification`, 'success');
            }}
            onGoAdmin={() => handleRoleChange('admin')}
            onShowToast={(m, t) => showToast(m, t)}
          />
          </>
        )}

        {role === 'admin' && !sessions.admin && (
          <AuthGate role="admin" onSuccess={handleAuthSuccess} />
        )}

        {role === 'admin' && sessions.admin && (
          <>
            <PanelSessionBar
              user={sessions.admin.user}
              onLogout={() => handleLogoutRole('admin')}
              loggingOut={loggingOutRole === 'admin'}
            />
            <AdminPanel
            activeTab={adminTab}
            onTabChange={(nextTab) =>
              goToPath(buildAppRoutePath({ role: 'admin', adminTab: nextTab }))
            }
            farmers={farmers}
            products={products}
            orders={orders}
            banners={banners}
            tickets={tickets}
            region={region}
            adminToken={sessions.admin.token}
            onApproveFarmer={(fid, approve) => {
              const payoutDate = new Date(Date.now() + 6 * 86400000).toISOString().slice(0, 10);
              setFarmers((prev) =>
                prev.map((f) =>
                  f.id === fid
                    ? {
                        ...f,
                        verified: approve,
                        verificationStatus: approve ? 'verified' : 'rejected',
                        nextPayoutDate: approve ? payoutDate : 'Rejected',
                      }
                    : f,
                ),
              );
              showToast(approve ? 'Farm verified and live!' : 'Farm verification rejected', approve ? 'success' : 'info');
            }}
            onModerateProduct={(pid, status) => {
              setProducts((prev) =>
                prev.map((p) => (p.id === pid ? { ...p, moderationStatus: status } : p)),
              );
              showToast(`Listing marked as ${status}`, 'info');
            }}
            onUpdateProductImage={(pid, imageUrl) => {
              setProducts((prev) =>
                prev.map((p) => (p.id === pid ? { ...p, imageUrl } : p)),
              );
              showToast(imageUrl ? 'Product photo updated and saved!' : 'Product photo reset to default.', 'success');
            }}
            onUpdateProductDetails={(pid, updates) => {
              setProducts((prev) =>
                prev.map((p) => (p.id === pid ? { ...p, priceInr: updates.priceInr, stock: updates.stock } : p)),
              );
            }}
            onDeleteProduct={(pid) => {
              setProducts((prev) => prev.filter((p) => p.id !== pid));
              setCart((prev) => prev.filter((c) => c.productId !== pid));
              setSavedForLater((prev) => prev.filter((c) => c.productId !== pid));
              setWishlist((prev) => prev.filter((id) => id !== pid));
              showToast('Product removed from catalog.', 'info');
            }}
            onProcessRefund={(oid) => {
              setOrders((prev) =>
                prev.map((o) =>
                  o.id === oid ? { ...o, status: 'cancelled', refundStatus: 'refunded' } : o,
                ),
              );
              showToast(`Refund processed for ${oid}`, 'success');
            }}
            onToggleBanner={(bid) => {
              setBanners((prev) =>
                prev.map((b) => (b.id === bid ? { ...b, active: !b.active } : b)),
              );
            }}
            onResolveTicket={(tid) => {
              setTickets((prev) =>
                prev.map((t) => (t.id === tid ? { ...t, status: 'resolved' } : t)),
              );
              showToast(`Ticket ${tid} resolved`, 'success');
            }}
          />
          </>
        )}

        {role === 'delivery' && !sessions.delivery && (
          <AuthGate role="delivery" onSuccess={handleAuthSuccess} />
        )}

        {role === 'delivery' && sessions.delivery && (
          <>
            <PanelSessionBar
              user={sessions.delivery.user}
              onLogout={() => handleLogoutRole('delivery')}
              loggingOut={loggingOutRole === 'delivery'}
            />
            <DeliveryPartnerView
            tasks={deliveryTasks}
            orders={orders}
            region={region}
            onConfirmPickup={(oid) => {
              setDeliveryTasks((prev) =>
                prev.map((t) => (t.orderId === oid ? { ...t, stage: 'picked_up' } : t)),
              );
              setOrders((prev) =>
                prev.map((o) => (o.id === oid ? { ...o, status: 'out_for_delivery' } : o)),
              );
              showToast(`Pickup confirmed for ${oid}`, 'success');
            }}
            onConfirmDrop={(oid) => {
              setDeliveryTasks((prev) =>
                prev.map((t) => (t.orderId === oid ? { ...t, stage: 'delivered' } : t)),
              );
              setOrders((prev) =>
                prev.map((o) => (o.id === oid ? { ...o, status: 'delivered' } : o)),
              );
              showToast(`Delivery ${oid} verified & completed!`, 'success');
            }}
            onShowToast={(m, t) => showToast(m, t)}
          />
          </>
        )}

        {role === 'design' && (
          <DesignSystemView
            activeTab={designTab}
            onTabChange={(nextTab) =>
              goToPath(buildAppRoutePath({ role: 'design', designTab: nextTab }))
            }
          />
        )}
      </main>

      <Footer onRoleChange={handleRoleChange} onNavigate={navigateCustomer} />

      {showCustomerAuthModal && (
        <AuthGate
          role="customer"
          mode="modal"
          onSuccess={handleAuthSuccess}
          onClose={() => setShowCustomerAuthModal(false)}
        />
      )}

      <AiAssistantWidget
        products={products}
        orders={orders}
        farmers={farmers}
        region={region}
        pinCode={pinCode}
        onNavigate={(nextPage) => {
          navigateCustomer(nextPage);
        }}
      />

      {role === 'customer' && (
        <MobileBottomNav
          page={page}
          activeTab={
            page === 'home'
              ? 'home'
              : page === 'shop' || page === 'product' || page === 'farmer'
                ? 'shop'
                : page === 'cart' || page === 'checkout'
                  ? 'cart'
                  : page === 'account' && accountTab === 'wishlist'
                    ? 'wishlist'
                    : 'account'
          }
          cartCount={cartCount}
          wishlistCount={wishlist.length}
          onSelectHome={() => navigateCustomer('home')}
          onSelectShop={() => navigateCustomer('shop')}
          onSelectWishlist={openWishlistTab}
          onSelectCart={() => navigateCustomer('cart')}
          onSelectAccount={() => navigateCustomer('account')}
        />
      )}

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
    </FarmMapsProvider>
  );
}
