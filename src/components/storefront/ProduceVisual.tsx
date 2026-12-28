/**
 * ============================================================================
 * SECTION: CENTRALIZED PRODUCE & HERO IMAGE REGISTRY
 * FILE:    src/components/storefront/ProduceVisual.tsx
 * PURPOSE: Maps produce IDs/categories to high-resolution farm & product photos plus farmer avatar helper components.
 * IMAGES:  /src/assets/images/hero_farm_harvest_1798386639785.jpg | farm_story_backdrop_1798386637250.jpg | prod_heirloom_tomatoes_1798386641176.jpg | prod_baby_spinach_1798386641847.jpg | prod_red_apples_1798386641923.jpg | prod_farm_milk_1798386640055.jpg
 * EDIT:    Swap or add new product/banner photo URLs right at the top of this file.
 * ============================================================================
 */
import { useState } from 'react';
import type { Farmer } from '../../types';
import { resolveAssetUrl } from '../../utils/assetUrl';
import {
  CATEGORY_IMAGE_MAP,
  COLLECTION_IMAGE_MAP,
  PRODUCT_IMAGE_MAP,
  PROMO_IMAGE_MAP,
  REALISTIC_FALLBACK_IMAGE,
} from '../../data/imageCatalog';

import heroFarmHarvestImg from '../../assets/images/hero_farm_harvest_1798386639785.jpg';
import farmStoryBackdropImg from '../../assets/images/farm_story_backdrop_1798386637250.jpg';

/**
 * ============================================================================
 * PICTURES SECTION: Hero & Story Background Banners
 * Stored in: /src/assets/images/
 * Bundled via static ES imports so Vite hashes and serves them on dev, Render,
 * Vercel, and GitHub Pages (/Farm2homes/).
 * ============================================================================
 */
export const HERO_FARM_IMAGE = heroFarmHarvestImg;
export const FARM_STORY_IMAGE = farmStoryBackdropImg;

/**
 * ============================================================================
 * PICTURES SECTION: Centralized Real Photography Map
 * Maps product IDs (and legacy visualKeys when needed) to verified real photos
 * from src/data/imageCatalog.ts — zero cartoon/SVG illustrations.
 * ============================================================================
 */
export const PRODUCT_PHOTO_MAP: Record<string, string> = {
  ...PRODUCT_IMAGE_MAP,
  tomatoes: PRODUCT_IMAGE_MAP.p1,
  spinach: PRODUCT_IMAGE_MAP.p2,
  apples: PRODUCT_IMAGE_MAP.p3,
  pomegranate: PRODUCT_IMAGE_MAP.p4,
  milk: PRODUCT_IMAGE_MAP.p5,
  ghee: PRODUCT_IMAGE_MAP.p6,
  honey: PRODUCT_IMAGE_MAP.p7,
  carrots: PRODUCT_IMAGE_MAP.p8,
  herbs: PRODUCT_IMAGE_MAP.p9,
  snacks: PRODUCT_IMAGE_MAP.p10,
  beverage: PRODUCT_IMAGE_MAP.p11,
  berries: PRODUCT_IMAGE_MAP.p12,
  bananas: PRODUCT_IMAGE_MAP.p13,
  mangoes: PRODUCT_IMAGE_MAP.p14,
  oranges: PRODUCT_IMAGE_MAP.p15,
  broccoli: PRODUCT_IMAGE_MAP.p16,
  onions: PRODUCT_IMAGE_MAP.p17,
  potatoes: PRODUCT_IMAGE_MAP.p18,
  curd: PRODUCT_IMAGE_MAP.p19,
  paneer: PRODUCT_IMAGE_MAP.p20,
  grains_photo: PRODUCT_IMAGE_MAP.p21,
  dal: PRODUCT_IMAGE_MAP.p22,
  atta: PRODUCT_IMAGE_MAP.p23,
  dry_fruits_photo: PRODUCT_IMAGE_MAP.p24,
  dates: PRODUCT_IMAGE_MAP.p25,
  oils_photo: PRODUCT_IMAGE_MAP.p26,
  oil_mustard: PRODUCT_IMAGE_MAP.p27,
  honey_photo: PRODUCT_IMAGE_MAP.p28,
  jaggery: PRODUCT_IMAGE_MAP.p29,
  spices_photo: PRODUCT_IMAGE_MAP.p30,
  garam_masala: PRODUCT_IMAGE_MAP.p31,
  breakfast_photo: PRODUCT_IMAGE_MAP.p32,
  bread: PRODUCT_IMAGE_MAP.p33,
  chips: PRODUCT_IMAGE_MAP.p34,
  coconut_water: PRODUCT_IMAGE_MAP.p35,
  green_tea: PRODUCT_IMAGE_MAP.p36,
  soap: PRODUCT_IMAGE_MAP.p37,
  cleaner: PRODUCT_IMAGE_MAP.p38,
};

