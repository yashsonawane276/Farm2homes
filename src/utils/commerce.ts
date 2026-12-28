/**
 * ============================================================================
 * SECTION: PURE COMMERCE & CART CALCULATIONS
 * FILE:    src/utils/commerce.ts
 * PURPOSE: Unit price scaling, cart subtotal/discount/delivery/tax totals, currency formatting, product filters, CSV parser, and order state rules.
 * API/ENV: Pure deterministic helpers (unit-tested in commerce.test.ts)
 * EDIT:    Change coupon codes, tax/delivery thresholds, or CSV import columns here.
 * ============================================================================
 */
import type {
  CartItem,
  Category,
  Farmer,
  OrderStatus,
  Product,
  RegionConfig,
  UnitType,
} from '../types';

export interface CouponRule {
  code: string;
  description: string;
  type: 'percent' | 'flat' | 'free_delivery';
  value: number;
  minSubtotalInr: number;
}

export const COUPON_RULES: Record<string, CouponRule> = {
  FRESH15: {
    code: 'FRESH15',
    description: '15% off on orders above ₹300',
    type: 'percent',
    value: 15,
    minSubtotalInr: 300,
  },
  FARMFREE: {
    code: 'FARMFREE',
    description: 'Free farm-direct delivery on orders above ₹200',
    type: 'free_delivery',
    value: 0,
    minSubtotalInr: 200,
  },
  ORGANIC20: {
    code: 'ORGANIC20',
    description: '₹100 off on orders above ₹500',
    type: 'flat',
    value: 100,
    minSubtotalInr: 500,
  },
};

export function getUnitMultiplier(baseUnit: UnitType, selectedUnit: UnitType): number {
  if (baseUnit === selectedUnit) return 1;
  // Weight conversions
  if (baseUnit === 'kg' && selectedUnit === 'g') return 0.5;
  if (baseUnit === 'kg' && selectedUnit === '250g') return 0.25;
  if (baseUnit === 'g' && selectedUnit === 'kg') return 2;
  if (baseUnit === 'g' && selectedUnit === '250g') return 0.5;
  if (baseUnit === '250g' && selectedUnit === 'g') return 2;
  if (baseUnit === '250g' && selectedUnit === 'kg') return 4;
  // Volume conversions
  if (baseUnit === '1L' && selectedUnit === '500ml') return 0.5;
  if (baseUnit === '500ml' && selectedUnit === '1L') return 2;
  // Count / bunch conversions
  if (baseUnit === 'bunch' && selectedUnit === 'piece') return 0.6;
  if (baseUnit === 'piece' && selectedUnit === 'bunch') return 2.5;
  if (baseUnit === 'piece' && selectedUnit === 'g') return 0.5;
  if (baseUnit === 'piece' && selectedUnit === '250g') return 0.5;
  return 1;
}

export function getUnitDisplayLabel(baseUnit: UnitType, selectedUnit: UnitType): string {
  if (selectedUnit === '250g') return '250 g';
  if (selectedUnit === 'g') return '500 g';
  if (selectedUnit === 'kg') return '1 kg';
  if (selectedUnit === '500ml') return '500 ml';
  if (selectedUnit === '1L') return '1 L';
  if (selectedUnit === 'bunch') return '1 bunch';
  if (selectedUnit === 'piece') return baseUnit === 'piece' ? '1 unit' : '1 piece';
  return `1 ${selectedUnit}`;
}

export function getUnitPriceInr(product: Product, unit: UnitType): number {
  const multiplier = getUnitMultiplier(product.baseUnit, unit);
  return Math.max(1, Math.round(product.priceInr * multiplier));
}

export function formatMoney(amountInr: number, region: RegionConfig): string {
  const converted = amountInr * region.rateFromInr;
  const formatted =
    region.code === 'IN'
      ? Math.round(converted).toLocaleString('en-IN')
      : converted.toFixed(2);
  return `${region.symbol}${formatted}`;
}

export interface CartSummary {
  subtotalInr: number;
  couponDiscountInr: number;
  coinsDiscountInr: number;
  discountInr: number;
  deliveryFeeInr: number;
  freeDeliveryProgress: number; // 0..100
  amountToFreeDeliveryInr: number;
  taxInr: number;
  totalInr: number;
  couponMessage?: string;
  couponValid: boolean;
}

