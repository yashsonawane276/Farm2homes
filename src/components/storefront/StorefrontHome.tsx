/**
 * ============================================================================
 * SECTION: CUSTOMER HOME STOREFRONT
 * FILE:    src/components/storefront/StorefrontHome.tsx
 * PURPOSE: Premium organic grocery homepage inspired by Country Delight — smart search with live autocomplete & AI suggestions, full-width hero, 12-category visual collection, bestsellers, fresh arrivals, special offers & daily essentials, curated collections, recommended picks, customer testimonials, farmer stories, and partner farms map.
 * IMAGES:  Uses HERO_FARM_IMAGE, FARM_STORY_IMAGE, ProduceIllustration & FarmerAvatar from ProduceVisual.tsx + FarmLocationsMap
 * API/ENV: suggestionsApi (POST /api/suggestions via Gemini) | Web Speech API (voice search)
 * EDIT:    Reorder homepage sections or tune hero/search/category layout here.
 * ============================================================================
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BadgeCheck,
  ChevronLeft,
  ChevronRight,
  Clock,
  Leaf,
  Loader2,
  Mic,
  Quote,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Truck,
  X,
} from 'lucide-react';
import type {
  CartItem,
  Category,
  Farmer,
  HeroBanner,
  Product,
  RegionConfig,
  UnitType,
} from '../../types';
import type { UiStrings } from '../../data/seed';
import { CATEGORY_TILES, FARM_COLLECTIONS, INITIAL_TESTIMONIALS } from '../../data/catalog';
import { getCategoryImage, getCollectionImage, PROMO_IMAGE_MAP } from '../../data/imageCatalog';
import { formatMoney, getDiscountPercent, matchesCategory } from '../../utils/commerce';
import {
  FARM_STORY_IMAGE,
  HERO_FARM_IMAGE,
  FarmerAvatar,
  ProduceIllustration,
} from './ProduceVisual';
import { ProductCard } from './ProductCard';
import { FarmLocationsMap } from '../maps/FarmMap';
import { suggestionsApi } from '../../services/api';

interface StorefrontHomeProps {
  products: Product[];
  farmers: Farmer[];
  banners: HeroBanner[];
  region: RegionConfig;
  strings: UiStrings;
  wishlist: string[];
  cart: CartItem[];
  recentlyViewedIds: string[];
  onToggleWishlist: (id: string) => void;
  onAddToCart: (product: Product, unit: UnitType, qty: number) => void;
  onUpdateCartQty: (product: Product, unit: UnitType, delta: number) => void;
  onOpenProduct: (id: string) => void;
  onOpenFarmer: (id: string) => void;
  onBrowseCategory: (category: Category | 'All', query?: string) => void;
  onShowToast: (msg: string, tone?: 'success' | 'info' | 'error') => void;
}

/** Pick up to `count` distinct products (each has its own unique photograph). */
function pickUniqueVisuals(source: Product[], count: number, excludeIds?: Set<string>): Product[] {
  const seenIds = new Set<string>();
  const result: Product[] = [];
  for (const item of source) {
    if (excludeIds?.has(item.id) || seenIds.has(item.id)) continue;
    seenIds.add(item.id);
    result.push(item);
    if (result.length >= count) break;
  }
  return result;
}

