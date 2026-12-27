/**
 * ============================================================================
 * SECTION: PARTNER FARMER PROFILE PAGE
 * FILE:    src/components/storefront/FarmerProfileView.tsx
 * PURPOSE: Shows farm story banner, certifications, follow toggle, farm pin map, and all products listed by that farmer.
 * IMAGES:  /src/assets/images/farm_story_backdrop_1798386637250.jpg + FarmerAvatar from ProduceVisual.tsx
 * API/ENV: Uses FarmLocationsMap (VITE_GOOGLE_MAPS_API_KEY)
 * EDIT:    Customize farmer story layout, certification chips, or follow button behavior here.
 * ============================================================================
 */
import { ArrowLeft, BadgeCheck, MapPin, ShieldCheck } from 'lucide-react';
import type { Farmer, Product, RegionConfig, UnitType } from '../../types';
import { FarmerAvatar, HeroHarvestScene } from './ProduceVisual';
import { ProductCard } from './ProductCard';
import { FarmLocationsMap } from '../maps/FarmMap';

interface FarmerProfileViewProps {
  farmer: Farmer;
  products: Product[];
  region: RegionConfig;
  followed: boolean;
  wishlist: string[];
  onToggleFollow: (farmerId: string) => void;
  onToggleWishlist: (productId: string) => void;
  onAddToCart: (product: Product, unit: UnitType, qty: number) => void;
  onOpenProduct: (id: string) => void;
  onBack: () => void;
}

export function FarmerProfileView({
  farmer,
  products,
  region,
  followed,
  wishlist,
  onToggleFollow,
  onToggleWishlist,
  onAddToCart,
  onOpenProduct,
  onBack,
}: FarmerProfileViewProps) {
  const farmProducts = products.filter(
    (p) => p.farmerId === farmer.id && p.active && p.moderationStatus === 'approved',
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-10">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--f2h-ink-muted)] hover:text-[#2E7D32] cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        Back to Marketplace
      </button>

      {/* Profile Header with Real Farm Photography */}
      <div className="rounded-3xl bg-[var(--f2h-surface)] border border-[var(--f2h-border)] overflow-hidden shadow-md grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <FarmerAvatar variant={farmer.avatarVariant} alt={farmer.ownerName} className="w-16 h-16 ring-2 ring-[#2E7D32]/20" />
                <div>
                  <div className="flex items-center gap-1.5">
                    <h1 className="text-2xl sm:text-3xl font-extrabold text-[var(--f2h-ink)]">
                      {farmer.name}
                    </h1>
                    {farmer.verified && (
                      <BadgeCheck className="w-5 h-5 text-[#2E7D32]" aria-label="Verified farm" />
                    )}
                  </div>
                  <p className="text-sm text-[var(--f2h-ink-muted)] inline-flex items-center gap-1 mt-0.5">
                    <MapPin className="w-4 h-4 text-[#2E7D32]" aria-hidden="true" />
                    {farmer.ownerName} · {farmer.location}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onToggleFollow(farmer.id)}
                className={`min-h-[44px] px-5 rounded-xl font-semibold text-sm cursor-pointer transition-all duration-200 hover:-translate-y-0.5 active:scale-95 ${
                  followed
                    ? 'bg-[var(--f2h-primary-light)] text-[#2E7D32] border border-[#2E7D32]/30 shadow-xs'
                    : 'btn-primary-green bg-[#2E7D32] text-white hover:bg-[#256628] shadow-sm'
                }`}
              >
                {followed ? 'Following Farm' : 'Follow Farm'}
              </button>
            </div>

            <p className="text-base text-[var(--f2h-ink-muted)] leading-relaxed">
              {farmer.story}
            </p>

            <div className="flex flex-wrap gap-3 text-xs font-medium text-[#2E7D32]">
              {farmer.certifications.map((cert) => (
                <span key={cert} className="inline-flex items-center gap-1.5 bg-[var(--f2h-primary-light)] px-3 py-1.5 rounded-lg">
                  <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                  {cert}
                </span>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4 pt-5 border-t border-[var(--f2h-border)] text-center sm:text-start">
            <div>
              <div className="text-xl font-extrabold text-[var(--f2h-ink)] tabular-nums">
                {farmer.rating.toFixed(1)} ★
              </div>
              <div className="text-xs text-[var(--f2h-ink-muted)]">{farmer.reviewCount} reviews</div>
            </div>
            <div>
              <div className="text-xl font-extrabold text-[var(--f2h-ink)] tabular-nums">
                {farmer.followers + (followed ? 1 : 0)}
              </div>
              <div className="text-xs text-[var(--f2h-ink-muted)]">Followers</div>
            </div>
            <div>
              <div className="text-xl font-extrabold text-[var(--f2h-ink)] tabular-nums">
                {farmer.acres} acres
              </div>
              <div className="text-xs text-[var(--f2h-ink-muted)]">Farming since {farmer.sinceYear}</div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 relative min-h-[260px] overflow-hidden">
          {/*
            PICTURE SECTION: Farmer Profile Hero Photo
            File path: /src/assets/images/farm_story_backdrop_1798386637250.jpg
            How to edit: Swap src with a farm-specific photo to customize per partner farm.
          */}
          <HeroHarvestScene
            src="/src/assets/images/farm_story_backdrop_1798386637250.jpg"
            alt={`Dawn fields at ${farmer.name}`}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent flex items-end p-5">
            <span className="text-xs font-semibold text-white/95">
              Verified partner since {farmer.sinceYear} · {farmer.distanceKm} km away
            </span>
          </div>
        </div>
      </div>

      {/* Farm Location Google Map */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-bold text-[var(--f2h-ink)] inline-flex items-center gap-2">
            <MapPin className="w-5 h-5 text-[#2E7D32]" aria-hidden="true" />
            Farm Location & Service Region
          </h2>
          <span className="text-xs text-[var(--f2h-ink-muted)]">
            {farmer.location} · PIN {farmer.pinCode}
          </span>
        </div>
        <FarmLocationsMap
          farmers={[farmer]}
          focusedFarmerId={farmer.id}
          regionCode={region.code}
          heightClass="h-[280px]"
        />
      </section>

      {/* Farm Produce Catalog */}
      <section>
        <h2 className="text-2xl font-bold text-[var(--f2h-ink)] mb-5">
          Fresh from {farmer.name} ({farmProducts.length})
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {farmProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              farmer={farmer}
              region={region}
              wishlisted={wishlist.includes(product.id)}
              onToggleWishlist={onToggleWishlist}
              onAddToCart={onAddToCart}
              onOpenProduct={onOpenProduct}
              onOpenFarmer={() => {}}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