export function calculateCartSummary(
  cart: CartItem[],
  products: Product[],
  region: RegionConfig,
  couponCode = '',
  coinsToUse = 0,
): CartSummary {
  const productMap = new Map(products.map((p) => [p.id, p]));
  let subtotalInr = 0;

  for (const item of cart) {
    const product = productMap.get(item.productId);
    if (!product) continue;
    subtotalInr += getUnitPriceInr(product, item.unit) * Math.max(0, item.quantity);
  }

  const normalizedCode = couponCode.trim().toUpperCase();
  let couponDiscountInr = 0;
  let waiveDelivery = false;
  let couponValid = false;
  let couponMessage: string | undefined;

  if (normalizedCode) {
    const rule = COUPON_RULES[normalizedCode];
    if (!rule) {
      couponMessage = 'Invalid coupon code. Try FRESH15, FARMFREE, or ORGANIC20.';
    } else if (subtotalInr < rule.minSubtotalInr) {
      couponMessage = `Add ${formatMoney(rule.minSubtotalInr - subtotalInr, region)} more to apply ${rule.code}.`;
    } else {
      couponValid = true;
      couponMessage = `${rule.code} applied: ${rule.description}`;
      if (rule.type === 'percent') {
        couponDiscountInr = Math.round((subtotalInr * rule.value) / 100);
      } else if (rule.type === 'flat') {
        couponDiscountInr = Math.min(rule.value, subtotalInr);
      } else if (rule.type === 'free_delivery') {
        waiveDelivery = true;
      }
    }
  }

  const maxCoinsAllowed = Math.max(0, Math.min(coinsToUse, Math.floor(subtotalInr * 0.2)));
  const coinsDiscountInr = Math.max(0, maxCoinsAllowed);
  const discountInr = Math.min(subtotalInr, couponDiscountInr + coinsDiscountInr);
  const taxableAmount = Math.max(0, subtotalInr - discountInr);

  const threshold = region.freeDeliveryThresholdInr;
  const qualifiesFreeDelivery = subtotalInr >= threshold || waiveDelivery || subtotalInr === 0;
  const deliveryFeeInr = qualifiesFreeDelivery ? 0 : region.standardDeliveryFeeInr;
  const freeDeliveryProgress =
    subtotalInr <= 0 ? 0 : Math.min(100, Math.round((subtotalInr / threshold) * 100));
  const amountToFreeDeliveryInr = Math.max(0, threshold - subtotalInr);

  const taxInr = Math.round((taxableAmount * region.taxRate) / 100);
  const totalInr = Math.max(0, taxableAmount + deliveryFeeInr + taxInr);

  return {
    subtotalInr,
    couponDiscountInr,
    coinsDiscountInr,
    discountInr,
    deliveryFeeInr,
    freeDeliveryProgress,
    amountToFreeDeliveryInr,
    taxInr,
    totalInr,
    couponMessage,
    couponValid,
  };
}

export interface ProductFilterOptions {
  query?: string;
  category?: Category | 'All';
  organicOnly?: boolean;
  maxPriceInr?: number;
  location?: string;
  maxDeliveryMinutes?: number;
  minRating?: number;
  inStockOnly?: boolean;
  sortBy?: 'popular' | 'newest' | 'price_asc' | 'price_desc' | 'rating';
}

export function matchesCategory(product: Product, category: Category | 'All'): boolean {
  if (category === 'All') return true;
  if (category === 'Organic') return product.organic;
  if (category === 'Milk & Dairy') return product.category === 'Milk & Dairy' || product.category === 'Dairy';
  if (category === 'Dairy') return product.category === 'Dairy' || product.category === 'Milk & Dairy';
  if (category === 'Organic Snacks') return product.category === 'Organic Snacks' || product.category === 'Snacks';
  if (category === 'Snacks') return product.category === 'Snacks' || product.category === 'Organic Snacks';
  if (category === 'Spices & Masalas') return product.category === 'Spices & Masalas' || product.category === 'Herbs';
  if (category === 'Honey & Natural Sweeteners') {
    return product.category === 'Honey & Natural Sweeteners' || product.category === 'Grocery';
  }
  return product.category === category;
}

export function getDiscountPercent(product: Product): number {
  if (product.discountPercent && product.discountPercent > 0) return product.discountPercent;
  if (product.mrpInr > product.priceInr && product.mrpInr > 0) {
    return Math.round(((product.mrpInr - product.priceInr) / product.mrpInr) * 100);
  }
  return 0;
}

