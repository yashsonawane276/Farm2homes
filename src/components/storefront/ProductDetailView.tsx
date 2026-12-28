/**
 * ============================================================================
 * SECTION: PRODUCT DETAIL PAGE (PDP)
 * FILE:    src/components/storefront/ProductDetailView.tsx
 * PURPOSE: Zoomable image gallery, weight selector, quantity stepper, Add to Cart / Buy Now, farmer profile card, certifications, shelf life, nutrition, reviews, and related items.
 * IMAGES:  Uses ProduceIllustration & FarmerAvatar from ProduceVisual.tsx
 * API/ENV: None
 * EDIT:    Customize nutrition rows, review form fields, or gallery layout here.
 * ============================================================================
 */
import { useState } from 'react';
import {
  ArrowLeft,
  BadgeCheck,
  Calendar,
  Heart,
  Minus,
  Plus,
  ShieldCheck,
  Truck,
  ZoomIn,
} from 'lucide-react';
import type { CartItem, Farmer, Product, RegionConfig, Review, UnitType } from '../../types';
import {
  formatMoney,
  getDiscountPercent,
  getUnitDisplayLabel,
  getUnitPriceInr,
} from '../../utils/commerce';
import { FarmerAvatar, ProduceIllustration } from './ProduceVisual';
import { ProductCard } from './ProductCard';

interface ProductDetailViewProps {
  product: Product;
  farmer?: Farmer;
  relatedProducts: Product[];
  recentlyViewedProducts?: Product[];
  farmers: Farmer[];
  reviews: Review[];
  region: RegionConfig;
  wishlisted: boolean;
  wishlist?: string[];
  cart?: CartItem[];
  onToggleWishlist: (id: string) => void;
  onAddToCart: (product: Product, unit: UnitType, qty: number) => void;
  onUpdateCartQty?: (product: Product, unit: UnitType, delta: number) => void;
  onBuyNow: (product: Product, unit: UnitType, qty: number) => void;
  onAddReview: (productId: string, rating: number, comment: string) => void;
  onOpenProduct: (id: string) => void;
  onOpenFarmer: (id: string) => void;
  onBack: () => void;
}

