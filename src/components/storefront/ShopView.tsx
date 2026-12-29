/**
 * ============================================================================
 * SECTION: CATEGORY SHOP & FILTER SIDEBAR
 * FILE:    src/components/storefront/ShopView.tsx
 * PURPOSE: Filterable produce grid/list view (price, organic certified, location, delivery time, rating, stock), sorting, active filter chips, and pagination.
 * IMAGES:  /src/assets/images/farm_story_backdrop_1798386637250.jpg (shop header backdrop)
 * API/ENV: Uses filterAndSortProducts() from utils/commerce.ts
 * EDIT:    Add new filter controls, sort modes, or adjust page size here.
 * ============================================================================
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { Grid, List, Search, SlidersHorizontal, X } from 'lucide-react';
import type { CartItem, Category, Farmer, Product, RegionConfig, UnitType } from '../../types';
import { CATEGORIES, type UiStrings } from '../../data/seed';
import { filterAndSortProducts, formatMoney } from '../../utils/commerce';
import { ProductCard } from './ProductCard';
import { FARM_STORY_IMAGE } from './ProduceVisual';
import { NoSearchResultsState, ProductGridSkeleton } from '../layout/StateViews';

interface ShopViewProps {
  products: Product[];
  farmers: Farmer[];
  region: RegionConfig;
  strings: UiStrings;
  wishlist: string[];
  cart?: CartItem[];
  initialCategory: Category | 'All';
  initialQuery: string;
  initialPage?: number;
  onCategoryChange?: (category: Category | 'All') => void;
  onQueryChange?: (query: string) => void;
  onPageChange?: (page: number) => void;
  onClearFilters?: () => void;
  onSelectSuggestion?: (query: string) => void;
  onToggleWishlist: (id: string) => void;
  onAddToCart: (product: Product, unit: UnitType, qty: number) => void;
  onUpdateCartQty?: (product: Product, unit: UnitType, delta: number) => void;
  onOpenProduct: (id: string) => void;
  onOpenFarmer: (id: string) => void;
}

export function ShopView({
  products,
  farmers,
  region,
  strings,
  wishlist,
  cart,
  initialCategory,
  initialQuery,
  initialPage = 1,
  onCategoryChange,
  onQueryChange,
  onPageChange,
  onClearFilters,
  onSelectSuggestion,
  onToggleWishlist,
  onAddToCart,
  onUpdateCartQty,
  onOpenProduct,
  onOpenFarmer,
}: ShopViewProps) {
  const [draftQuery, setDraftQuery] = useState(initialQuery);
  const [internalCategory, setInternalCategory] = useState<Category | 'All'>(initialCategory);
  const [organicOnly, setOrganicOnly] = useState(false);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [maxPriceInr, setMaxPriceInr] = useState(1000);
  const [location, setLocation] = useState('All');
  const [maxDelivery, setMaxDelivery] = useState(0);
  const [minRating, setMinRating] = useState(0);
  const [sortBy, setSortBy] = useState<'popular' | 'newest' | 'price_asc' | 'price_desc' | 'rating'>('popular');
  const [layout, setLayout] = useState<'grid' | 'list'>('grid');
  const [showFiltersMobile, setShowFiltersMobile] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [internalPage, setInternalPage] = useState(initialPage);
  const loadTimerRef = useRef<number | null>(null);
  const pageSize = 12;

  const isUrlCategoryControlled = Boolean(onCategoryChange);
  const isUrlPageControlled = Boolean(onPageChange);
  const category: Category | 'All' = isUrlCategoryControlled ? initialCategory : internalCategory;
  const page = isUrlPageControlled ? initialPage : internalPage;
  const query = draftQuery;

  // Keep draft search input aligned with URL when navigating via Back/Forward or Home search
  useEffect(() => {
    setDraftQuery(initialQuery);
  }, [initialQuery]);

  useEffect(() => {
    if (!isUrlCategoryControlled) {
      setInternalCategory(initialCategory);
    }
  }, [initialCategory, isUrlCategoryControlled]);

  useEffect(() => {
    if (!isUrlPageControlled) {
      setInternalPage(initialPage);
    }
  }, [initialPage, isUrlPageControlled]);

  useEffect(() => {
    return () => {
      if (loadTimerRef.current !== null) {
        window.clearTimeout(loadTimerRef.current);
      }
    };
  }, []);

  const farmerMap = useMemo(() => new Map(farmers.map((f) => [f.id, f])), [farmers]);
  const locations = useMemo(
    () => ['All', ...Array.from(new Set(farmers.map((f) => f.location.split(',')[0])))],
    [farmers],
  );

  const filtered = useMemo(
    () =>
      filterAndSortProducts(products, farmers, {
        query,
        category,
        organicOnly,
        maxPriceInr,
        location,
        maxDeliveryMinutes: maxDelivery || undefined,
        minRating: minRating || undefined,
        inStockOnly,
        sortBy,
      }),
    [products, farmers, query, category, organicOnly, maxPriceInr, location, maxDelivery, minRating, inStockOnly, sortBy],
  );

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const paginated = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const pulseLoading = () => {
    if (loadTimerRef.current !== null) {
      window.clearTimeout(loadTimerRef.current);
    }
    setIsLoading(true);
    loadTimerRef.current = window.setTimeout(() => {
      setIsLoading(false);
      loadTimerRef.current = null;
    }, 140);
  };

  const resetPage = () => {
    if (!isUrlPageControlled) {
      setInternalPage(1);
    }
  };

  const selectCategory = (nextCat: Category | 'All') => {
    pulseLoading();
    if (onCategoryChange) {
      onCategoryChange(nextCat);
    } else {
      setInternalCategory(nextCat);
      setInternalPage(1);
    }
  };

  const commitQuery = (nextQuery: string) => {
    setDraftQuery(nextQuery);
    if (onQueryChange) {
      onQueryChange(nextQuery);
    } else {
      setInternalPage(1);
    }
  };

  const selectPage = (nextPage: number) => {
    if (onPageChange) {
      onPageChange(nextPage);
    } else {
      setInternalPage(nextPage);
    }
  };

  const applyFilterWithBriefLoad = (fn: () => void) => {
    fn();
    resetPage();
    pulseLoading();
  };

  const clearAll = () => {
    pulseLoading();
    setDraftQuery('');
    setOrganicOnly(false);
    setInStockOnly(false);
    setMaxPriceInr(1000);
    setLocation('All');
    setMaxDelivery(0);
    setMinRating(0);
    if (onClearFilters) {
      onClearFilters();
    } else {
      setInternalCategory('All');
      setInternalPage(1);
    }
  };

  const activeChips: Array<{ label: string; onClear: () => void }> = [];
  if (query.trim()) activeChips.push({ label: `Search: "${query.trim()}"`, onClear: () => commitQuery('') });
  if (category !== 'All') activeChips.push({ label: `Category: ${category}`, onClear: () => selectCategory('All') });
  if (organicOnly) activeChips.push({ label: 'Organic Certified', onClear: () => setOrganicOnly(false) });
  if (inStockOnly) activeChips.push({ label: 'In Stock Only', onClear: () => setInStockOnly(false) });
  if (maxPriceInr < 1000)
    activeChips.push({
      label: `Max ${formatMoney(maxPriceInr, region)}`,
      onClear: () => setMaxPriceInr(1000),
    });
  if (location !== 'All') activeChips.push({ label: `Farm: ${location}`, onClear: () => setLocation('All') });
  if (maxDelivery) activeChips.push({ label: `Delivery ≤ ${maxDelivery}m`, onClear: () => setMaxDelivery(0) });
  if (minRating) activeChips.push({ label: `Rating ${minRating}+`, onClear: () => setMinRating(0) });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Real photographic Shop banner */}
      <div className="relative rounded-3xl overflow-hidden shadow-md border border-[var(--f2h-border)]">
        {/*
          PICTURE SECTION: Shop Page Header Banner
          File path: /src/assets/images/farm_story_backdrop_1798386637250.jpg
          How to edit: Replace the src path with any wide farm landscape image.
        */}
        <img
          src={FARM_STORY_IMAGE}
          alt="Fresh morning produce harvest rows"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#101D15]/90 via-[#101D15]/70 to-[#101D15]/35" aria-hidden="true" />
        <div className="relative z-10 p-6 sm:p-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
              {category === 'All' ? 'Fresh Farm Market' : category}
            </h1>
            <p className="text-sm text-white/85 mt-1 tabular-nums">
              Showing {filtered.length} harvest listing{filtered.length === 1 ? '' : 's'} direct from local farmers
            </p>
          </div>
          <span className="inline-flex items-center px-3.5 py-1.5 rounded-xl bg-white/15 backdrop-blur-md border border-white/25 text-xs font-semibold text-white">
            Picked fresh daily · Zero middlemen
          </span>
        </div>
      </div>

      {/* Toolbar row */}
      <div className="flex flex-wrap items-center justify-end gap-4">

        <div className="flex flex-wrap items-center gap-2.5">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              commitQuery(draftQuery.trim());
            }}
            className="relative"
          >
            <Search className="w-4 h-4 text-[var(--f2h-ink-subtle)] absolute start-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              type="search"
              value={draftQuery}
              onChange={(e) => {
                const nextValue = e.target.value;
                setDraftQuery(nextValue);
                if (nextValue === '' && initialQuery !== '') {
                  commitQuery('');
                } else {
                  resetPage();
                }
              }}
              placeholder="Filter items..."
              aria-label="Filter catalog"
              className="min-h-[42px] ps-9 pe-3 rounded-xl bg-[var(--f2h-surface)] border border-[var(--f2h-border)] text-sm text-[var(--f2h-ink)] focus:outline-none focus:border-[#2E7D32]"
            />
          </form>

          <button
            type="button"
            onClick={() => setShowFiltersMobile((v) => !v)}
            className="lg:hidden min-h-[42px] inline-flex items-center gap-1.5 px-3.5 rounded-xl bg-[var(--f2h-surface)] border border-[var(--f2h-border)] text-sm font-medium cursor-pointer"
          >
            <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
            Filters
          </button>

          <label className="sr-only" htmlFor="shop-sort">
            Sort products
          </label>
          <select
            id="shop-sort"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="min-h-[42px] px-3.5 rounded-xl bg-[var(--f2h-surface)] border border-[var(--f2h-border)] text-sm font-medium text-[var(--f2h-ink)] cursor-pointer"
          >
            <option value="popular">Sort: Popular</option>
            <option value="newest">Sort: Newest Harvest</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="rating">Top Rated</option>
          </select>

          <div className="inline-flex rounded-xl bg-[var(--f2h-surface)] border border-[var(--f2h-border)] p-0.5" role="group" aria-label="View layout">
            <button
              type="button"
              onClick={() => setLayout('grid')}
              aria-label="Grid view"
              className={`min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center cursor-pointer ${
                layout === 'grid' ? 'bg-[var(--f2h-primary-light)] text-[#2E7D32]' : 'text-[var(--f2h-ink-muted)]'
              }`}
            >
              <Grid className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setLayout('list')}
              aria-label="List view"
              className={`min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center cursor-pointer ${
                layout === 'list' ? 'bg-[var(--f2h-primary-light)] text-[#2E7D32]' : 'text-[var(--f2h-ink-muted)]'
              }`}
            >
              <List className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* Category strip — every click updates the React Router URL and pushes a real history entry */}
      <div className="flex items-center gap-2 overflow-x-auto pb-4 mb-2" role="group" aria-label="Product categories">
        {(['All', ...CATEGORIES] as Array<Category | 'All'>).map((cat) => (
          <button
            key={cat}
            type="button"
            aria-pressed={category === cat}
            onClick={() => selectCategory(cat)}
            className={`min-h-[38px] px-4 py-1.5 rounded-xl text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              category === cat
                ? 'bg-[#2E7D32] text-white'
                : 'bg-[var(--f2h-surface)] border border-[var(--f2h-border)] text-[var(--f2h-ink)] hover:bg-[var(--f2h-primary-light)]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Active filter chips */}
      {activeChips.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 mb-5">
          {activeChips.map((chip) => (
            <button
              key={chip.label}
              type="button"
              onClick={chip.onClear}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--f2h-primary-light)] text-[#2E7D32] text-xs font-semibold cursor-pointer hover:opacity-85"
            >
              {chip.label}
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          ))}
          <button
            type="button"
            onClick={clearAll}
            className="text-xs font-semibold text-[#FF6B1A] hover:underline px-2 cursor-pointer"
          >
            Clear all
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left filter sidebar */}
        <aside
          className={`lg:col-span-3 rounded-2xl bg-[var(--f2h-surface)] border border-[var(--f2h-border)] p-5 space-y-5 ${
            showFiltersMobile ? 'block' : 'hidden lg:block'
          }`}
        >
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-base text-[var(--f2h-ink)]">Filters</h2>
            <button
              type="button"
              onClick={clearAll}
              className="text-xs font-semibold text-[#2E7D32] hover:underline cursor-pointer"
            >
              Reset
            </button>
          </div>

          <div className="space-y-2">
            <label className="flex items-center justify-between text-sm font-medium text-[var(--f2h-ink)]">
              <span>Max Price</span>
              <span className="font-mono text-xs text-[#2E7D32] tabular-nums">
                {formatMoney(maxPriceInr, region)}
              </span>
            </label>
            <input
              type="range"
              min={50}
              max={1000}
              step={25}
              value={maxPriceInr}
              onChange={(e) => {
                setMaxPriceInr(Number(e.target.value));
                resetPage();
              }}
              className="w-full accent-[#2E7D32]"
            />
          </div>

          <div className="space-y-2.5 pt-2 border-t border-[var(--f2h-border)]">
            <label className="flex items-center gap-2.5 text-sm text-[var(--f2h-ink)] cursor-pointer">
              <input
                type="checkbox"
                checked={organicOnly}
                onChange={(e) => applyFilterWithBriefLoad(() => setOrganicOnly(e.target.checked))}
                className="w-4 h-4 accent-[#2E7D32]"
              />
              <span>Organic Certified only</span>
            </label>
            <label className="flex items-center gap-2.5 text-sm text-[var(--f2h-ink)] cursor-pointer">
              <input
                type="checkbox"
                checked={inStockOnly}
                onChange={(e) => applyFilterWithBriefLoad(() => setInStockOnly(e.target.checked))}
                className="w-4 h-4 accent-[#2E7D32]"
              />
              <span>In stock only</span>
            </label>
          </div>

          <div className="space-y-2 pt-2 border-t border-[var(--f2h-border)]">
            <label htmlFor="filter-location" className="block text-sm font-medium text-[var(--f2h-ink)]">
              Farm Location
            </label>
            <select
              id="filter-location"
              value={location}
              onChange={(e) => applyFilterWithBriefLoad(() => setLocation(e.target.value))}
              className="w-full min-h-[40px] px-3 rounded-xl bg-[var(--f2h-bg)] border border-[var(--f2h-border)] text-sm text-[var(--f2h-ink)]"
            >
              {locations.map((loc) => (
                <option key={loc} value={loc}>
                  {loc === 'All' ? 'All Regions' : loc}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2 pt-2 border-t border-[var(--f2h-border)]">
            <label htmlFor="filter-delivery" className="block text-sm font-medium text-[var(--f2h-ink)]">
              Delivery Time
            </label>
            <select
              id="filter-delivery"
              value={maxDelivery}
              onChange={(e) => applyFilterWithBriefLoad(() => setMaxDelivery(Number(e.target.value)))}
              className="w-full min-h-[40px] px-3 rounded-xl bg-[var(--f2h-bg)] border border-[var(--f2h-border)] text-sm text-[var(--f2h-ink)]"
            >
              <option value={0}>Any speed</option>
              <option value={10}>Under 10 min</option>
              <option value={15}>Under 15 min</option>
              <option value={25}>Under 25 min</option>
            </select>
          </div>

          <div className="space-y-2 pt-2 border-t border-[var(--f2h-border)]">
            <label htmlFor="filter-rating" className="block text-sm font-medium text-[var(--f2h-ink)]">
              Customer Rating
            </label>
            <select
              id="filter-rating"
              value={minRating}
              onChange={(e) => applyFilterWithBriefLoad(() => setMinRating(Number(e.target.value)))}
              className="w-full min-h-[40px] px-3 rounded-xl bg-[var(--f2h-bg)] border border-[var(--f2h-border)] text-sm text-[var(--f2h-ink)]"
            >
              <option value={0}>All ratings</option>
              <option value={4.5}>4.5 ★ & above</option>
              <option value={4.8}>4.8 ★ & above</option>
            </select>
          </div>
        </aside>

        {/* Product Results Grid/List */}
        <div className="lg:col-span-9 space-y-6">
          {isLoading ? (
            <ProductGridSkeleton count={6} />
          ) : paginated.length === 0 ? (
            <NoSearchResultsState
              query={query}
              onClear={clearAll}
              onSelectSuggestion={(term) => {
                setDraftQuery(term);
                if (onSelectSuggestion) {
                  onSelectSuggestion(term);
                } else {
                  commitQuery(term);
                  selectCategory('All');
                }
              }}
            />
          ) : (
            <div
              className={
                layout === 'grid'
                  ? 'grid grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-5'
                  : 'flex flex-col gap-4'
              }
            >
              {paginated.map((product) => (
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
                  layout={layout}
                  addToCartLabel={strings.addToCart}
                  outOfStockLabel={strings.outOfStock}
                />
              ))}
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-4">
              {Array.from({ length: totalPages }).map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  aria-current={safePage === idx + 1 ? 'page' : undefined}
                  onClick={() => selectPage(idx + 1)}
                  className={`min-h-[40px] min-w-[40px] rounded-xl text-sm font-semibold cursor-pointer ${
                    safePage === idx + 1
                      ? 'bg-[#2E7D32] text-white'
                      : 'bg-[var(--f2h-surface)] border border-[var(--f2h-border)] text-[var(--f2h-ink)]'
                  }`}
                >
                  {idx + 1}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
