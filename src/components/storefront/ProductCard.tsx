/**
 * ============================================================================
 * SECTION: REUSABLE PRODUCT CARD
 * FILE:    src/components/storefront/ProductCard.tsx
 * PURPOSE: Premium grocery product card with studio image, discount badge, organic/delivery metadata, pack-size variants, MRP & selling price, wishlist heart, Add to Cart, and live quantity stepper.
 * IMAGES:  Uses ProduceIllustration from ProduceVisual.tsx
 * API/ENV: None
 * EDIT:    Adjust card badges, variant chips, or stepper styling here.
 * ============================================================================
 */
import { useState } from 'react';
import { BadgeCheck, Check, Clock, Heart, Minus, Plus } from 'lucide-react';
import type { CartItem, Farmer, Product, RegionConfig, UnitType } from '../../types';
import {
  formatMoney,
  getDiscountPercent,
  getUnitDisplayLabel,
  getUnitPriceInr,
} from '../../utils/commerce';
import { ProduceIllustration } from './ProduceVisual';

export function ProductCard({
  product,
  farmer,
  region,
  wishlisted,
  cart,
  onToggleWishlist,
  onAddToCart,
  onUpdateCartQty,
  onOpenProduct,
  onOpenFarmer,
  layout = 'grid',
  addToCartLabel = 'Add',
  outOfStockLabel = 'Out of Stock',
}: {
  product: Product;
  farmer?: Farmer;
  region: RegionConfig;
  wishlisted: boolean;
  cart?: CartItem[];
  onToggleWishlist: (productId: string) => void;
  onAddToCart: (product: Product, unit: UnitType, quantity: number) => void;
  onUpdateCartQty?: (product: Product, unit: UnitType, delta: number) => void;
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
  const baseScale = product.priceInr > 0 ? priceInr / product.priceInr : 1;
  const scaledMrpInr = Math.max(priceInr, Math.round(product.mrpInr * baseScale));
  const discountPct = getDiscountPercent(product);
  const outOfStock = product.stock <= 0;

  const qtyInCart =
    cart?.find((c) => c.productId === product.id && c.unit === selectedUnit)?.quantity ?? 0;

  const handleAdd = () => {
    onAddToCart(product, selectedUnit, 1);
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 900);
  };

  const handleWishlist = () => {
    onToggleWishlist(product.id);
    setHeartPop(true);
    setTimeout(() => setHeartPop(false), 380);
  };

  return (
    <article
      className={`group card-elevate w-full h-full rounded-2xl bg-[var(--f2h-surface)] border border-[var(--f2h-border)] flex ${
        layout === 'list' ? 'flex-col sm:flex-row gap-4 p-3.5 sm:p-4' : 'flex-col p-2.5 sm:p-3.5'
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
            productId={product.id}
            visualKey={product.visualKey}
            imageUrl={product.imageUrl}
            alt={`${product.name} from ${farmer?.name ?? 'local farm'}`}
            className="w-full h-full object-cover group-hover:scale-[1.06] transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
          />
        </button>

        {/* Out of stock overlay or single discount badge */}
        {outOfStock ? (
          <div className="absolute inset-0 bg-[#1F2A24]/60 backdrop-blur-[2px] flex items-center justify-center">
            <span className="px-3 py-1.5 rounded-lg bg-white text-[#1F2A24] text-xs font-bold shadow-sm">
              {outOfStockLabel}
            </span>
          </div>
        ) : discountPct > 0 ? (
          <span className="absolute top-2 start-2 px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-lg bg-[#D86E00] text-white text-[10px] sm:text-xs font-bold tabular-nums shadow-sm">
            {discountPct}% OFF
          </span>
        ) : null}

        <button
          type="button"
          onClick={handleWishlist}
          aria-label={
            wishlisted ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`
          }
          className={`btn-tactile absolute top-2 end-2 w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white/90 dark:bg-[#1a231e]/90 backdrop-blur-sm text-[#1F2A24] flex items-center justify-center shadow-sm cursor-pointer ${
            heartPop ? 'animate-heart-pop' : ''
          }`}
        >
          <Heart
            className={`w-4 h-4 transition-colors ${
              wishlisted ? 'fill-[#FF8F00] text-[#FF8F00]' : 'text-[#516158] dark:text-[#DCE5DD]'
            }`}
            aria-hidden="true"
          />
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 flex flex-col justify-between gap-2 pt-2.5 sm:pt-3">
        <div>
          {/* Unboxed quiet metadata line */}
          <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[10px] sm:text-xs text-[var(--f2h-ink-muted)]">
            <span className="font-semibold text-[#2E7D32] dark:text-[#66BB6A]">
              {product.organic ? 'Organic' : product.category}
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-0.5 tabular-nums">
              <Clock className="w-3 h-3 shrink-0" aria-hidden="true" />
              {product.deliveryMinutes}m
            </span>
            <span className="hidden sm:inline" aria-hidden="true">·</span>
            <span className="hidden sm:inline tabular-nums">★ {product.rating.toFixed(1)}</span>
          </div>

          <h3 className="text-[13px] sm:text-[15px] font-bold text-[var(--f2h-ink)] mt-1 leading-snug line-clamp-2">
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
              className="hidden sm:inline-flex items-center gap-1 text-xs text-[var(--f2h-ink-muted)] hover:text-[#2E7D32] dark:hover:text-[#66BB6A] mt-0.5 cursor-pointer transition-colors max-w-full"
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

        <div className="space-y-2 pt-1">
          {/* Pack-size / weight selector */}
          {product.availableUnits.length > 1 ? (
            <div
              className="flex flex-wrap items-center gap-1"
              role="group"
              aria-label={`Select pack size for ${product.name}`}
            >
              {product.availableUnits.map((unit) => (
                <button
                  key={unit}
                  type="button"
                  onClick={() => setSelectedUnit(unit)}
                  className={`btn-tactile min-h-[26px] sm:min-h-[28px] px-1.5 sm:px-2 py-0.5 rounded-lg text-[10px] sm:text-xs font-medium cursor-pointer ${
                    selectedUnit === unit
                      ? 'bg-[var(--f2h-primary-light)] text-[#2E7D32] dark:text-[#81C784] font-semibold ring-1 ring-[#2E7D32]/30'
                      : 'bg-[var(--f2h-surface-muted)] text-[var(--f2h-ink-muted)] hover:text-[var(--f2h-ink)]'
                  }`}
                >
                  {getUnitDisplayLabel(product.baseUnit, unit)}
                </button>
              ))}
            </div>
          ) : (
            <div className="text-[11px] sm:text-xs text-[var(--f2h-ink-subtle)] font-medium">
              {product.unitLabel || getUnitDisplayLabel(product.baseUnit, selectedUnit)}
            </div>
          )}

          {/* Price + Add / Live Quantity Stepper */}
          <div className="flex items-end justify-between gap-1.5 sm:gap-2 pt-0.5">
            <div className="min-w-0">
              <div className="flex items-baseline gap-1.5 flex-wrap">
                <span className="text-sm sm:text-lg font-extrabold text-[var(--f2h-ink)] tabular-nums leading-tight">
                  {formatMoney(priceInr, region)}
                </span>
                {scaledMrpInr > priceInr && (
                  <span className="text-[10px] sm:text-xs text-[var(--f2h-ink-subtle)] line-through tabular-nums">
                    {formatMoney(scaledMrpInr, region)}
                  </span>
                )}
              </div>
              <div className="hidden sm:block text-[11px] text-[var(--f2h-ink-subtle)] tabular-nums truncate">
                {getUnitDisplayLabel(product.baseUnit, selectedUnit)}
                {product.pricePerKgInr ? ` · ${formatMoney(product.pricePerKgInr, region)}/kg` : ''}
              </div>
            </div>

            {outOfStock ? (
              <button
                type="button"
                disabled
                className="min-h-[36px] sm:min-h-[40px] px-2.5 sm:px-3.5 rounded-xl bg-[var(--f2h-surface-muted)] text-[var(--f2h-ink-subtle)] text-[11px] sm:text-xs font-semibold whitespace-nowrap cursor-not-allowed"
              >
                {outOfStockLabel}
              </button>
            ) : qtyInCart > 0 && onUpdateCartQty ? (
              <div
                className="inline-flex items-center rounded-xl bg-[#2E7D32] text-white shadow-sm overflow-hidden shrink-0"
                role="group"
                aria-label={`Quantity in cart for ${product.name}`}
              >
                <button
                  type="button"
                  onClick={() => onUpdateCartQty(product, selectedUnit, -1)}
                  aria-label={`Decrease quantity of ${product.name}`}
                  className="min-h-[34px] sm:min-h-[38px] min-w-[28px] sm:min-w-[32px] flex items-center justify-center hover:bg-[#256628] transition-colors cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
                <span className="min-w-[20px] sm:min-w-[24px] text-center text-xs sm:text-sm font-bold tabular-nums">
                  {qtyInCart}
                </span>
                <button
                  type="button"
                  disabled={qtyInCart >= product.stock}
                  onClick={() => onUpdateCartQty(product, selectedUnit, 1)}
                  aria-label={`Increase quantity of ${product.name}`}
                  className="min-h-[34px] sm:min-h-[38px] min-w-[28px] sm:min-w-[32px] flex items-center justify-center hover:bg-[#256628] disabled:opacity-45 transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleAdd}
                className={`min-h-[34px] sm:min-h-[38px] inline-flex items-center justify-center gap-1 px-2.5 sm:px-3.5 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  justAdded
                    ? 'bg-[#256628] text-white'
                    : 'bg-[#2E7D32] hover:bg-[#256628] text-white shadow-sm'
                }`}
                aria-label={`Add ${product.name} to cart`}
              >
                {justAdded ? (
                  <Check className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />
                ) : (
                  <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />
                )}
                <span>{justAdded ? 'Added' : addToCartLabel === 'Add to Cart' ? 'Add' : addToCartLabel}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
