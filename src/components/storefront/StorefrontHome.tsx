/**
 * ============================================================================
 * SECTION: CUSTOMER HOME STOREFRONT
 * FILE:    src/components/storefront/StorefrontHome.tsx
 * PURPOSE: Search bar with voice search & fast AI Suggestions tray, rotating hero banner, category chips, flash-deal Popular Items, Farmer Stories carousel, Organic section, and Partner Farms map.
 * IMAGES:  Uses HERO_FARM_IMAGE & FARM_STORY_IMAGE from ProduceVisual.tsx + FarmLocationsMap
 * API/ENV: suggestionsApi (POST /api/suggestions via Gemini) | Web Speech API (voice search)
 * EDIT:    Reorder home sections, tune AI suggestion tray UI, or adjust hero banner timing here.
 * ============================================================================
 */
import { useEffect, useState } from 'react';
import {
  ArrowRight,
  BadgeCheck,
  ChevronLeft,
  ChevronRight,
  Clock,
  Leaf,
  Loader2,
  Mic,
  Search,
  ShieldCheck,
  Sparkles,
  Truck,
} from 'lucide-react';
import type {
  Category,
  Farmer,
  HeroBanner,
  Product,
  RegionConfig,
  UnitType,
} from '../../types';
import { CATEGORIES, type UiStrings } from '../../data/seed';
import {
  FARM_STORY_IMAGE,
  HERO_FARM_IMAGE,
  PRODUCT_PHOTO_MAP,
  FarmerAvatar,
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
  onToggleWishlist: (id: string) => void;
  onAddToCart: (product: Product, unit: UnitType, qty: number) => void;
  onOpenProduct: (id: string) => void;
  onOpenFarmer: (id: string) => void;
  onBrowseCategory: (category: Category | 'All', query?: string) => void;
  onShowToast: (msg: string, tone?: 'success' | 'info' | 'error') => void;
}