export { CATEGORY_IMAGE_MAP, COLLECTION_IMAGE_MAP, PRODUCT_IMAGE_MAP, PROMO_IMAGE_MAP };

export function hasRealProductPhoto(visualKeyOrId: string): boolean {
  return (
    Object.prototype.hasOwnProperty.call(PRODUCT_IMAGE_MAP, visualKeyOrId) ||
    Object.prototype.hasOwnProperty.call(PRODUCT_PHOTO_MAP, visualKeyOrId)
  );
}

export function ProduceIllustration({
  productId,
  visualKey,
  imageUrl,
  alt,
  className = 'w-full h-full',
  eager = false,
}: {
  productId?: string;
  visualKey: string;
  imageUrl?: string;
  alt: string;
  className?: string;
  eager?: boolean;
}) {
  const [fallbackLevel, setFallbackLevel] = useState<0 | 1 | 2>(0);

  // Explicit farmer/admin upload wins; otherwise resolve uniquely by productId, then legacy visualKey.
  const primaryRaw =
    (imageUrl && imageUrl.trim()) ||
    (productId && PRODUCT_IMAGE_MAP[productId]) ||
    PRODUCT_PHOTO_MAP[visualKey] ||
    REALISTIC_FALLBACK_IMAGE;

  const primaryUrl = resolveAssetUrl(primaryRaw);
  const currentUrl =
    fallbackLevel === 0 ? primaryUrl : fallbackLevel === 1 ? REALISTIC_FALLBACK_IMAGE : '';

  if (currentUrl) {
    return (
      <img
        key={currentUrl}
        src={currentUrl}
        alt={alt}
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => setFallbackLevel((prev) => (prev === 0 && primaryUrl !== REALISTIC_FALLBACK_IMAGE ? 1 : 2))}
        className={`${className.replace('object-contain', 'object-cover')} object-cover`}
      />
    );
  }

  return (
    <div
      role="img"
      aria-label={alt}
      className={`${className} bg-[#EEF4EE] dark:bg-[#1C261E] flex items-center justify-center p-3 text-center`}
    >
      <span className="text-xs font-medium text-[#2E7D32] dark:text-[#81C784] line-clamp-2">
        {alt}
      </span>
    </div>
  );
}

export function FarmerAvatar({
  variant,
  alt,
  className = 'w-14 h-14',
}: {
  variant: Farmer['avatarVariant'];
  alt: string;
  className?: string;
}) {
  const palette: Record<Farmer['avatarVariant'], { bg: string; shirt: string; hat: string; skin: string }> = {
    'farmer-a': { bg: '#E8F5E9', shirt: '#2E7D32', hat: '#D4A359', skin: '#B87A52' },
    'farmer-b': { bg: '#FFF3EB', shirt: '#FF6B1A', hat: '#C79248', skin: '#B0724B' },
    'farmer-c': { bg: '#ECF3F9', shirt: '#1565C0', hat: '#D9B16A', skin: '#C48A62' },
    'farmer-d': { bg: '#F2F6EA', shirt: '#558B2F', hat: '#C99853', skin: '#A66B44' },
    'farmer-e': { bg: '#F4F1EC', shirt: '#6D4C41', hat: '#D8B170', skin: '#B97E56' },
  };
  const p = palette[variant] ?? palette['farmer-a'];

  return (
    <svg viewBox="0 0 80 80" role="img" aria-label={alt} className={`${className} rounded-full shrink-0`}>
      <rect width="80" height="80" rx="40" fill={p.bg} />
      <path d="M16 80 C18 58, 62 58, 64 80 Z" fill={p.shirt} />
      <circle cx="40" cy="40" r="14" fill={p.skin} />
      <ellipse cx="40" cy="28" rx="22" ry="6" fill={p.hat} />
      <path d="M26 28 C27 14, 53 14, 54 28 Z" fill={p.hat} />
      <circle cx="35" cy="40" r="1.8" fill="#1F2A24" />
      <circle cx="45" cy="40" r="1.8" fill="#1F2A24" />
      <path d="M35 46 Q40 50 45 46" stroke="#1F2A24" strokeWidth="2" fill="none" strokeLinecap="round" />
    </svg>
  );
}

export function HeroHarvestScene({
  alt,
  src = HERO_FARM_IMAGE,
  className = 'w-full h-full object-cover rounded-2xl',
}: {
  alt: string;
  src?: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`${className} bg-gradient-to-br from-[#2E7D32] to-[#1B4D1E] flex items-center justify-center text-white/90 text-sm font-semibold`}
      >
        Fresh Harvest Direct from Local Farms
      </div>
    );
  }

  return (
    <img
      src={resolveAssetUrl(src)}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