export function filterAndSortProducts(
  products: Product[],
  farmers: Farmer[],
  options: ProductFilterOptions,
): Product[] {
  const farmerMap = new Map(farmers.map((f) => [f.id, f]));
  const q = (options.query ?? '').trim().toLowerCase();

  let list = products.filter((p) => {
    if (!p.active || p.moderationStatus !== 'approved') return false;
    if (options.category && options.category !== 'All') {
      if (!matchesCategory(p, options.category)) return false;
    }
    if (options.organicOnly && !p.organic) return false;
    if (typeof options.maxPriceInr === 'number' && p.priceInr > options.maxPriceInr) return false;
    if (options.minRating && p.rating < options.minRating) return false;
    if (options.maxDeliveryMinutes && p.deliveryMinutes > options.maxDeliveryMinutes) return false;
    if (options.inStockOnly && p.stock <= 0) return false;

    const farmer = farmerMap.get(p.farmerId);
    if (options.location && options.location !== 'All') {
      if (!farmer || !farmer.location.toLowerCase().includes(options.location.toLowerCase())) {
        return false;
      }
    }

    if (q) {
      const hay = `${p.name} ${p.category} ${p.description} ${farmer?.name ?? ''} ${farmer?.location ?? ''} ${p.organic ? 'organic' : ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }

    return true;
  });

  switch (options.sortBy) {
    case 'price_asc':
      list = [...list].sort((a, b) => a.priceInr - b.priceInr);
      break;
    case 'price_desc':
      list = [...list].sort((a, b) => b.priceInr - a.priceInr);
      break;
    case 'rating':
      list = [...list].sort((a, b) => b.rating - a.rating);
      break;
    case 'newest':
      list = [...list].sort((a, b) => b.harvestDate.localeCompare(a.harvestDate));
      break;
    case 'popular':
    default:
      list = [...list].sort(
        (a, b) =>
          (b.popular ? 1 : 0) - (a.popular ? 1 : 0) || b.reviewCount - a.reviewCount,
      );
      break;
  }

  return list;
}

const VALID_CATEGORIES = new Set<Category>([
  'Fruits',
  'Vegetables',
  'Milk & Dairy',
  'Organic Grains & Pulses',
  'Dry Fruits & Nuts',
  'Organic Oils',
  'Honey & Natural Sweeteners',
  'Spices & Masalas',
  'Healthy Breakfast',
  'Organic Snacks',
  'Beverages',
  'Natural & Daily Essentials',
  'Dairy',
  'Grocery',
  'Organic',
  'Herbs',
  'Snacks',
]);

const VALID_UNITS = new Set<UnitType>(['250g', 'g', 'kg', '500ml', '1L', 'piece', 'bunch']);

export interface CsvParseResult {
  products: Array<{
    name: string;
    category: Category;
    priceInr: number;
    baseUnit: UnitType;
    stock: number;
    organic: boolean;
    description: string;
  }>;
  errors: string[];
}

export function parseProductCsv(csvText: string): CsvParseResult {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) {
    return { products: [], errors: ['CSV content is empty.'] };
  }

  const startIdx = lines[0].toLowerCase().includes('name') ? 1 : 0;
  const products: CsvParseResult['products'] = [];
  const errors: string[] = [];

  for (let i = startIdx; i < lines.length; i++) {
    const cols = lines[i].split(',').map((c) => c.trim());
    if (cols.length < 5) {
      errors.push(`Row ${i + 1}: expected at least 5 columns (name, category, price, unit, stock).`);
      continue;
    }
    const [name, categoryRaw, priceRaw, unitRaw, stockRaw, organicRaw = 'false', descRaw = ''] = cols;
    if (!name) {
      errors.push(`Row ${i + 1}: product name is required.`);
      continue;
    }
    const category = VALID_CATEGORIES.has(categoryRaw as Category)
      ? (categoryRaw as Category)
      : 'Vegetables';
    const priceInr = Number(priceRaw);
    if (!Number.isFinite(priceInr) || priceInr <= 0) {
      errors.push(`Row ${i + 1}: invalid price "${priceRaw}".`);
      continue;
    }
    const baseUnit = VALID_UNITS.has(unitRaw as UnitType) ? (unitRaw as UnitType) : 'kg';
    const stock = Math.max(0, Math.floor(Number(stockRaw)));
    if (!Number.isFinite(stock)) {
      errors.push(`Row ${i + 1}: invalid stock "${stockRaw}".`);
      continue;
    }
    const organic = ['true', 'yes', '1', 'organic'].includes(organicRaw.toLowerCase());
    products.push({
      name,
      category,
      priceInr,
      baseUnit,
      stock,
      organic,
      description: descRaw || `Fresh farm-harvested ${name.toLowerCase()} delivered directly.`,
    });
  }

  return { products, errors };
}

export function getNextOrderStatus(status: OrderStatus): OrderStatus {
  switch (status) {
    case 'placed':
      return 'packed';
    case 'packed':
      return 'out_for_delivery';
    case 'out_for_delivery':
      return 'delivered';
    default:
      return status;
  }
}

export function canCancelOrder(status: OrderStatus): boolean {
  return status === 'placed' || status === 'packed';
}