export function ProductDetailView({
  product,
  farmer,
  relatedProducts,
  recentlyViewedProducts = [],
  farmers,
  reviews,
  region,
  wishlisted,
  wishlist = [],
  cart,
  onToggleWishlist,
  onAddToCart,
  onUpdateCartQty,
  onBuyNow,
  onAddReview,
  onOpenProduct,
  onOpenFarmer,
  onBack,
}: ProductDetailViewProps) {
  const [unit, setUnit] = useState<UnitType>(product.baseUnit);
  const [qty, setQty] = useState(1);
  const [zoomed, setZoomed] = useState(false);
  const [galleryTab, setGalleryTab] = useState(0);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');

  const farmerMap = new Map(farmers.map((f) => [f.id, f]));
  const productReviews = reviews.filter((r) => r.productId === product.id);
  const priceInr = getUnitPriceInr(product, unit);
  const outOfStock = product.stock <= 0;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-12">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--f2h-ink-muted)] hover:text-[#2E7D32] cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        Back to Shop
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Gallery with Zoom */}
        <div className="lg:col-span-6 space-y-3">
          <div
            className="relative rounded-2xl border border-[var(--f2h-border)] overflow-hidden aspect-[4/3] flex items-center justify-center shadow-sm"
            style={{ backgroundColor: galleryTab === 2 ? '#E8F5E9' : product.bgTone }}
          >
            <ProduceIllustration
              productId={product.id}
              visualKey={product.visualKey}
              imageUrl={product.imageUrl}
              alt={`${product.name} studio view ${galleryTab + 1}`}
              eager
              className={`w-full h-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                zoomed ? 'scale-125' : galleryTab === 1 ? 'scale-110 -rotate-1' : 'scale-100'
              }`}
            />
            <button
              type="button"
              onClick={() => setZoomed((z) => !z)}
              aria-label={zoomed ? 'Zoom out image' : 'Zoom in image'}
              className="btn-tactile absolute bottom-3 end-3 min-h-[40px] px-3.5 rounded-xl bg-white/85 dark:bg-[#1a231e]/85 backdrop-blur-md text-[var(--f2h-ink)] text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm border border-[var(--f2h-border)] cursor-pointer active:scale-95"
            >
              <ZoomIn className="w-4 h-4" aria-hidden="true" />
              {zoomed ? 'Reset Zoom' : 'Zoom'}
            </button>
            {outOfStock && (
              <div className="absolute inset-0 bg-[#1F2A24]/60 backdrop-blur-[2px] flex items-center justify-center pointer-events-none">
                <span className="px-5 py-2.5 rounded-xl bg-white text-[#1F2A24] font-bold text-sm shadow-md">
                  Currently Out of Stock
                </span>
              </div>
            )}
          </div>
          <div className="grid grid-cols-3 gap-3">
            {['Front View', 'Harvest Close-Up', 'Farm Packed'].map((label, idx) => (
              <button
                key={label}
                type="button"
                onClick={() => setGalleryTab(idx)}
                className={`rounded-xl border p-2.5 text-xs font-semibold cursor-pointer transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] ${
                  galleryTab === idx
                    ? 'border-[#2E7D32] bg-[var(--f2h-primary-light)] text-[#2E7D32] shadow-xs'
                    : 'border-[var(--f2h-border)] bg-[var(--f2h-surface)] text-[var(--f2h-ink-muted)] hover:border-[#2E7D32]/40'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Right: Contiguous Purchase Module */}
        <div className="lg:col-span-6 space-y-5">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#2E7D32]">
              <span>{product.category}</span>
              <span aria-hidden="true">·</span>
              {product.organic && <span>NPOP Organic Certified</span>}
              {product.pesticideFree && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>Pesticide-Free</span>
                </>
              )}
            </div>
            <h1 className="text-3xl font-extrabold text-[var(--f2h-ink)] mt-1">{product.name}</h1>
            <p className="text-sm text-[var(--f2h-ink-muted)] mt-2 leading-relaxed">
              {product.description}
            </p>
          </div>

          <div className="flex flex-wrap items-baseline gap-3">
            <span className="text-3xl font-extrabold text-[var(--f2h-ink)] tabular-nums">
              {formatMoney(priceInr, region)}
            </span>
            <span className="text-sm text-[var(--f2h-ink-subtle)] line-through tabular-nums">
              {formatMoney(Math.round(product.mrpInr * (priceInr / product.priceInr)), region)}
            </span>
            {getDiscountPercent(product) > 0 && (
              <span className="px-2 py-0.5 rounded-lg bg-[#D86E00]/12 text-[#B85A00] dark:text-[#FFB74D] text-xs font-bold tabular-nums">
                {getDiscountPercent(product)}% OFF
              </span>
            )}
            {product.pricePerKgInr && (
              <span className="text-xs font-medium text-[#2E7D32] tabular-nums">
                ({formatMoney(product.pricePerKgInr, region)}/kg)
              </span>
            )}
          </div>

          {/* Weight/Unit Selector */}
          <div className="space-y-2">
            <span className="text-sm font-semibold text-[var(--f2h-ink)]">Select Pack Size</span>
            <div className="flex flex-wrap gap-2">
              {product.availableUnits.map((u) => (
                <button
                  key={u}
                  type="button"
                  onClick={() => setUnit(u)}
                  className={`min-h-[44px] px-4 py-2 rounded-xl border text-sm font-semibold cursor-pointer transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.97] ${
                    unit === u
                      ? 'border-[#2E7D32] bg-[var(--f2h-primary-light)] text-[#2E7D32] shadow-xs'
                      : 'border-[var(--f2h-border)] bg-[var(--f2h-surface)] text-[var(--f2h-ink)] hover:border-[#2E7D32]/40'
                  }`}
                >
                  {getUnitDisplayLabel(product.baseUnit, u)} · {formatMoney(getUnitPriceInr(product, u), region)}
                </button>
              ))}
            </div>
          </div>

          {/* Quantity stepper + CTAs */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <div className="inline-flex items-center rounded-xl border border-[var(--f2h-border)] bg-[var(--f2h-surface)] shadow-xs">
              <button
                type="button"
                aria-label="Decrease quantity"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="min-h-[48px] min-w-[44px] flex items-center justify-center hover:bg-[var(--f2h-surface-muted)] rounded-s-xl cursor-pointer transition-colors active:scale-90"
              >
                <Minus className="w-4 h-4" aria-hidden="true" />
              </button>
              <span className="w-10 text-center font-bold tabular-nums">{qty}</span>
              <button
                type="button"
                aria-label="Increase quantity"
                onClick={() => setQty((q) => Math.min(Math.max(1, product.stock), q + 1))}
                className="min-h-[48px] min-w-[44px] flex items-center justify-center hover:bg-[var(--f2h-surface-muted)] rounded-e-xl cursor-pointer transition-colors active:scale-90"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <button
              type="button"
              disabled={outOfStock}
              onClick={() => onAddToCart(product, unit, qty)}
              className={`min-h-[48px] flex-1 px-6 rounded-xl font-bold text-sm ${
                outOfStock
                  ? 'bg-[var(--f2h-surface-muted)] text-[var(--f2h-ink-subtle)] cursor-not-allowed'
                  : 'btn-primary-orange bg-[#FF6B1A] hover:bg-[#E55A0E] text-white cursor-pointer shadow-sm'
              }`}
            >
              {outOfStock ? 'Out of Stock' : 'Add to Cart'}
            </button>

            <button
              type="button"
              disabled={outOfStock}
              onClick={() => onBuyNow(product, unit, qty)}
              className={`min-h-[48px] px-5 rounded-xl font-bold text-sm ${
                outOfStock
                  ? 'bg-[var(--f2h-surface-muted)] text-[var(--f2h-ink-subtle)] cursor-not-allowed'
                  : 'btn-primary-green bg-[#2E7D32] hover:bg-[#256628] text-white cursor-pointer shadow-sm'
              }`}
            >
              Buy Now
            </button>

            <button
              type="button"
              onClick={() => onToggleWishlist(product.id)}
              aria-label="Save to wishlist"
              className="btn-tactile min-h-[48px] min-w-[48px] rounded-xl border border-[var(--f2h-border)] bg-[var(--f2h-surface)] hover:border-[#FF6B1A]/50 flex items-center justify-center cursor-pointer shadow-xs"
            >
              <Heart
                className={`w-5 h-5 transition-transform duration-200 ${wishlisted ? 'fill-[#FF6B1A] text-[#FF6B1A] scale-110' : 'text-[var(--f2h-ink-muted)]'}`}
                aria-hidden="true"
              />
            </button>
          </div>

          {/* Freshness details */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-xs text-[var(--f2h-ink-muted)]">
            <div className="rounded-xl bg-[var(--f2h-surface-muted)] p-3 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#2E7D32] shrink-0" aria-hidden="true" />
              <div>
                <div className="font-semibold text-[var(--f2h-ink)]">Harvest Date</div>
                <div className="tabular-nums">{product.harvestDate}</div>
              </div>
            </div>
            <div className="rounded-xl bg-[var(--f2h-surface-muted)] p-3 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#2E7D32] shrink-0" aria-hidden="true" />
              <div>
                <div className="font-semibold text-[var(--f2h-ink)]">Shelf Life</div>
                <div className="tabular-nums">{product.shelfLifeDays} days fresh</div>
              </div>
            </div>
            <div className="rounded-xl bg-[var(--f2h-surface-muted)] p-3 flex items-center gap-2">
              <Truck className="w-4 h-4 text-[#FF6B1A] shrink-0" aria-hidden="true" />
              <div>
                <div className="font-semibold text-[var(--f2h-ink)]">Express Hub</div>
                <div className="tabular-nums">{product.deliveryMinutes} min delivery</div>
              </div>
            </div>
          </div>

          {/* Farmer Card */}
          {farmer && (
            <div className="rounded-2xl bg-[var(--f2h-primary-light)]/70 border border-[var(--f2h-border)] p-4 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <FarmerAvatar variant={farmer.avatarVariant} alt={farmer.ownerName} />
                <div>
                  <div className="flex items-center gap-1 font-bold text-sm text-[var(--f2h-ink)]">
                    <span>{farmer.name}</span>
                    {farmer.verified && (
                      <BadgeCheck className="w-4 h-4 text-[#2E7D32]" aria-label="Verified farmer" />
                    )}
                  </div>
                  <p className="text-xs text-[var(--f2h-ink-muted)]">
                    {farmer.ownerName} · {farmer.location} · ★ {farmer.rating.toFixed(1)}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onOpenFarmer(farmer.id)}
                className="min-h-[40px] px-4 rounded-xl bg-[var(--f2h-surface)] border border-[var(--f2h-border)] text-xs font-semibold text-[#2E7D32] hover:bg-white cursor-pointer"
              >
                Visit Farm Profile
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Nutrition + Reviews */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 rounded-2xl bg-[var(--f2h-surface)] border border-[var(--f2h-border)] p-6 space-y-4">
          <h2 className="text-xl font-bold text-[var(--f2h-ink)]">Nutrition Highlights</h2>
          <dl className="divide-y divide-[var(--f2h-border)] text-sm">
            {[
              ['Energy', product.nutrition.calories],
              ['Protein', product.nutrition.protein],
              ['Carbohydrates', product.nutrition.carbs],
              ['Dietary Fiber', product.nutrition.fiber],
              ['Key Benefit', product.nutrition.vitaminHighlight],
            ].map(([label, val]) => (
              <div key={label} className="py-2.5 flex justify-between gap-4">
                <dt className="text-[var(--f2h-ink-muted)]">{label}</dt>
                <dd className="font-semibold text-[var(--f2h-ink)] tabular-nums text-end">{val}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="lg:col-span-7 rounded-2xl bg-[var(--f2h-surface)] border border-[var(--f2h-border)] p-6 space-y-5">
          <h2 className="text-xl font-bold text-[var(--f2h-ink)]">
            Customer Reviews ({productReviews.length})
          </h2>
          <div className="space-y-4">
            {productReviews.length === 0 ? (
              <p className="text-sm text-[var(--f2h-ink-muted)]">
                No reviews yet. Share your harvest experience below.
              </p>
            ) : (
              productReviews.map((rev) => (
                <div key={rev.id} className="border-b border-[var(--f2h-border)] pb-3 last:border-b-0">
                  <div className="flex items-center justify-between text-xs text-[var(--f2h-ink-muted)]">
                    <span className="font-semibold text-[var(--f2h-ink)]">{rev.author}</span>
                    <span>
                      {'★'.repeat(rev.rating)} · {rev.date}
                    </span>
                  </div>
                  <p className="text-sm text-[var(--f2h-ink-muted)] mt-1">{rev.comment}</p>
                </div>
              ))
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!reviewComment.trim()) return;
              onAddReview(product.id, reviewRating, reviewComment.trim());
              setReviewComment('');
            }}
            className="pt-4 border-t border-[var(--f2h-border)] space-y-3"
          >
            <div className="flex items-center gap-3">
              <label htmlFor="review-rating" className="text-sm font-semibold text-[var(--f2h-ink)]">
                Your Rating
              </label>
              <select
                id="review-rating"
                value={reviewRating}
                onChange={(e) => setReviewRating(Number(e.target.value))}
                className="min-h-[38px] px-3 rounded-lg bg-[var(--f2h-bg)] border border-[var(--f2h-border)] text-sm"
              >
                {[5, 4, 3, 2, 1].map((n) => (
                  <option key={n} value={n}>
                    {n} Stars
                  </option>
                ))}
              </select>
            </div>
            <textarea
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              rows={2}
              placeholder="Write a review about freshness, taste, or packaging..."
              className="w-full rounded-xl bg-[var(--f2h-bg)] border border-[var(--f2h-border)] p-3 text-sm text-[var(--f2h-ink)]"
            />
            <button
              type="submit"
              className="min-h-[42px] px-5 rounded-xl bg-[#2E7D32] text-white text-sm font-semibold hover:bg-[#256628] cursor-pointer"
            >
              Submit Review
            </button>
          </form>
        </div>
      </div>

      {/* Related Products */}
      <section>
        <h2 className="text-xl sm:text-2xl font-bold text-[var(--f2h-ink)] mb-5">Related Farm Picks</h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
          {relatedProducts.map((p) => (
            <ProductCard
              key={p.id}
              product={p}
              farmer={farmerMap.get(p.farmerId)}
              region={region}
              wishlisted={wishlist.includes(p.id)}
              cart={cart}
              onToggleWishlist={onToggleWishlist}
              onAddToCart={onAddToCart}
              onUpdateCartQty={onUpdateCartQty}
              onOpenProduct={onOpenProduct}
              onOpenFarmer={onOpenFarmer}
            />
          ))}
        </div>
      </section>

      {/* Recently Viewed Products */}
      {recentlyViewedProducts.length > 0 && (
        <section>
          <h2 className="text-xl sm:text-2xl font-bold text-[var(--f2h-ink)] mb-5">Recently Viewed</h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
            {recentlyViewedProducts.map((p) => (
              <ProductCard
                key={p.id}
                product={p}
                farmer={farmerMap.get(p.farmerId)}
                region={region}
                wishlisted={wishlist.includes(p.id)}
                cart={cart}
                onToggleWishlist={onToggleWishlist}
                onAddToCart={onAddToCart}
                onUpdateCartQty={onUpdateCartQty}
                onOpenProduct={onOpenProduct}
                onOpenFarmer={onOpenFarmer}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