export function StorefrontHome({
  products,
  farmers,
  banners,
  region,
  strings,
  wishlist,
  cart,
  recentlyViewedIds,
  onToggleWishlist,
  onAddToCart,
  onUpdateCartQty,
  onOpenProduct,
  onOpenFarmer,
  onBrowseCategory,
  onShowToast,
}: StorefrontHomeProps) {
  const activeBanners = banners.filter((b) => b.active);
  const [bannerIndex, setBannerIndex] = useState(0);
  const [searchInput, setSearchInput] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [listening, setListening] = useState(false);
  const searchBoxRef = useRef<HTMLDivElement | null>(null);

  // Flash deal live countdown (starts at 02:44:18)
  const [secondsLeft, setSecondsLeft] = useState(2 * 3600 + 44 * 60 + 18);

  // Real server-side AI healthy eating recommendations
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiSuggestions, setAiSuggestions] = useState<
    Array<{ title: string; reason: string; searchTerm: string }>
  >([]);

  useEffect(() => {
    if (activeBanners.length <= 1) return;
    const t = setInterval(() => {
      setBannerIndex((i) => (i + 1) % activeBanners.length);
    }, 7500);
    return () => clearInterval(t);
  }, [activeBanners.length]);

  useEffect(() => {
    const t = setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(t);
  }, []);

  // Close search autocomplete on outside click
  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setSearchFocused(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, []);

  const hours = String(Math.floor(secondsLeft / 3600)).padStart(2, '0');
  const mins = String(Math.floor((secondsLeft % 3600) / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  const farmerMap = useMemo(() => new Map(farmers.map((f) => [f.id, f])), [farmers]);
  const approvedProducts = useMemo(
    () => products.filter((p) => p.active && p.moderationStatus === 'approved'),
    [products],
  );

  // Live search autocomplete results
  const searchResults = useMemo(() => {
    const q = searchInput.trim().toLowerCase();
    if (!q) return { products: [] as Product[], categories: [] as typeof CATEGORY_TILES };
    const matchedProducts = approvedProducts
      .filter((p) => {
        const farmer = farmerMap.get(p.farmerId);
        return `${p.name} ${p.category} ${farmer?.name ?? ''} ${p.organic ? 'organic' : ''}`
          .toLowerCase()
          .includes(q);
      })
      .slice(0, 6);
    const matchedCats = CATEGORY_TILES.filter(
      (c) =>
        c.id.toLowerCase().includes(q) ||
        c.shortLabel.toLowerCase().includes(q) ||
        c.itemsPreview.toLowerCase().includes(q),
    ).slice(0, 3);
    return { products: matchedProducts, categories: matchedCats };
  }, [searchInput, approvedProducts, farmerMap]);

  // Curated section slices across all 38 real-photo products
  const bestsellingProducts = useMemo(() => {
    const popularFirst = [
      ...approvedProducts.filter((p) => p.popular),
      ...approvedProducts,
    ];
    return pickUniqueVisuals(popularFirst, 4);
  }, [approvedProducts]);

  const bestsellerIds = useMemo(
    () => new Set(bestsellingProducts.map((p) => p.id)),
    [bestsellingProducts],
  );

  const freshArrivals = useMemo(() => {
    const sorted = [...approvedProducts].sort((a, b) =>
      b.harvestDate.localeCompare(a.harvestDate),
    );
    return pickUniqueVisuals(sorted, 4, bestsellerIds);
  }, [approvedProducts, bestsellerIds]);

  const freshIds = useMemo(() => {
    const s = new Set(bestsellerIds);
    for (const p of freshArrivals) s.add(p.id);
    return s;
  }, [bestsellerIds, freshArrivals]);

  const dailyEssentials = useMemo(() => {
    const staples = approvedProducts.filter(
      (p) =>
        matchesCategory(p, 'Milk & Dairy') ||
        matchesCategory(p, 'Organic Grains & Pulses') ||
        matchesCategory(p, 'Organic Oils') ||
        matchesCategory(p, 'Healthy Breakfast') ||
        matchesCategory(p, 'Natural & Daily Essentials'),
    );
    return pickUniqueVisuals(staples, 4, freshIds);
  }, [approvedProducts, freshIds]);

  const recommendedProducts = useMemo(() => {
    const preferredCats = new Set<Category>();
    for (const id of [...recentlyViewedIds, ...wishlist]) {
      const prod = approvedProducts.find((p) => p.id === id);
      if (prod) preferredCats.add(prod.category);
    }
    const matching = approvedProducts.filter(
      (p) => preferredCats.has(p.category) && !freshIds.has(p.id),
    );
    const topRated = [...approvedProducts].sort(
      (a, b) => b.rating - a.rating || getDiscountPercent(b) - getDiscountPercent(a),
    );
    const combined = [...matching, ...topRated];
    const usedIds = new Set([...freshIds, ...dailyEssentials.map((p) => p.id)]);
    const picked = pickUniqueVisuals(combined, 4, usedIds);
    return picked.length >= 4 ? picked : pickUniqueVisuals(topRated, 4, bestsellerIds);
  }, [approvedProducts, recentlyViewedIds, wishlist, freshIds, dailyEssentials, bestsellerIds]);

  const currentBanner =
    activeBanners[bannerIndex % Math.max(1, activeBanners.length)] ?? activeBanners[0];
  const heroBgSrc = bannerIndex % 2 === 1 ? FARM_STORY_IMAGE : HERO_FARM_IMAGE;

  const showAutocomplete = searchFocused && searchInput.trim().length > 0;

  const handleVoiceSearch = () => {
    const w = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
      };
    };
    const SpeechRec = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!SpeechRec) {
      onShowToast('Voice search is not supported in this browser. Please type your query.', 'info');
      return;
    }
    try {
      const rec = new SpeechRec();
      rec.lang = 'en-US';
      setListening(true);
      rec.onresult = (e) => {
        const transcript = e.results?.[0]?.[0]?.transcript ?? '';
        setSearchInput(transcript);
        if (transcript) onBrowseCategory('All', transcript);
      };
      rec.onerror = () => {
        setListening(false);
        onShowToast('Could not capture audio. Try typing instead.', 'info');
      };
      rec.onend = () => setListening(false);
      rec.start();
    } catch {
      setListening(false);
      onShowToast('Microphone access unavailable.', 'info');
    }
  };

  const fetchAiSuggestions = async () => {
    setAiLoading(true);
    setAiError(null);
    setSearchFocused(false);
    try {
      const res = await suggestionsApi.getSuggestions({
        goal: searchInput.trim() || 'balanced family meals and immunity boost',
        catalog: approvedProducts.map((p) => `${p.name} (${p.category})`),
      });
      if (!res.ok || res.error) {
        setAiError(res.error ?? 'Could not fetch healthy eating recommendations right now.');
        setAiSuggestions([]);
      } else if (!res.data?.suggestions || res.data.suggestions.length === 0) {
        setAiError(
          'No matching meal ideas found for that goal. Try typing a simpler term like "breakfast" or "salad".',
        );
        setAiSuggestions([]);
      } else {
        setAiSuggestions(res.data.suggestions);
      }
    } catch {
      setAiError('Unable to reach recommendation service. Try again shortly.');
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="space-y-12 sm:space-y-16 pb-10">
      {/* 1. Smart Search + Live Autocomplete + Voice + AI Suggestions */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-4 sm:pt-5 relative z-30">
        <div ref={searchBoxRef} className="relative">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setSearchFocused(false);
              onBrowseCategory('All', searchInput);
            }}
            className="flex flex-col sm:flex-row gap-2.5"
          >
            <div className="relative flex-1">
              <Search
                className="w-5 h-5 text-[var(--f2h-ink-subtle)] absolute start-3.5 sm:start-4 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="text"
                role="searchbox"
                value={searchInput}
                onFocus={() => setSearchFocused(true)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') setSearchFocused(false);
                }}
                onChange={(e) => {
                  setSearchInput(e.target.value);
                  setSearchFocused(true);
                }}
                placeholder={strings.searchPlaceholder}
                aria-label="Search organic groceries, categories, and farms"
                aria-expanded={showAutocomplete}
                aria-controls="home-search-suggestions"
                autoComplete="off"
                className="w-full min-h-[46px] sm:min-h-[50px] ps-11 sm:ps-12 pe-20 rounded-2xl bg-[var(--f2h-surface)] border border-[var(--f2h-border)] text-sm sm:text-base text-[var(--f2h-ink)] placeholder:text-[var(--f2h-ink-subtle)] shadow-sm transition-all focus:border-[#2E7D32] focus:ring-2 focus:ring-[#2E7D32]/15 focus:outline-none"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => setSearchInput('')}
                  aria-label="Clear search"
                  className="absolute end-11 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center text-[var(--f2h-ink-muted)] hover:bg-[var(--f2h-surface-muted)] cursor-pointer"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                onClick={handleVoiceSearch}
                aria-label={listening ? 'Listening for voice search' : 'Search by voice'}
                className={`btn-tactile absolute end-1.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer ${
                  listening
                    ? 'bg-[#D86E00] text-white'
                    : 'hover:bg-[var(--f2h-surface-muted)] text-[var(--f2h-ink-muted)]'
                }`}
              >
                <Mic className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <div className="grid grid-cols-2 sm:flex gap-2">
              <button
                type="submit"
                className="btn-primary-green min-h-[46px] sm:min-h-[50px] px-6 rounded-2xl bg-[#2E7D32] hover:bg-[#256628] text-white font-semibold text-sm whitespace-nowrap cursor-pointer shadow-sm"
              >
                Search
              </button>
              <button
                type="button"
                onClick={fetchAiSuggestions}
                disabled={aiLoading}
                className="btn-tactile min-h-[46px] sm:min-h-[50px] inline-flex items-center justify-center gap-1.5 px-4 rounded-2xl bg-[var(--f2h-primary-light)] border border-[#2E7D32]/20 text-[#2E7D32] dark:text-[#81C784] hover:border-[#2E7D32]/45 disabled:opacity-75 font-semibold text-sm whitespace-nowrap cursor-pointer"
              >
                {aiLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Sparkles className="w-4 h-4" aria-hidden="true" />
                )}
                <span>{aiLoading ? 'Finding...' : 'AI Suggestions'}</span>
              </button>
            </div>
          </form>

          {/* Live Autocomplete Dropdown */}
          {showAutocomplete && (
            <div
              id="home-search-suggestions"
              role="listbox"
              aria-label="Search suggestions"
              className="absolute inset-x-0 top-full mt-2 rounded-2xl bg-[var(--f2h-surface)] border border-[var(--f2h-border)] shadow-xl overflow-hidden z-50"
            >
              {searchResults.categories.length === 0 && searchResults.products.length === 0 ? (
                <div className="p-5 text-sm text-[var(--f2h-ink-muted)] text-center">
                  No direct matches for &ldquo;{searchInput.trim()}&rdquo;. Press Search to browse full catalog.
                </div>
              ) : (
                <div className="p-3 space-y-3">
                  {searchResults.categories.length > 0 && (
                    <div>
                      <div className="px-2 pb-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--f2h-ink-subtle)]">
                        Categories
                      </div>
                      <div className="flex flex-wrap gap-1.5 px-1">
                        {searchResults.categories.map((cat) => (
                          <button
                            key={cat.id}
                            type="button"
                            onClick={() => {
                              setSearchFocused(false);
                              onBrowseCategory(cat.id);
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--f2h-primary-light)] text-[#2E7D32] dark:text-[#81C784] text-xs font-semibold hover:opacity-90 cursor-pointer"
                          >
                            <span>{cat.id}</span>
                            <ArrowRight className="w-3 h-3" aria-hidden="true" />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {searchResults.products.length > 0 && (
                    <div>
                      <div className="px-2 pb-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--f2h-ink-subtle)]">
                        Products
                      </div>
                      <div className="divide-y divide-[var(--f2h-border)]">
                        {searchResults.products.map((prod) => (
                          <button
                            key={prod.id}
                            type="button"
                            onClick={() => {
                              setSearchFocused(false);
                              onOpenProduct(prod.id);
                            }}
                            className="w-full flex items-center gap-3 px-2 py-2 rounded-xl hover:bg-[var(--f2h-surface-muted)] transition-colors text-start cursor-pointer"
                          >
                            <div
                              className="w-11 h-11 rounded-lg overflow-hidden shrink-0"
                              style={{ backgroundColor: prod.bgTone }}
                            >
                              <ProduceIllustration
                                productId={prod.id}
                                visualKey={prod.visualKey}
                                imageUrl={prod.imageUrl}
                                alt={prod.name}
                                className="w-full h-full object-cover"
                              />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="text-sm font-semibold text-[var(--f2h-ink)] truncate">
                                {prod.name}
                              </div>
                              <div className="text-xs text-[var(--f2h-ink-muted)] truncate">
                                {prod.category} · {prod.unitLabel}
                              </div>
                            </div>
                            <div className="text-sm font-bold text-[#2E7D32] dark:text-[#66BB6A] tabular-nums shrink-0">
                              {formatMoney(prod.priceInr, region)}
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setSearchFocused(false);
                      onBrowseCategory('All', searchInput);
                    }}
                    className="w-full py-2.5 rounded-xl bg-[var(--f2h-surface-muted)] hover:bg-[var(--f2h-primary-light)] text-xs font-bold text-[#2E7D32] dark:text-[#81C784] cursor-pointer transition-colors"
                  >
                    See all results for &ldquo;{searchInput.trim()}&rdquo;
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* AI Suggestions loading / response / error tray */}
        {(aiLoading || aiError || aiSuggestions.length > 0) && (
          <div className="mt-3 rounded-2xl bg-[var(--f2h-surface)] border border-[var(--f2h-border)] p-4 shadow-sm animate-fade-up">
            {aiLoading ? (
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold text-[#2E7D32] dark:text-[#66BB6A] mb-3">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  <span>Preparing healthy eating ideas from our farm harvest...</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {[0, 1, 2].map((idx) => (
                    <div
                      key={idx}
                      className="rounded-xl bg-[var(--f2h-surface-muted)] p-3.5 space-y-2 animate-pulse"
                    >
                      <div className="h-4 w-2/3 rounded bg-[var(--f2h-border)]" />
                      <div className="h-3 w-full rounded bg-[var(--f2h-border)]" />
                    </div>
                  ))}
                </div>
              </div>
            ) : aiError ? (
              <div className="flex items-start justify-between gap-3">
                <p className="text-sm text-[#B45309]">{aiError}</p>
                <button
                  type="button"
                  onClick={() => setAiError(null)}
                  className="text-xs text-[var(--f2h-ink-muted)] hover:underline shrink-0 cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            ) : (
              <div>
                <div className="flex items-center justify-between mb-2.5">
                  <span className="text-xs font-semibold text-[#2E7D32] dark:text-[#66BB6A]">
                    Healthy Eating Recommendations
                  </span>
                  <button
                    type="button"
                    onClick={() => setAiSuggestions([])}
                    className="text-xs text-[var(--f2h-ink-muted)] hover:underline cursor-pointer"
                  >
                    Dismiss
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {aiSuggestions.map((s) => (
                    <button
                      key={s.title}
                      type="button"
                      onClick={() => onBrowseCategory('All', s.searchTerm)}
                      className="btn-tactile text-start rounded-xl bg-[var(--f2h-surface-muted)] hover:bg-[var(--f2h-primary-light)] p-3.5 cursor-pointer"
                    >
                      <div className="font-semibold text-sm text-[var(--f2h-ink)]">{s.title}</div>
                      <p className="text-xs text-[var(--f2h-ink-muted)] mt-1">{s.reason}</p>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* 2. Full-Width Photographic Hero Banner */}
      {currentBanner && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 animate-fade-up">
          <div className="relative rounded-3xl overflow-hidden shadow-lg border border-[var(--f2h-border)] min-h-[340px] sm:min-h-[430px] flex items-center">
            <img
              key={heroBgSrc}
              src={heroBgSrc}
              alt="Sunlit organic family farm harvest table filled with fresh vegetables, orchard fruits, and chilled glass milk bottle"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover object-center animate-ken-burns"
            />
            <div className="absolute inset-0 scrim-hero" aria-hidden="true" />

            <div className="relative z-10 w-full p-6 sm:p-10 lg:p-14 flex flex-col justify-center gap-3.5 sm:gap-4 max-w-2xl">
              <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#C8E6C9] tracking-wide">
                <Leaf className="w-4 h-4 text-[#81C784] shrink-0" aria-hidden="true" />
                <span>{currentBanner.accentLabel || 'Farm Fresh Delivered in 10 Minutes.'}</span>
              </div>
              <h1 className="text-[clamp(1.75rem,4.2vw,3.15rem)] font-extrabold leading-[1.08] tracking-tight text-white">
                {currentBanner.title}
              </h1>
              <p className="text-sm sm:text-base text-white/90 max-w-xl leading-relaxed">
                {currentBanner.subtitle}
              </p>

              <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 pt-1.5">
                <button
                  type="button"
                  onClick={() => onBrowseCategory(currentBanner.categoryFilter ?? 'All')}
                  className="btn-primary-orange min-h-[46px] sm:min-h-[50px] inline-flex items-center gap-2 px-6 sm:px-7 py-2.5 rounded-xl bg-[#D86E00] hover:bg-[#BF6000] text-white font-bold text-sm cursor-pointer shadow-md"
                >
                  {currentBanner.ctaLabel || 'Shop Now'}
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onBrowseCategory(currentBanner.categoryFilter === 'Organic' ? 'All' : 'Organic')
                  }
                  className="btn-tactile min-h-[46px] sm:min-h-[50px] px-4 sm:px-5 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 backdrop-blur-md text-white font-semibold text-sm border border-white/30 cursor-pointer"
                >
                  {currentBanner.categoryFilter === 'Organic'
                    ? 'Shop All Categories'
                    : 'Explore Organic Products'}
                </button>
              </div>

              {activeBanners.length > 1 && (
                <div className="flex items-center gap-2 pt-2">
                  <button
                    type="button"
                    aria-label="Previous offer banner"
                    onClick={() =>
                      setBannerIndex((i) => (i - 1 + activeBanners.length) % activeBanners.length)
                    }
                    className="btn-tactile w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white/20 hover:bg-white/35 backdrop-blur-md text-white border border-white/25 flex items-center justify-center cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <div className="flex items-center gap-1.5">
                    {activeBanners.map((b, idx) => (
                      <button
                        key={b.id}
                        type="button"
                        aria-label={`Show banner ${idx + 1}`}
                        onClick={() => setBannerIndex(idx)}
                        className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                          idx === bannerIndex ? 'w-7 bg-[#FF8F00]' : 'w-2 bg-white/45 hover:bg-white/75'
                        }`}
                      />
                    ))}
                  </div>
                  <button
                    type="button"
                    aria-label="Next offer banner"
                    onClick={() => setBannerIndex((i) => (i + 1) % activeBanners.length)}
                    className="btn-tactile w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white/20 hover:bg-white/35 backdrop-blur-md text-white border border-white/25 flex items-center justify-center cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Crisp unboxed trust promises row */}
          <div className="mt-5 grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs sm:text-sm">
            {[
              { icon: Truck, title: '10-Minute Delivery', sub: 'Chilled local micro-hubs' },
              { icon: ShieldCheck, title: 'NPOP Lab-Tested', sub: 'Zero pesticide residue' },
              { icon: Leaf, title: 'Direct From Farms', sub: 'Harvested before sunrise' },
              { icon: BadgeCheck, title: 'Fair Farmer Pay', sub: 'No middlemen markups' },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="flex items-center gap-3 rounded-2xl bg-[var(--f2h-surface)] border border-[var(--f2h-border)] px-3.5 py-3"
                >
                  <span className="w-9 h-9 rounded-xl bg-[var(--f2h-primary-light)] text-[#2E7D32] dark:text-[#81C784] flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4 sm:w-5 sm:h-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <div className="font-bold text-[var(--f2h-ink)] leading-tight truncate">
                      {item.title}
                    </div>
                    <div className="text-[11px] sm:text-xs text-[var(--f2h-ink-muted)] truncate">
                      {item.sub}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 3. Shop by 12 Official Organic Categories */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6" aria-labelledby="categories-heading">
        <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
          <div>
            <h2
              id="categories-heading"
              className="text-xl sm:text-[1.75rem] font-extrabold text-[var(--f2h-ink)] tracking-tight"
            >
              Shop by Category
            </h2>
            <p className="text-xs sm:text-sm text-[var(--f2h-ink-muted)] mt-0.5">
              12 curated farm-fresh organic collections for everyday Indian kitchens.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onBrowseCategory('All')}
            className="btn-tactile min-h-[38px] inline-flex items-center gap-1.5 px-3 rounded-lg text-xs sm:text-sm font-semibold text-[#2E7D32] dark:text-[#66BB6A] hover:bg-[var(--f2h-primary-light)] cursor-pointer"
          >
            Browse all
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Horizontal scroll strip on mobile, responsive photographic grid on tablet/desktop */}
        <div className="flex overflow-x-auto snap-x snap-mandatory gap-3 pb-2 -mx-4 px-4 sm:mx-0 sm:px-0 sm:grid sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 sm:gap-4 no-scrollbar">
          {CATEGORY_TILES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => onBrowseCategory(cat.id)}
              className="group snap-start shrink-0 w-[132px] sm:w-auto flex flex-col rounded-2xl bg-[var(--f2h-surface)] border border-[var(--f2h-border)] hover:border-[#2E7D32]/50 p-2 sm:p-2.5 text-start transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md cursor-pointer"
            >
              <div
                className="w-full aspect-[4/3] rounded-xl overflow-hidden"
                style={{ backgroundColor: cat.bgTone }}
              >
                <ProduceIllustration
                  visualKey={cat.visualKey}
                  imageUrl={getCategoryImage(cat.id)}
                  alt={cat.id}
                  className="w-full h-full object-cover group-hover:scale-[1.07] transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
                />
              </div>
              <div className="pt-2 px-0.5">
                <div className="text-xs sm:text-[13px] font-bold text-[var(--f2h-ink)] group-hover:text-[#2E7D32] dark:group-hover:text-[#66BB6A] leading-snug line-clamp-2">
                  {cat.shortLabel}
                </div>
                <div className="text-[10px] sm:text-[11px] text-[var(--f2h-ink-muted)] mt-0.5 truncate">
                  {cat.subtitle}
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* 4. Bestselling Products (2-col mobile / 4-col desktop) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6" aria-labelledby="bestsellers-heading">
        <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
          <div>
            <h2
              id="bestsellers-heading"
              className="text-xl sm:text-[1.75rem] font-extrabold text-[var(--f2h-ink)] tracking-tight"
            >
              Bestselling Farm Favorites
            </h2>
            <p className="text-xs sm:text-sm text-[var(--f2h-ink-muted)] mt-1 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#D86E00]" aria-hidden="true" />
              <span>Morning flash deals end in</span>
              <span className="font-mono font-bold text-[#D86E00] tabular-nums">
                {hours}:{mins}:{secs}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={() => onBrowseCategory('All')}
            className="btn-tactile min-h-[38px] inline-flex items-center gap-1.5 px-3 rounded-lg text-xs sm:text-sm font-semibold text-[#2E7D32] dark:text-[#66BB6A] hover:bg-[var(--f2h-primary-light)] cursor-pointer"
          >
            View all
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5 items-stretch">
          {bestsellingProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              farmer={farmerMap.get(product.farmerId)}
              region={region}
              wishlisted={wishlist.includes(product.id)}
              cart={cart}
              onToggleWishlist={onToggleWishlist}
              onAddToCart={onAddToCart}
              onUpdateCartQty={onUpdateCartQty}
              onOpenProduct={onOpenProduct}
              onOpenFarmer={onOpenFarmer}
              addToCartLabel={strings.addToCart}
              outOfStockLabel={strings.outOfStock}
            />
          ))}
        </div>
      </section>

      {/* 5. Special Offers & Daily Essentials Split Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
          <button
            type="button"
            onClick={() => onBrowseCategory('Organic', '')}
            className="group relative rounded-3xl overflow-hidden text-start bg-gradient-to-br from-[#FFF4E5] to-[#FFE2BC] dark:from-[#3A2814] dark:to-[#2B1F11] border border-[#FF8F00]/25 p-6 sm:p-8 flex items-center justify-between gap-4 cursor-pointer transition-all hover:shadow-lg"
          >
            <div className="space-y-2 max-w-xs z-10">
              <div className="text-xs font-extrabold uppercase tracking-wider text-[#B85A00] dark:text-[#FFB74D]">
                Special Offers
              </div>
              <h3 className="text-xl sm:text-2xl font-extrabold text-[#222222] dark:text-white leading-tight">
                Save up to 25% with code FRESH15
              </h3>
              <p className="text-xs sm:text-sm text-[#4F402F] dark:text-white/80">
                Extra ₹100 off organic baskets above ₹500 using ORGANIC20.
              </p>
              <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#B85A00] dark:text-[#FFB74D] pt-1">
                Claim Offer
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" aria-hidden="true" />
              </span>
            </div>
            <div className="w-24 h-24 sm:w-32 sm:h-32 rounded-2xl overflow-hidden shrink-0 shadow-md">
              <ProduceIllustration
                visualKey="promo_offers"
                imageUrl={PROMO_IMAGE_MAP.offers}
                alt="Organic dry fruits & nuts offer"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
            </div>
          </button>

          <button
            type="button"
            onClick={() => onBrowseCategory('Milk & Dairy')}
            className="group relative rounded-3xl overflow-hidden text-start bg-gradient-to-br from-[#E9F5EA] to-[#D4ECD6] dark:from-[#172C1A] dark:to-[#132316] border border-[#2E7D32]/20 p-6 sm:p-8 flex items-center justify-between gap-4 cursor-pointer transition-all hover:shadow-lg"
          >
            <div className="space-y-2 max-w-xs z-10">
              <div className="text-xs font-extrabold uppercase tracking-wider text-[#2E7D32] dark:text-[#81C784]">
                Morning Subscription
              </div>
              <h3 className="text-xl sm:text-2xl font-extrabold text-[#222222] dark:text-white leading-tight">
                Chilled A2 Milk Before 7 AM
              </h3>
              <p className="text-xs sm:text-sm text-[#324934] dark:text-white/80">
                Glass-bottled, lab-tested dairy delivered daily from family pastures.
              </p>
              <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#2E7D32] dark:text-[#81C784] pt-1">
                Explore Dairy
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" aria-hidden="true" />
              </span>
            </div>
            <div className="w-24 h-24 sm:w-32 sm:h-32 rounded-2xl overflow-hidden shrink-0 shadow-md">
              <ProduceIllustration
                visualKey="promo_milk"
                imageUrl={PROMO_IMAGE_MAP.milk}
                alt="Chilled A2 farm milk bottle"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
            </div>
          </button>
        </div>
      </section>

      {/* 6. Fresh Arrivals */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6" aria-labelledby="arrivals-heading">
        <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
          <div>
            <h2
              id="arrivals-heading"
              className="text-xl sm:text-[1.75rem] font-extrabold text-[var(--f2h-ink)] tracking-tight"
            >
              Fresh Arrivals
            </h2>
            <p className="text-xs sm:text-sm text-[var(--f2h-ink-muted)] mt-0.5">
              Just harvested and stocked directly from our newest partner lots.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onBrowseCategory('All')}
            className="btn-tactile min-h-[38px] inline-flex items-center gap-1.5 px-3 rounded-lg text-xs sm:text-sm font-semibold text-[#2E7D32] dark:text-[#66BB6A] hover:bg-[var(--f2h-primary-light)] cursor-pointer"
          >
            See all arrivals
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5 items-stretch">
          {freshArrivals.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              farmer={farmerMap.get(product.farmerId)}
              region={region}
              wishlisted={wishlist.includes(product.id)}
              cart={cart}
              onToggleWishlist={onToggleWishlist}
              onAddToCart={onAddToCart}
              onUpdateCartQty={onUpdateCartQty}
              onOpenProduct={onOpenProduct}
              onOpenFarmer={onOpenFarmer}
              addToCartLabel={strings.addToCart}
              outOfStockLabel={strings.outOfStock}
            />
          ))}
        </div>
      </section>

      {/* 7. Farm-Fresh Curated Collections */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6" aria-labelledby="collections-heading">
        <div className="mb-5">
          <h2
            id="collections-heading"
            className="text-xl sm:text-[1.75rem] font-extrabold text-[var(--f2h-ink)] tracking-tight"
          >
            Farm-Fresh Collections
          </h2>
          <p className="text-xs sm:text-sm text-[var(--f2h-ink-muted)] mt-0.5">
            Handpicked bundles tailored for wholesome mornings, pantries, and immunity.
          </p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
          {FARM_COLLECTIONS.map((col) => (
            <button
              key={col.id}
              type="button"
              onClick={() => onBrowseCategory(col.category, col.query ?? '')}
              className="group rounded-2xl overflow-hidden bg-[var(--f2h-surface)] border border-[var(--f2h-border)] hover:border-[#2E7D32]/50 text-start transition-all hover:-translate-y-0.5 hover:shadow-md flex flex-col cursor-pointer"
            >
              <div
                className="w-full aspect-[4/3] overflow-hidden relative"
                style={{ backgroundColor: col.bgTone }}
              >
                <ProduceIllustration
                  visualKey={col.visualKey}
                  imageUrl={getCollectionImage(col.id)}
                  alt={col.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
              </div>
              <div className="p-3 sm:p-4 flex-1 flex flex-col justify-between gap-2">
                <div>
                  <div className="text-[10px] sm:text-xs font-semibold text-[#2E7D32] dark:text-[#66BB6A]">
                    {col.itemCountLabel}
                  </div>
                  <h3 className="text-sm sm:text-base font-bold text-[var(--f2h-ink)] mt-0.5 leading-snug">
                    {col.title}
                  </h3>
                  <p className="text-[11px] sm:text-xs text-[var(--f2h-ink-muted)] mt-1 line-clamp-2">
                    {col.subtitle}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-bold text-[#2E7D32] dark:text-[#66BB6A]">
                  Shop Collection
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* 8. Daily Essentials */}
      {dailyEssentials.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6" aria-labelledby="essentials-heading">
          <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
            <div>
              <h2
                id="essentials-heading"
                className="text-xl sm:text-[1.75rem] font-extrabold text-[var(--f2h-ink)] tracking-tight"
              >
                Daily Essentials
              </h2>
              <p className="text-xs sm:text-sm text-[var(--f2h-ink-muted)] mt-0.5">
                Pure pantry staples, dairy, and plant-based home care you reorder every week.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onBrowseCategory('Organic Grains & Pulses')}
              className="btn-tactile min-h-[38px] inline-flex items-center gap-1.5 px-3 rounded-lg text-xs sm:text-sm font-semibold text-[#2E7D32] dark:text-[#66BB6A] hover:bg-[var(--f2h-primary-light)] cursor-pointer"
            >
              Explore staples
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5 items-stretch">
            {dailyEssentials.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                farmer={farmerMap.get(product.farmerId)}
                region={region}
                wishlisted={wishlist.includes(product.id)}
                cart={cart}
                onToggleWishlist={onToggleWishlist}
                onAddToCart={onAddToCart}
                onUpdateCartQty={onUpdateCartQty}
                onOpenProduct={onOpenProduct}
                onOpenFarmer={onOpenFarmer}
                addToCartLabel={strings.addToCart}
                outOfStockLabel={strings.outOfStock}
              />
            ))}
          </div>
        </section>
      )}

      {/* 9. Recommended For You */}
      {recommendedProducts.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6" aria-labelledby="recommended-heading">
          <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
            <div>
              <h2
                id="recommended-heading"
                className="text-xl sm:text-[1.75rem] font-extrabold text-[var(--f2h-ink)] tracking-tight"
              >
                Recommended For You
              </h2>
              <p className="text-xs sm:text-sm text-[var(--f2h-ink-muted)] mt-0.5">
                {recentlyViewedIds.length > 0 || wishlist.length > 0
                  ? 'Personalized from your saved favorites and recent browsing.'
                  : 'Highest-rated organic picks loved by families across India.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onBrowseCategory('Organic')}
              className="btn-tactile min-h-[38px] inline-flex items-center gap-1.5 px-3 rounded-lg text-xs sm:text-sm font-semibold text-[#2E7D32] dark:text-[#66BB6A] hover:bg-[var(--f2h-primary-light)] cursor-pointer"
            >
              All organic
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5 items-stretch">
            {recommendedProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                farmer={farmerMap.get(product.farmerId)}
                region={region}
                wishlisted={wishlist.includes(product.id)}
                cart={cart}
                onToggleWishlist={onToggleWishlist}
                onAddToCart={onAddToCart}
                onUpdateCartQty={onUpdateCartQty}
                onOpenProduct={onOpenProduct}
                onOpenFarmer={onOpenFarmer}
                addToCartLabel={strings.addToCart}
                outOfStockLabel={strings.outOfStock}
              />
            ))}
          </div>
        </section>
      )}

      {/* 10. Customer Testimonials */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6" aria-labelledby="testimonials-heading">
        <div className="mb-6 text-center max-w-2xl mx-auto">
          <h2
            id="testimonials-heading"
            className="text-xl sm:text-[1.75rem] font-extrabold text-[var(--f2h-ink)] tracking-tight"
          >
            Trusted by Health-Conscious Families
          </h2>
          <p className="text-xs sm:text-sm text-[var(--f2h-ink-muted)] mt-1">
            Rated 4.9 / 5 across morning dairy, organic staples, and doorstep produce drops.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {INITIAL_TESTIMONIALS.map((review) => (
            <article
              key={review.id}
              className="rounded-2xl bg-[var(--f2h-surface)] border border-[var(--f2h-border)] p-6 flex flex-col justify-between gap-4 shadow-xs"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-0.5" aria-label={`${review.rating} out of 5 stars`}>
                    {Array.from({ length: review.rating }).map((_, idx) => (
                      <Star
                        key={idx}
                        className="w-4 h-4 fill-[#FF8F00] text-[#FF8F00]"
                        aria-hidden="true"
                      />
                    ))}
                  </div>
                  <Quote className="w-5 h-5 text-[#2E7D32]/25" aria-hidden="true" />
                </div>
                <p className="text-sm text-[var(--f2h-ink)] leading-relaxed">
                  &ldquo;{review.quote}&rdquo;
                </p>
              </div>
              <div className="pt-3 border-t border-[var(--f2h-border)] flex items-center justify-between gap-2">
                <div>
                  <div className="text-sm font-bold text-[var(--f2h-ink)]">{review.name}</div>
                  <div className="text-xs text-[var(--f2h-ink-muted)]">
                    {review.role} · {review.city}
                  </div>
                </div>
                <span className="text-[11px] font-semibold text-[#2E7D32] dark:text-[#66BB6A] whitespace-nowrap">
                  {review.favoriteCategory}
                </span>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* 11. Atmospheric Full-Bleed Farmer Stories Section */}
      <section className="relative overflow-hidden py-14 sm:py-16">
        <img
          src={FARM_STORY_IMAGE}
          alt="Organic farm landscape at dawn with wooden crates of fresh vegetables"
          loading="lazy"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 scrim-story" aria-hidden="true" />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="text-2xl sm:text-[1.75rem] font-bold text-white">
                {strings.farmerStories}
              </h2>
              <p className="text-sm text-white/85 mt-1">
                Meet the verified families behind every morning harvest.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onBrowseCategory('Organic')}
              className="btn-tactile min-h-[42px] inline-flex items-center gap-1.5 px-4 rounded-xl bg-white/15 hover:bg-white/25 backdrop-blur-md text-white border border-white/25 text-sm font-semibold cursor-pointer"
            >
              Explore partner farms
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {farmers
              .filter((f) => f.verificationStatus === 'verified')
              .map((farmer) => (
                <article
                  key={farmer.id}
                  className="card-elevate rounded-2xl glass-surface border border-white/30 dark:border-white/10 p-5 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center gap-3 mb-3">
                      <FarmerAvatar
                        variant={farmer.avatarVariant}
                        alt={`Portrait of ${farmer.ownerName}, ${farmer.name}`}
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1">
                          <h3 className="font-bold text-sm text-[var(--f2h-ink)] truncate">
                            {farmer.name}
                          </h3>
                          {farmer.verified && (
                            <BadgeCheck
                              className="w-4 h-4 text-[#2E7D32] shrink-0"
                              aria-label="Verified"
                            />
                          )}
                        </div>
                        <p className="text-xs text-[var(--f2h-ink-muted)] truncate">
                          {farmer.ownerName} · {farmer.location}
                        </p>
                      </div>
                    </div>
                    <p className="text-sm text-[var(--f2h-ink-muted)] line-clamp-3 leading-relaxed">
                      {farmer.story}
                    </p>
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-[var(--f2h-border)]">
                    <span className="text-xs font-medium text-[var(--f2h-ink-muted)] tabular-nums">
                      ★ {farmer.rating.toFixed(1)} · {farmer.distanceKm} km away
                    </span>
                    <button
                      type="button"
                      onClick={() => onOpenFarmer(farmer.id)}
                      className="btn-tactile text-xs font-semibold text-[#2E7D32] dark:text-[#81C784] hover:underline cursor-pointer"
                    >
                      Visit Farm
                    </button>
                  </div>
                </article>
              ))}
          </div>
        </div>
      </section>

      {/* 12. Live Partner Farm Locations on Google Maps */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-5">
          <div>
            <h2 className="text-xl sm:text-[1.75rem] font-extrabold text-[var(--f2h-ink)]">
              Explore Our Partner Farms
            </h2>
            <p className="text-xs sm:text-sm text-[var(--f2h-ink-muted)] mt-1">
              Click any pin to inspect farm ratings, certifications, and direct harvest catalogs.
            </p>
          </div>
          <span className="text-xs font-medium text-[var(--f2h-ink-muted)]">
            {farmers.filter((f) => f.verified).length} Verified Farms · Direct Supply Network
          </span>
        </div>
        <FarmLocationsMap
          farmers={farmers}
          regionCode={region.code}
          heightClass="h-[340px] sm:h-[360px]"
          onVisitFarm={onOpenFarmer}
        />
      </section>
    </div>
  );
}
