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

/**
 * ============================================================================
 * PICTURES SECTION: Hero & Story Background Banners
 * Stored in: /src/assets/images/
 * Used in: StorefrontHome hero/story, AuthGate login backdrop, ShopView,
 *          and FarmerProfileView banners.
 * How to edit: Replace the image file path below with any new JPG/PNG/WebP.
 * ============================================================================
 */
export const HERO_FARM_IMAGE = resolveAssetUrl('src/assets/images/hero_farm_harvest_1798386639785.jpg');
export const FARM_STORY_IMAGE = resolveAssetUrl('src/assets/images/farm_story_backdrop_1798386637250.jpg');

/**
 * ============================================================================
 * PICTURES SECTION: Product Card & Detail Photos
 * Keys match `product.visualKey` in src/data/seed.ts.
 * How to edit: Add a new key (e.g. `mangoes: resolveAssetUrl('src/assets/images/mangoes.jpg')`)
 *              to display a real photo for that product card automatically.
 * ============================================================================
 */
export const PRODUCT_PHOTO_MAP: Record<string, string> = {
  tomatoes: resolveAssetUrl('src/assets/images/prod_heirloom_tomatoes_1798386641176.jpg'),
  spinach: resolveAssetUrl('src/assets/images/prod_baby_spinach_1798386641847.jpg'),
  apples: resolveAssetUrl('src/assets/images/prod_red_apples_1798386641923.jpg'),
  milk: resolveAssetUrl('src/assets/images/prod_farm_milk_1798386640055.jpg'),
};

export function hasRealProductPhoto(visualKey: string): boolean {
  return Object.prototype.hasOwnProperty.call(PRODUCT_PHOTO_MAP, visualKey);
}

