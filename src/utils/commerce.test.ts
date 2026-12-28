/**
 * ============================================================================
 * SECTION: COMMERCE UNIT TESTS (NODE:TEST)
 * FILE:    src/utils/commerce.test.ts
 * PURPOSE: Automated tests verifying pricing math, free-delivery thresholds, coupons, sorting, CSV parsing, and order cancellation rules.
 * API/ENV: Run via: npx --yes tsx --test src/utils/commerce.test.ts
 * EDIT:    Add matching assertions whenever editing business rules in commerce.ts.
 * ============================================================================
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateCartSummary,
  canCancelOrder,
  filterAndSortProducts,
  formatMoney,
  getNextOrderStatus,
  getUnitPriceInr,
  parseProductCsv,
} from './commerce';
import type { Farmer, Product, RegionConfig } from '../types';

const regionIN: RegionConfig = {
  code: 'IN',
  label: 'India (INR)',
  currency: 'INR',
  symbol: '₹',
  rateFromInr: 1,
  taxRate: 5,
  freeDeliveryThresholdInr: 500,
  standardDeliveryFeeInr: 40,
};

const regionUS: RegionConfig = {
  code: 'US',
  label: 'United States (USD)',
  currency: 'USD',
  symbol: '$',
  rateFromInr: 0.012,
  taxRate: 8,
  freeDeliveryThresholdInr: 500,
  standardDeliveryFeeInr: 40,
};

const sampleFarmers: Farmer[] = [
  {
    id: 'f1',
    name: 'Green Valley Farm',
    ownerName: 'Ramesh Patel',
    location: 'Nashik, MH',
    pinCode: '422001',
    distanceKm: 12,
    rating: 4.8,
    reviewCount: 120,
    verified: true,
    verificationStatus: 'verified',
    story: 'Organic family farm.',
    sinceYear: 2012,
    certifications: ['NPOP Organic'],
    followers: 420,
    avatarVariant: 'farmer-a',
    acres: 18,
    totalSalesInr: 140000,
    bankLast4: '4821',
    nextPayoutDate: '2026-12-30',
  },
];

const sampleProducts: Product[] = [
  {
    id: 'p1',
    name: 'Heirloom Tomatoes',
    category: 'Vegetables',
    farmerId: 'f1',
    description: 'Sun-ripened red tomatoes.',
    priceInr: 120,
    mrpInr: 150,
    baseUnit: 'kg',
    unitLabel: '1 kg',
    pricePerKgInr: 120,
    availableUnits: ['kg', 'g'],
    stock: 20,
    harvestDate: '2026-12-27',
    shelfLifeDays: 5,
    organic: true,
    pesticideFree: true,
    deliveryMinutes: 15,
    rating: 4.8,
    reviewCount: 84,
    popular: true,
    active: true,
    moderationStatus: 'approved',
    visualKey: 'tomatoes',
    bgTone: '#FBF1EE',
    nutrition: {
      calories: '18 kcal',
      protein: '0.9 g',
      carbs: '3.9 g',
      fiber: '1.2 g',
      vitaminHighlight: 'Vitamin C & Lycopene',
    },
  },
  {
    id: 'p2',
    name: 'Fresh Coriander',
    category: 'Herbs',
    farmerId: 'f1',
    description: 'Aromatic herb bunch.',
    priceInr: 40,
    mrpInr: 50,
    baseUnit: 'bunch',
    unitLabel: '1 bunch',
    availableUnits: ['bunch'],
    stock: 0,
    harvestDate: '2026-12-26',
    shelfLifeDays: 3,
    organic: false,
    pesticideFree: true,
    deliveryMinutes: 10,
    rating: 4.3,
    reviewCount: 22,
    active: true,
    moderationStatus: 'approved',
    visualKey: 'herbs',
    bgTone: '#EEF6EE',
    nutrition: {
      calories: '23 kcal',
      protein: '2.1 g',
      carbs: '3.7 g',
      fiber: '2.8 g',
      vitaminHighlight: 'Vitamin K',
    },
  },
];

test('unit price scales properly for 500g from 1kg base unit', () => {
  assert.equal(getUnitPriceInr(sampleProducts[0], 'kg'), 120);
  assert.equal(getUnitPriceInr(sampleProducts[0], 'g'), 60);
});

test('cart summary calculates free delivery progress, delivery fee, tax, and total', () => {
  const summary = calculateCartSummary(
    [{ productId: 'p1', unit: 'kg', quantity: 2 }],
    sampleProducts,
    regionIN,
  );
  assert.equal(summary.subtotalInr, 240);
  assert.equal(summary.deliveryFeeInr, 40);
  assert.equal(summary.amountToFreeDeliveryInr, 260);
  assert.equal(summary.freeDeliveryProgress, 48);
  assert.equal(summary.taxInr, 12); // 5% of 240
  assert.equal(summary.totalInr, 292);
});

test('cart summary applies FRESH15 coupon and waives delivery over threshold', () => {
  const summary = calculateCartSummary(
    [{ productId: 'p1', unit: 'kg', quantity: 5 }],
    sampleProducts,
    regionIN,
    'fresh15',
    50,
  );
  assert.equal(summary.subtotalInr, 600);
  assert.equal(summary.couponValid, true);
  assert.equal(summary.couponDiscountInr, 90);
  assert.equal(summary.coinsDiscountInr, 50);
  assert.equal(summary.deliveryFeeInr, 0);
  assert.equal(summary.taxInr, 23); // 5% of (600-140=460)
  assert.equal(summary.totalInr, 483);
});

test('currency formatting adapts to region', () => {
  assert.equal(formatMoney(1000, regionIN), '₹1,000');
  assert.equal(formatMoney(1000, regionUS), '$12.00');
});

test('filterAndSortProducts handles organic filter, stock filter, search, and price sorting', () => {
  assert.equal(
    filterAndSortProducts(sampleProducts, sampleFarmers, { organicOnly: true }).length,
    1,
  );
  assert.equal(
    filterAndSortProducts(sampleProducts, sampleFarmers, { inStockOnly: true }).length,
    1,
  );
  assert.equal(
    filterAndSortProducts(sampleProducts, sampleFarmers, { query: 'coriander' })[0].id,
    'p2',
  );
  const sorted = filterAndSortProducts(sampleProducts, sampleFarmers, { sortBy: 'price_asc' });
  assert.equal(sorted[0].id, 'p2');
});

test('parseProductCsv parses valid rows and reports invalid rows cleanly', () => {
  const csv = [
    'name,category,price,unit,stock,organic,description',
    'Sweet Corn,Vegetables,80,piece,40,true,Picked this morning',
    'Bad Row,Fruits,abc,kg,10,false,Invalid price',
  ].join('\n');
  const res = parseProductCsv(csv);
  assert.equal(res.products.length, 1);
  assert.equal(res.products[0].name, 'Sweet Corn');
  assert.equal(res.products[0].organic, true);
  assert.equal(res.errors.length, 1);
});

test('order status transitions and cancellation eligibility', () => {
  assert.equal(getNextOrderStatus('placed'), 'packed');
  assert.equal(getNextOrderStatus('packed'), 'out_for_delivery');
  assert.equal(getNextOrderStatus('out_for_delivery'), 'delivered');
  assert.equal(canCancelOrder('placed'), true);
  assert.equal(canCancelOrder('out_for_delivery'), false);
});

test('new pack variants 250g, 500ml, and 1L scale pricing accurately', () => {
  assert.equal(getUnitPriceInr(sampleProducts[0], '250g'), 30);
  const oilProduct: Product = {
    ...sampleProducts[0],
    id: 'oil1',
    category: 'Organic Oils',
    priceInr: 300,
    mrpInr: 375,
    baseUnit: '500ml',
    availableUnits: ['500ml', '1L'],
  };
  assert.equal(getUnitPriceInr(oilProduct, '500ml'), 300);
  assert.equal(getUnitPriceInr(oilProduct, '1L'), 600);
});

test('legacy category aliases match official 12 categories in filterAndSortProducts', () => {
  const dairyProduct: Product = {
    ...sampleProducts[0],
    id: 'd1',
    category: 'Dairy',
  };
  const matches = filterAndSortProducts([dairyProduct], sampleFarmers, {
    category: 'Milk & Dairy',
  });
  assert.equal(matches.length, 1);
});