export function StorefrontHome({
  products,
  farmers,
  banners,
  region,
  strings,
  wishlist,
  onToggleWishlist,
  onAddToCart,
  onOpenProduct,
  onOpenFarmer,
  onBrowseCategory,
  onShowToast,
}: StorefrontHomeProps) {
  const activeBanners = banners.filter((b) => b.active);
  const [bannerIndex, setBannerIndex] = useState(0);
  const [searchInput, setSearchInput] = useState('');
  const [listening, setListening] = useState(false);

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
    }, 7000);
    return () => clearInterval(t);
  }, [activeBanners.length]);

  useEffect(() => {
    const t = setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(t);
  }, []);

  const hours = String(Math.floor(secondsLeft / 3600)).padStart(2, '0');
  const mins = String(Math.floor((secondsLeft % 3600) / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  const farmerMap = new Map(farmers.map((f) => [f.id, f]));
  const approvedProducts = products.filter((p) => p.active && p.moderationStatus === 'approved');

  // Prioritize studio-photographed and custom-uploaded product photos on Home
  const photoBackedProducts = approvedProducts.filter(
    (p) => Boolean(p.imageUrl?.trim()) || Object.prototype.hasOwnProperty.call(PRODUCT_PHOTO_MAP, p.visualKey),
  );
  const popularProducts = (
    photoBackedProducts.length >= 4
      ? photoBackedProducts
      : approvedProducts.filter((p) => p.popular || p.flashDeal)
  ).slice(0, 4);

  const currentBanner =
    activeBanners[bannerIndex % Math.max(1, activeBanners.length)] ?? activeBanners[0];
  const heroBgSrc = bannerIndex % 2 === 1 ? FARM_STORY_IMAGE : HERO_FARM_IMAGE;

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
        if (transcript) {
          onBrowseCategory('All', transcript);
        }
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
    try {
      const res = await suggestionsApi.getSuggestions({
        goal: searchInput.trim() || 'balanced family meals and immunity boost',
        catalog: approvedProducts.map((p) => `${p.name} (${p.category})`),
      });
      if (!res.ok || res.error) {
        setAiError(res.error ?? 'Could not fetch healthy eating recommendations right now.');
        setAiSuggestions([]);
      } else if (!res.data?.suggestions || res.data.suggestions.length === 0) {
        setAiError('No matching meal ideas found for that goal. Try typing a simpler term like "breakfast" or "salad".');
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
    <div className="space-y-14 pb-10">
      {/* Search + Voice + AI Healthy Eating Recommendations */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-5 animate-fade-up">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onBrowseCategory('All', searchInput);
          }}
          className="flex flex-col sm:flex-row gap-2.5"
        >
          <div className="relative flex-1">
            <Search
              className="w-5 h-5 text-[var(--f2h-ink-subtle)] absolute start-4 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={strings.searchPlaceholder}
              aria-label="Search produce and farms"
              className="w-full min-h-[48px] ps-12 pe-12 rounded-2xl bg-[var(--f2h-surface)] border border-[var(--f2h-border)] text-sm sm:text-base text-[var(--f2h-ink)] placeholder:text-[var(--f2h-ink-subtle)] shadow-sm transition-all focus:border-[#2E7D32] focus:shadow-md focus:outline-none"
            />
            <button
              type="button"
              onClick={handleVoiceSearch}
              aria-label={listening ? 'Listening for voice search' : 'Search by voice'}
              className={`btn-tactile absolute end-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer ${
                listening
                  ? 'bg-[#FF6B1A] text-white'
                  : 'hover:bg-[var(--f2h-surface-muted)] text-[var(--f2h-ink-muted)]'
              }`}
            >
              <Mic className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
          <div className="grid grid-cols-2 sm:flex gap-2">
            <button
              type="submit"
              className="btn-primary-green min-h-[48px] px-6 rounded-2xl bg-[#2E7D32] hover:bg-[#256628] text-white font-semibold text-sm whitespace-nowrap cursor-pointer shadow-sm"
            >
              Search
            </button>
            <button
              type="button"
              onClick={fetchAiSuggestions}
              disabled={aiLoading}
              className="btn-tactile min-h-[48px] inline-flex items-center justify-center gap-1.5 px-4 rounded-2xl bg-[var(--f2h-primary-light)] border border-[#2E7D32]/20 text-[#2E7D32] dark:text-[#81C784] hover:border-[#2E7D32]/45 disabled:opacity-75 font-semibold text-sm whitespace-nowrap cursor-pointer"
            >
              {aiLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : (
                <Sparkles className="w-4 h-4" aria-hidden="true" />
              )}
              {aiLoading ? 'Finding ideas...' : 'AI Suggestions'}
            </button>
          </div>
        </form>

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

      {/* Full-Bleed Photographic Hero Rotating Banner */}
      {currentBanner && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 animate-fade-up stagger-1">
          <div className="relative rounded-3xl overflow-hidden shadow-lg border border-[var(--f2h-border)] min-h-[380px] sm:min-h-[430px] flex items-center">
            {/* Background real photograph with slow subtle Ken Burns motion */}
            <img
              key={heroBgSrc}
              src={heroBgSrc}
              alt="Sunlit organic family farm harvest table filled with fresh vine tomatoes, baby spinach, red apples, carrots, and glass milk bottle"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover object-center animate-ken-burns"
            />
            {/* Measured contrast scrim (>= 4.5:1 text legibility) */}
            <div className="absolute inset-0 scrim-hero" aria-hidden="true" />

            {/* Foreground editorial copy */}
            <div className="relative z-10 w-full p-6 sm:p-10 lg:p-14 flex flex-col justify-center gap-4 max-w-2xl">
              <div className="inline-flex items-center gap-2 text-sm font-semibold text-[#C8E6C9] tracking-wide">
                <Leaf className="w-4 h-4 text-[#81C784]" aria-hidden="true" />
                <span>{currentBanner.accentLabel}</span>
              </div>
              <h1 className="text-[clamp(2rem,4vw,3.1rem)] font-extrabold leading-[1.08] tracking-tight text-white">
                {currentBanner.title}
              </h1>
              <p className="text-sm sm:text-base text-white/88 max-w-xl leading-relaxed">
                {currentBanner.subtitle}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => onBrowseCategory(currentBanner.categoryFilter ?? 'All')}
                  className="btn-primary-orange min-h-[50px] inline-flex items-center gap-2 px-7 py-3 rounded-xl bg-[#FF6B1A] hover:bg-[#E55A0E] text-white font-bold text-sm cursor-pointer shadow-md"
                >
                  {currentBanner.ctaLabel}
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onBrowseCategory('Organic')}
                  className="btn-tactile min-h-[50px] px-5 py-3 rounded-xl bg-white/15 hover:bg-white/25 backdrop-blur-md text-white font-semibold text-sm border border-white/30 cursor-pointer"
                >
                  View Certified Organic
                </button>
              </div>

              {activeBanners.length > 1 && (
                <div className="flex items-center gap-2 pt-3">
                  <button
                    type="button"
                    aria-label="Previous offer banner"
                    onClick={() =>
                      setBannerIndex((i) => (i - 1 + activeBanners.length) % activeBanners.length)
                    }
                    className="btn-tactile w-9 h-9 rounded-full bg-white/18 hover:bg-white/30 backdrop-blur-md text-white border border-white/25 flex items-center justify-center cursor-pointer"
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
                          idx === bannerIndex ? 'w-7 bg-[#FF6B1A]' : 'w-2 bg-white/45 hover:bg-white/75'
                        }`}
                      />
                    ))}
                  </div>
                  <button
                    type="button"
                    aria-label="Next offer banner"
                    onClick={() => setBannerIndex((i) => (i + 1) % activeBanners.length)}
                    className="btn-tactile w-9 h-9 rounded-full bg-white/18 hover:bg-white/30 backdrop-blur-md text-white border border-white/25 flex items-center justify-center cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Interactive Category Chips */}
          <div
            className="mt-6 flex items-center gap-2.5 overflow-x-auto pb-2 no-scrollbar"
            role="navigation"
            aria-label="Browse by category"
          >
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => onBrowseCategory(cat)}
                className="btn-tactile min-h-[44px] px-5 py-2 rounded-xl bg-[var(--f2h-surface)] border border-[var(--f2h-border)] hover:border-[#2E7D32] hover:bg-[var(--f2h-primary-light)] hover:text-[#2E7D32] text-sm font-semibold text-[var(--f2h-ink)] whitespace-nowrap shrink-0 shadow-xs cursor-pointer"
              >
                {cat}
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Popular Items — 100% Real Studio Photography Cards */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 animate-fade-up stagger-2">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="text-2xl sm:text-[1.75rem] font-bold text-[var(--f2h-ink)]">
              {strings.popularItems}
            </h2>
            <p className="text-sm text-[var(--f2h-ink-muted)] mt-1 flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#FF6B1A]" aria-hidden="true" />
              <span>Morning flash deals end in</span>
              <span className="font-mono font-semibold text-[#FF6B1A] tabular-nums">
                {hours}:{mins}:{secs}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={() => onBrowseCategory('All')}
            className="btn-tactile min-h-[40px] inline-flex items-center gap-1.5 px-3 rounded-lg text-sm font-semibold text-[#2E7D32] dark:text-[#66BB6A] hover:bg-[var(--f2h-primary-light)] cursor-pointer"
          >
            View all produce
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 items-stretch">
          {popularProducts.map((product, idx) => (
            <div key={product.id} className={`h-full flex animate-fade-up stagger-${idx + 1}`}>
              <ProductCard
                product={product}
                farmer={farmerMap.get(product.farmerId)}
                region={region}
                wishlisted={wishlist.includes(product.id)}
                onToggleWishlist={onToggleWishlist}
                onAddToCart={onAddToCart}
                onOpenProduct={onOpenProduct}
                onOpenFarmer={onOpenFarmer}
                addToCartLabel={strings.addToCart}
                outOfStockLabel={strings.outOfStock}
              />
            </div>
          ))}
        </div>
      </section>

      {/* Atmospheric Full-Bleed Farmer Stories Section */}
      <section className="relative overflow-hidden py-16">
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

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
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

      {/* Organic Certified Promise — Editorial 2-Column Showcase */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 animate-fade-up">
        <div className="rounded-3xl overflow-hidden bg-[var(--f2h-surface)] border border-[var(--f2h-border)] shadow-sm grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-6 p-7 sm:p-10 lg:p-12 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#2E7D32] dark:text-[#66BB6A]">
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                <span>{strings.organicCertified}</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[var(--f2h-ink)] leading-tight">
                Picked at Dawn. Verified Pesticide-Free.
              </h2>
              <p className="text-sm sm:text-base text-[var(--f2h-ink-muted)] leading-relaxed">
                Every harvest lot carries a traceable farm date and independent NPOP residue check
                so your household receives nutrient-dense food—never cold-storage leftovers.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-4 pt-5 border-t border-[var(--f2h-border)]">
              <div>
                <div className="text-2xl font-extrabold text-[#2E7D32] dark:text-[#66BB6A] tabular-nums">
                  4.9 / 5
                </div>
                <div className="text-xs text-[var(--f2h-ink-muted)] mt-0.5">Household rating</div>
              </div>
              <div>
                <div className="text-2xl font-extrabold text-[#FF6B1A] tabular-nums">10 min</div>
                <div className="text-xs text-[var(--f2h-ink-muted)] mt-0.5">Express hub drop</div>
              </div>
              <div>
                <div className="text-2xl font-extrabold text-[var(--f2h-ink)] tabular-nums">100%</div>
                <div className="text-xs text-[var(--f2h-ink-muted)] mt-0.5">Lab-tested lots</div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onBrowseCategory('Organic')}
                className="btn-primary-green min-h-[48px] inline-flex items-center gap-2 px-6 rounded-xl bg-[#2E7D32] hover:bg-[#256628] text-white text-sm font-bold cursor-pointer"
              >
                Shop All Organic
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--f2h-ink-muted)]">
                <Truck className="w-4 h-4 text-[#FF6B1A]" aria-hidden="true" />
                Free delivery over threshold
              </span>
            </div>
          </div>

          <div className="lg:col-span-6 grid grid-cols-2 gap-2.5 bg-[var(--f2h-bg)] p-2.5">
            {[
              { key: 'tomatoes', alt: 'Heirloom Vine Tomatoes' },
              { key: 'spinach', alt: 'Fresh Baby Spinach Bunch' },
              { key: 'apples', alt: 'Shimla Honey Crisp Apples' },
              { key: 'milk', alt: 'Chilled A2 Farm Milk' },
            ].map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  const found = approvedProducts.find((p) => p.visualKey === item.key);
                  if (found) onOpenProduct(found.id);
                }}
                aria-label={`Inspect ${item.alt}`}
                className="group relative aspect-[4/3] overflow-hidden rounded-xl cursor-pointer"
              >
                <img
                  src={PRODUCT_PHOTO_MAP[item.key]}
                  alt={item.alt}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-transparent flex items-end p-3">
                  <span className="text-xs font-semibold text-white">{item.alt}</span>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Live Partner Farm Locations on Google Maps */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 animate-fade-up">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-5">
          <div>
            <h2 className="text-2xl sm:text-[1.75rem] font-bold text-[var(--f2h-ink)]">
              Explore Our Partner Farms
            </h2>
            <p className="text-sm text-[var(--f2h-ink-muted)] mt-1">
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
          heightClass="h-[360px]"
          onVisitFarm={onOpenFarmer}
        />
      </section>
    </div>
  );
}