export function ProduceIllustration({
  visualKey,
  imageUrl,
  alt,
  className = 'w-full h-full',
  eager = false,
}: {
  visualKey: string;
  imageUrl?: string;
  alt: string;
  className?: string;
  eager?: boolean;
}) {
  const [imgError, setImgError] = useState(false);
  const rawPhotoUrl = (imageUrl && imageUrl.trim()) || PRODUCT_PHOTO_MAP[visualKey];
  const photoUrl = rawPhotoUrl ? resolveAssetUrl(rawPhotoUrl) : '';

  if (photoUrl && !imgError) {
    return (
      <img
        key={photoUrl}
        src={photoUrl}
        alt={alt}
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className={`${className.replace('object-contain', 'object-cover')} object-cover`}
      />
    );
  }

  return (
    <svg
      viewBox="0 0 240 180"
      role="img"
      aria-label={alt}
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <radialGradient id={`studio-light-${visualKey}`} cx="50%" cy="40%" r="65%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.65" />
          <stop offset="100%" stopColor="#1F2A24" stopOpacity="0.06" />
        </radialGradient>
        <filter id={`soft-drop-${visualKey}`} x="-15%" y="-15%" width="130%" height="140%">
          <feDropShadow dx="0" dy="6" stdDeviation="6" floodColor="#1F2A24" floodOpacity="0.14" />
        </filter>
      </defs>
      <rect width="240" height="180" fill={`url(#studio-light-${visualKey})`} />
      <ellipse cx="120" cy="148" rx="64" ry="9" fill="#1F2A24" opacity="0.1" />

      <g filter={`url(#soft-drop-${visualKey})`}>
        {visualKey === 'tomatoes' && (
          <g>
            <path d="M120 48 C116 34, 134 28, 138 40" stroke="#2E7D32" strokeWidth="4" fill="none" strokeLinecap="round" />
            <circle cx="96" cy="108" r="32" fill="#D93829" />
            <circle cx="88" cy="96" r="8" fill="#F27263" opacity="0.55" />
            <circle cx="144" cy="112" r="30" fill="#C92E20" />
            <circle cx="136" cy="100" r="7" fill="#F27263" opacity="0.45" />
            <circle cx="120" cy="94" r="34" fill="#E64233" />
            <circle cx="109" cy="81" r="10" fill="#FF897A" opacity="0.55" />
            <path d="M120 56 L114 68 L104 62 L114 72 L106 80 L118 75 L120 86 L124 75 L136 80 L127 72 L138 62 L126 68 Z" fill="#2E7D32" />
            <path d="M96 76 L92 84 L86 82 L94 87 L98 81 Z" fill="#256628" />
          </g>
        )}

        {visualKey === 'spinach' && (
          <g>
            <path d="M120 144 C118 112, 86 90, 74 52 C102 44, 126 70, 122 144 Z" fill="#2E7D32" />
            <path d="M120 144 C126 106, 152 78, 174 54 C144 40, 118 72, 118 144 Z" fill="#3B8F3F" />
            <path d="M120 144 C104 102, 108 58, 122 32 C142 54, 146 102, 120 144 Z" fill="#4CA64F" />
            <path d="M120 140 L122 44" stroke="#E8F5E9" strokeWidth="2.5" opacity="0.7" strokeLinecap="round" />
            <path d="M118 134 L82 62" stroke="#E8F5E9" strokeWidth="2" opacity="0.55" strokeLinecap="round" />
            <path d="M122 134 L164 64" stroke="#E8F5E9" strokeWidth="2" opacity="0.55" strokeLinecap="round" />
            <rect x="106" y="124" width="28" height="8" rx="4" fill="#FF6B1A" />
          </g>
        )}

        {visualKey === 'apples' && (
          <g>
            <path d="M100 66 C100 50, 108 44, 112 40" stroke="#5D4037" strokeWidth="4" strokeLinecap="round" fill="none" />
            <path d="M106 50 C122 40, 134 44, 128 58 C118 62, 110 56, 106 50 Z" fill="#2E7D32" />
            <circle cx="96" cy="108" r="32" fill="#B71C1C" />
            <circle cx="144" cy="106" r="32" fill="#C62828" />
            <circle cx="120" cy="96" r="36" fill="#D32F2F" />
            <ellipse cx="107" cy="83" rx="9" ry="14" transform="rotate(-22 107 83)" fill="#FF8A80" opacity="0.45" />
            <ellipse cx="136" cy="116" rx="18" ry="18" fill="#FBC02D" opacity="0.16" />
            <path d="M120 62 C118 46, 128 38, 134 36" stroke="#4E342E" strokeWidth="4.5" strokeLinecap="round" fill="none" />
            <path d="M126 48 C142 36, 158 42, 148 58 C136 60, 128 54, 126 48 Z" fill="#388E3C" />
          </g>
        )}

        {visualKey === 'pomegranate' && (
          <g>
            <path d="M104 48 L112 36 L120 44 L128 36 L136 48 Z" fill="#880E4F" />
            <circle cx="116" cy="98" r="44" fill="#AD1457" />
            <circle cx="102" cy="82" r="14" fill="#EC407A" opacity="0.34" />
            <circle cx="152" cy="118" r="24" fill="#F8BBD0" stroke="#AD1457" strokeWidth="4" />
            <circle cx="146" cy="112" r="4.5" fill="#C2185B" />
            <circle cx="157" cy="112" r="4.5" fill="#D81B60" />
            <circle cx="148" cy="123" r="4.5" fill="#AD1457" />
            <circle cx="158" cy="122" r="4.5" fill="#C2185B" />
            <circle cx="152" cy="117" r="4" fill="#880E4F" />
          </g>
        )}

        {visualKey === 'milk' && (
          <g>
            <rect x="88" y="34" width="64" height="16" rx="4" fill="#2E7D32" />
            <path d="M96 50 L144 50 L152 80 L152 138 C152 145, 146 150, 138 150 L102 150 C94 150, 88 145, 88 138 L88 80 Z" fill="#FFFFFF" stroke="#CFD8DC" strokeWidth="3" />
            <path d="M90 88 L150 88 L150 137 C150 143, 145 148, 138 148 L102 148 C95 148, 90 143, 90 137 Z" fill="#F4F8FB" />
            <rect x="92" y="96" width="56" height="32" rx="6" fill="#E8F5E9" />
            <text x="120" y="114" textAnchor="middle" fill="#2E7D32" fontSize="13" fontWeight="700">A2 MILK</text>
            <text x="120" y="124" textAnchor="middle" fill="#516158" fontSize="7" fontWeight="600">GLASS BOTTLE</text>
            <rect x="98" y="62" width="6" height="72" rx="3" fill="#FFFFFF" opacity="0.7" />
          </g>
        )}

        {visualKey === 'ghee' && (
          <g>
            <rect x="82" y="42" width="76" height="18" rx="6" fill="#FF6B1A" />
            <rect x="74" y="60" width="92" height="86" rx="18" fill="#F5B014" stroke="#E09B0A" strokeWidth="3" />
            <rect x="82" y="68" width="12" height="66" rx="6" fill="#FFE082" opacity="0.45" />
            <rect x="90" y="88" width="60" height="36" rx="8" fill="#FFFDF7" />
            <text x="120" y="106" textAnchor="middle" fill="#1F2A24" fontSize="12" fontWeight="700">BILONA</text>
            <text x="120" y="118" textAnchor="middle" fill="#2E7D32" fontSize="8" fontWeight="600">PURE GHEE</text>
          </g>
        )}

        {visualKey === 'honey' && (
          <g>
            <rect x="84" y="42" width="72" height="16" rx="5" fill="#6D4C41" />
            <rect x="76" y="58" width="88" height="88" rx="22" fill="#D9820B" />
            <path d="M84 74 C98 86, 142 86, 156 74 L156 124 C156 136, 146 142, 134 142 L106 142 C94 142, 84 136, 84 124 Z" fill="#F5A623" />
            <rect x="90" y="92" width="60" height="32" rx="8" fill="#FFF8E1" />
            <text x="120" y="110" textAnchor="middle" fill="#6D4C41" fontSize="11" fontWeight="700">RAW HONEY</text>
            <text x="120" y="119" textAnchor="middle" fill="#8D6E63" fontSize="7" fontWeight="600">WILD FOREST</text>
            <path d="M162 48 L184 96" stroke="#8D6E63" strokeWidth="4" strokeLinecap="round" />
            <ellipse cx="160" cy="48" rx="8" ry="12" transform="rotate(-24 160 48)" fill="#A1887F" />
          </g>
        )}

        {visualKey === 'carrots' && (
          <g>
            <path d="M78 52 L92 34 M84 54 L106 38 M80 56 L72 34" stroke="#2E7D32" strokeWidth="4" strokeLinecap="round" />
            <path d="M120 48 L128 26 M124 50 L146 34 M116 50 L104 30" stroke="#388E3C" strokeWidth="4" strokeLinecap="round" />
            <path d="M74 58 L126 144 C130 150, 122 152, 118 148 L60 72 Z" fill="#FF6B1A" />
            <path d="M114 54 L154 140 C157 147, 148 149, 143 144 L96 66 Z" fill="#F57C00" />
            <path d="M148 56 L176 138 C178 144, 170 146, 166 142 L134 66 Z" fill="#7B1FA2" />
            <line x1="78" y1="84" x2="90" y2="80" stroke="#FFB74D" strokeWidth="2.5" strokeLinecap="round" />
            <line x1="112" y1="86" x2="128" y2="82" stroke="#FFE0B2" strokeWidth="2.5" strokeLinecap="round" />
          </g>
        )}

        {visualKey === 'herbs' && (
          <g>
            <path d="M120 146 C118 104, 110 74, 88 52" stroke="#2E7D32" strokeWidth="4" strokeLinecap="round" fill="none" />
            <path d="M120 146 C122 104, 134 72, 152 48" stroke="#388E3C" strokeWidth="4" strokeLinecap="round" fill="none" />
            <ellipse cx="86" cy="64" rx="22" ry="13" transform="rotate(-35 86 64)" fill="#2E7D32" />
            <ellipse cx="110" cy="84" rx="20" ry="12" transform="rotate(-20 110 84)" fill="#43A047" />
            <ellipse cx="152" cy="58" rx="22" ry="13" transform="rotate(32 152 58)" fill="#2E7D32" />
            <ellipse cx="136" cy="86" rx="20" ry="12" transform="rotate(22 136 86)" fill="#66BB6A" />
            <ellipse cx="120" cy="54" rx="18" ry="11" transform="rotate(-8 120 54)" fill="#4CAF50" />
            <rect x="108" y="122" width="24" height="7" rx="3.5" fill="#A1887F" />
          </g>
        )}

        {visualKey === 'snacks' && (
          <g>
            <path d="M72 90 L168 90 L156 144 C154 150, 148 152, 142 152 L98 152 C92 152, 86 150, 84 144 Z" fill="#D7B899" stroke="#A68262" strokeWidth="3" />
            <circle cx="96" cy="86" r="14" fill="#FFF8E1" stroke="#E8DCC2" strokeWidth="2" />
            <circle cx="118" cy="78" r="15" fill="#FFFDF5" stroke="#E8DCC2" strokeWidth="2" />
            <circle cx="140" cy="86" r="14" fill="#FFF8E1" stroke="#E8DCC2" strokeWidth="2" />
            <circle cx="108" cy="94" r="13" fill="#FFFDF5" stroke="#E8DCC2" strokeWidth="2" />
            <circle cx="132" cy="94" r="13" fill="#FFF8E1" stroke="#E8DCC2" strokeWidth="2" />
            <circle cx="122" cy="72" r="2.5" fill="#6D4C41" />
            <circle cx="98" cy="82" r="2" fill="#6D4C41" />
            <circle cx="138" cy="84" r="2" fill="#6D4C41" />
          </g>
        )}

        {visualKey === 'beverage' && (
          <g>
            <rect x="100" y="34" width="40" height="14" rx="4" fill="#1F2A24" />
            <path d="M104 48 L136 48 L146 74 L146 140 C146 146, 141 150, 134 150 L106 150 C99 150, 94 146, 94 140 L94 74 Z" fill="#A5C93E" stroke="#6F9420" strokeWidth="3" />
            <rect x="96" y="88" width="48" height="40" rx="6" fill="#FFFFFF" />
            <text x="120" y="106" textAnchor="middle" fill="#2E7D32" fontSize="10" fontWeight="700">AMLA</text>
            <text x="120" y="118" textAnchor="middle" fill="#FF6B1A" fontSize="8" fontWeight="600">+ GINGER</text>
            <circle cx="158" cy="134" r="16" fill="#8BC34A" />
            <circle cx="153" cy="128" r="4" fill="#C5E1A5" />
          </g>
        )}

        {visualKey === 'berries' && (
          <g>
            <g fill="#4A148C">
              <circle cx="96" cy="96" r="14" />
              <circle cx="114" cy="96" r="14" />
              <circle cx="105" cy="114" r="14" />
              <circle cx="138" cy="108" r="13" />
              <circle cx="152" cy="108" r="13" />
              <circle cx="145" cy="122" r="13" />
            </g>
            <g fill="#7B1FA2" opacity="0.7">
              <circle cx="92" cy="91" r="5" />
              <circle cx="111" cy="91" r="5" />
              <circle cx="102" cy="110" r="5" />
              <circle cx="135" cy="104" r="4.5" />
            </g>
            <path d="M104 82 C96 66, 114 58, 120 74 C132 58, 148 68, 134 84" stroke="#2E7D32" strokeWidth="4" fill="none" strokeLinecap="round" />
          </g>
        )}

        {![
          'tomatoes',
          'spinach',
          'apples',
          'pomegranate',
          'milk',
          'ghee',
          'honey',
          'carrots',
          'herbs',
          'snacks',
          'beverage',
          'berries',
        ].includes(visualKey) && (
          <g>
            <circle cx="120" cy="92" r="38" fill="#2E7D32" opacity="0.18" />
            <path d="M84 96 L156 96 L146 142 L94 142 Z" fill="#8D6E63" />
            <circle cx="108" cy="86" r="16" fill="#FF6B1A" />
            <circle cx="132" cy="84" r="17" fill="#2E7D32" />
          </g>
        )}
      </g>
    </svg>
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
