/**
 * ============================================================================
 * SECTION: REUSABLE PRODUCT CARD
 * FILE:    src/components/storefront/ProductCard.tsx
 * PURPOSE: Displays product image, discount badge, organic/delivery metadata, unit selector, price per unit/kg, wishlist toggle, and instant Add to Cart feedback.
 * IMAGES:  Uses ProduceIllustration from ProduceVisual.tsx
 * API/ENV: None
 * EDIT:    Adjust card badges, unit button styles, or out-of-stock overlay here.
 * ============================================================================
 */
import { useState } from 'react';
import { BadgeCheck, Check, Clock, Heart, Plus } from 'lucide-react';
import type { Farmer, Product, RegionConfig, UnitType } from '../../types';
import { formatMoney, getUnitDisplayLabel, getUnitPriceInr } from '../../utils/commerce';
import { ProduceIllustration } from './ProduceVisual';

export function ProductCard({
  product,
  farmer,
  region,
  wishlisted,
  onToggleWishlist,
  onAddToCart,
  onOpenProduct,
  onOpenFarmer,
  layout = 'grid',
  addToCartLabel = 'Add to Cart',
  outOfStockLabel = 'Out of Stock',
}: {
  product: Product;
  farmer?: Farmer;
  region: RegionConfig;
  wishlisted: boolean;
  onToggleWishlist: (productId: string) => void;
  onAddToCart: (product: Product, unit: UnitType, quantity: number) => void;
  onOpenProduct: (productId: string) => void;
  onOpenFarmer: (farmerId: string) => void;
  layout?: 'grid' | 'list';
  addToCartLabel?: string;
  outOfStockLabel?: string;
}) {
  const [selectedUnit, setSelectedUnit] = useState<UnitType>(product.baseUnit);
  const [justAdded, setJustAdded] = useState(false);
  const [heartPop, setHeartPop] = useState(false);
  const priceInr = getUnitPriceInr(product, selectedUnit);
  const outOfStock = product.stock <= 0;

  const handleAdd = () => {
    onAddToCart(product, selectedUnit, 1);
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 950);
  };

  const handleWishlist = () => {
    onToggleWishlist(product.id);
    setHeartPop(true);
    setTimeout(() => setHeartPop(false), 380);
  };

  return (
    <article
      className={`group card-elevate w-full h-full rounded-2xl bg-[var(--f2h-surface)] border border-[var(--f2h-border)] flex ${
        layout === 'list' ? 'flex-col sm:flex-row gap-4 p-4' : 'flex-col p-3.5'
      }`}
    >
      {/* Artwork / Studio Photo slot */}
      <div
        className={`relative rounded-xl overflow-hidden shrink-0 ${
          layout === 'list' ? 'w-full sm:w-56 aspect-[4/3]' : 'w-full aspect-[4/3]'
        }`}
        style={{ backgroundColor: product.bgTone }}
      >
        <button
          type="button"
          onClick={() => onOpenProduct(product.id)}
          className="w-full h-full block cursor-pointer focus-visible:outline-2"
          aria-label={`View details for ${product.name}`}
        >
          <ProduceIllustration
            visualKey={product.visualKey}
            imageUrl={product.imageUrl}
            alt={`${product.name} from ${farmer?.name ?? 'local farm'}`}
            className="w-full h-full object-cover group-hover:scale-[1.06] transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
          />
        </button>

        {/* Minimal corner indicator: Out of stock or single deal tag */}
        {outOfStock ? (
          <div className="absolute inset-0 bg-[#1F2A24]/60 backdrop-blur-[2px] flex items-center justify-center">
            <span className="px-3.5 py-1.5 rounded-lg bg-white text-[#1F2A24] text-xs font-bold shadow-sm">
              {outOfStockLabel}
            </span>
          </div>
        ) : product.flashDeal && product.discountPercent ? (
          <span className="absolute top-2.5 start-2.5 px-2.5 py-1 rounded-lg bg-[#FF6B1A] text-white text-xs font-bold tabular-nums shadow-sm">
            {product.discountPercent}% off
          </span>
        ) : null}

        <button
          type="button"
          onClick={handleWishlist}
          aria-label={
            wishlisted ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`
          }
          className={`btn-tactile absolute top-2.5 end-2.5 w-9 h-9 rounded-full glass-surface text-[#1F2A24] flex items-center justify-center shadow-sm cursor-pointer ${
            heartPop ? 'animate-heart-pop' : ''
          }`}
        >
          <Heart
            className={`w-4 h-4 transition-colors ${
              wishlisted ? 'fill-[#FF6B1A] text-[#FF6B1A]' : 'text-[#516158] dark:text-[#DCE5DD]'
            }`}
            aria-hidden="true"
          />
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 flex flex-col justify-between gap-2.5 pt-3 sm:pt-0">
        <div>
          {/* Unboxed quiet metadata line */}
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[var(--f2h-ink-muted)] mt-1">
            <span className="font-semibold text-[#2E7D32] dark:text-[#66BB6A]">
              {product.organic ? 'Organic' : product.category}
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 tabular-nums">
              <Clock className="w-3.5 h-3.5" aria-hidden="true" />
              {product.deliveryMinutes} min
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">★ {product.rating.toFixed(1)}</span>
          </div>

          <h3 className="text-base font-bold text-[var(--f2h-ink)] mt-1 leading-snug">
            <button
              type="button"
              onClick={() => onOpenProduct(product.id)}
              className="text-start hover:text-[#2E7D32] dark:hover:text-[#66BB6A] transition-colors cursor-pointer"
            >
              {product.name}
            </button>
          </h3>

          {farmer && (
            <button
              type="button"
              onClick={() => onOpenFarmer(farmer.id)}
              className="inline-flex items-center gap-1 text-xs text-[var(--f2h-ink-muted)] hover:text-[#2E7D32] dark:hover:text-[#66BB6A] mt-0.5 cursor-pointer transition-colors"
            >
              <span className="truncate">{farmer.name}</span>
              {farmer.verified && (
                <BadgeCheck className="w-3.5 h-3.5 text-[#2E7D32] shrink-0" aria-label="Verified farmer" />
              )}
            </button>
          )}

          {layout === 'list' && (
            <p className="text-sm text-[var(--f2h-ink-muted)] mt-2 line-clamp-2">
              {product.description}
            </p>
          )}
        </div>

        <div className="space-y-2.5 pt-1">
          {/* Interactive unit toggle (kg, g, piece, bunch) */}
          {product.availableUnits.length > 1 && (
            <div className="flex flex-wrap items-center gap-1" role="group" aria-label={`Select unit for ${product.name}`}>
              {product.availableUnits.map((unit) => (
                <button
                  key={unit}
                  type="button"
                  onClick={() => setSelectedUnit(unit)}
                  className={`btn-tactile min-h-[30px] px-2.5 py-0.5 rounded-lg text-xs font-medium cursor-pointer ${
                    selectedUnit === unit
                      ? 'bg-[var(--f2h-primary-light)] text-[#2E7D32] dark:text-[#81C784] font-semibold ring-1 ring-[#2E7D32]/25'
                      : 'bg-[var(--f2h-surface-muted)] text-[var(--f2h-ink-muted)] hover:text-[var(--f2h-ink)]'
                  }`}
                >
                  {getUnitDisplayLabel(product.baseUnit, unit)}
                </button>
              ))}
            </div>
          )}

          {/* Price row + CTA */}
          <div className="flex items-end justify-between gap-2 pt-1">
            <div>
              <div className="text-lg font-extrabold text-[var(--f2h-ink)] tabular-nums leading-tight">
                {formatMoney(priceInr, region)}
              </div>
              <div className="text-xs text-[var(--f2h-ink-subtle)] tabular-nums">
                {getUnitDisplayLabel(product.baseUnit, selectedUnit)}
                {product.pricePerKgInr ? ` · ${formatMoney(product.pricePerKgInr, region)}/kg` : ''}
              </div>
            </div>

            <button
              type="button"
              disabled={outOfStock}
              onClick={handleAdd}
              className={`min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold whitespace-nowrap ${
                outOfStock
                  ? 'bg-[var(--f2h-surface-muted)] text-[var(--f2h-ink-subtle)] cursor-not-allowed'
                  : justAdded
                    ? 'btn-primary-green bg-[#2E7D32] text-white cursor-pointer'
                    : 'btn-primary-orange bg-[#FF6B1A] hover:bg-[#E55A0E] text-white cursor-pointer'
              }`}
              aria-label={outOfStock ? `${product.name} out of stock` : `Add ${product.name} to cart`}
            >
              {outOfStock ? null : justAdded ? (
                <Check className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Plus className="w-4 h-4" aria-hidden="true" />
              )}
              {outOfStock ? outOfStockLabel : justAdded ? 'Added' : addToCartLabel}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
