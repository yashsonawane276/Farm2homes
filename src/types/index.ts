/**
 * ============================================================================
 * SECTION: SHARED TYPESCRIPT DOMAIN TYPES
 * FILE:    src/types/index.ts
 * PURPOSE: Central definitions for Product, Farmer, Order, PaymentMethod, User roles, RegionConfig, Reviews, and Tickets.
 * API/ENV: Shared across storefront, portals, API client, and unit tests
 * EDIT:    Extend data shapes here whenever adding new product fields, order statuses, or payment methods.
 * ============================================================================
 */
export type AppRole = 'customer' | 'farmer' | 'admin' | 'delivery' | 'design';

export type AuthRole = 'customer' | 'farmer' | 'admin' | 'delivery';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: AuthRole;
}

export type CustomerPage =
  | 'home'
  | 'shop'
  | 'product'
  | 'farmer'
  | 'cart'
  | 'checkout'
  | 'tracking'
  | 'account'
  | 'support';

export type Category =
  | 'Fruits'
  | 'Vegetables'
  | 'Milk & Dairy'
  | 'Organic Grains & Pulses'
  | 'Dry Fruits & Nuts'
  | 'Organic Oils'
  | 'Honey & Natural Sweeteners'
  | 'Spices & Masalas'
  | 'Healthy Breakfast'
  | 'Organic Snacks'
  | 'Beverages'
  | 'Natural & Daily Essentials'
  // Legacy aliases retained for backward compatibility with existing PostgreSQL records
  | 'Dairy'
  | 'Grocery'
  | 'Organic'
  | 'Herbs'
  | 'Snacks';

export type UnitType = '250g' | 'g' | 'kg' | '500ml' | '1L' | 'piece' | 'bunch';

export type LocaleCode = 'en' | 'hi' | 'es' | 'ar';
export type RegionCode = 'IN' | 'US' | 'EU';

export interface RegionConfig {
  code: RegionCode;
  label: string;
  currency: string;
  symbol: string;
  rateFromInr: number;
  taxRate: number; // percentage e.g. 5 = 5%
  freeDeliveryThresholdInr: number;
  standardDeliveryFeeInr: number;
}

export interface Farmer {
  id: string;
  name: string;
  ownerName: string;
  location: string;
  pinCode: string;
  distanceKm: number;
  rating: number;
  reviewCount: number;
  verified: boolean;
  verificationStatus: 'verified' | 'pending' | 'rejected';
  story: string;
  sinceYear: number;
  certifications: string[];
  followers: number;
  avatarVariant: 'farmer-a' | 'farmer-b' | 'farmer-c' | 'farmer-d' | 'farmer-e';
  acres: number;
  totalSalesInr: number;
  bankLast4: string;
  nextPayoutDate: string;
}

export interface ProductNutrition {
  calories: string;
  protein: string;
  carbs: string;
  fiber: string;
  vitaminHighlight: string;
}

export interface Review {
  id: string;
  productId: string;
  author: string;
  rating: number;
  comment: string;
  date: string;
  verifiedPurchase: boolean;
}

export interface Product {
  id: string;
  name: string;
  category: Category;
  farmerId: string;
  description: string;
  priceInr: number; // base unit price in INR
  mrpInr: number;
  baseUnit: UnitType;
  unitLabel: string; // e.g., "1 kg", "500 g", "1 bunch", "1 bottle"
  pricePerKgInr?: number;
  availableUnits: UnitType[];
  stock: number;
  harvestDate: string;
  shelfLifeDays: number;
  organic: boolean;
  pesticideFree: boolean;
  deliveryMinutes: number;
  rating: number;
  reviewCount: number;
  popular?: boolean;
  flashDeal?: boolean;
  discountPercent?: number;
  active: boolean;
  moderationStatus: 'approved' | 'pending' | 'flagged';
  visualKey: string;
  imageUrl?: string;
  bgTone: string;
  nutrition: ProductNutrition;
}

export interface CartItem {
  productId: string;
  unit: UnitType;
  quantity: number;
}

export interface SavedAddress {
  id: string;
  label: string;
  recipient: string;
  phone: string;
  line1: string;
  city: string;
  pinCode: string;
  isDefault?: boolean;
}

export type OrderStatus =
  | 'placed'
  | 'packed'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled';

export interface OrderItem {
  productId: string;
  name: string;
  unit: UnitType;
  quantity: number;
  unitPriceInr: number;
  farmerId: string;
}

export type PaymentMethod = 'phonepe' | 'paytm' | 'gpay' | 'upi' | 'card' | 'wallet' | 'cod';

export interface Order {
  id: string;
  createdAt: string;
  items: OrderItem[];
  address: SavedAddress;
  slot: string;
  paymentMethod: PaymentMethod;
  transactionRef?: string;
  couponCode?: string;
  coinsUsed: number;
  subtotalInr: number;
  discountInr: number;
  deliveryFeeInr: number;
  taxInr: number;
  totalInr: number;
  status: OrderStatus;
  refundStatus?: 'none' | 'initiated' | 'refunded';
  deliveryPartnerName: string;
  deliveryPartnerPhone: string;
  otp: string;
  packingChecklist: Record<string, boolean>;
  farmerAccepted: boolean;
}

export interface HeroBanner {
  id: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  categoryFilter?: Category | 'Organic';
  bgFrom: string;
  bgTo: string;
  accentLabel: string;
  active: boolean;
}

export interface SupportTicket {
  id: string;
  user: string;
  subject: string;
  category: string;
  status: 'open' | 'in_progress' | 'resolved';
  createdAt: string;
  message: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  time: string;
  read: boolean;
}

export interface SubscriptionBox {
  id: string;
  name: string;
  frequency: 'Weekly' | 'Bi-weekly';
  priceInr: number;
  contents: string;
  nextDelivery: string;
  active: boolean;
}

export interface PayoutRecord {
  id: string;
  date: string;
  farmerId: string;
  amountInr: number;
  ordersCount: number;
  status: 'paid' | 'scheduled' | 'processing';
  reference: string;
}

export interface DeliveryTask {
  orderId: string;
  pickupFarm: string;
  dropAddress: string;
  distanceKm: number;
  payoutInr: number;
  etaMinutes: number;
  stage: 'assigned' | 'picked_up' | 'delivered';
  otp: string;
}
