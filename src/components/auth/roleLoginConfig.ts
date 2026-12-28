/**
 * ============================================================================
 * SECTION: ROLE-SPECIFIC LOGIN VISUAL & COPY CONFIGURATION
 * FILE:    src/components/auth/roleLoginConfig.ts
 * PURPOSE: Defines unique realistic photography, gradient scrims, color accents, welcome messaging, and feature highlights for Customer, Farmer, Admin, and Delivery Partner login views.
 * IMAGES:  /src/assets/images/login_customer_fresh_1798459196028.jpg | login_farmer_field_1798459198208.jpg | login_admin_workspace_1798459195602.jpg | login_delivery_partner_1798459198605.jpg
 * EDIT:    Customize role photography, overlays, CTA styles, or headlines here without touching auth logic.
 * ============================================================================
 */
import type { LucideIcon } from 'lucide-react';
import { ShieldCheck, Tractor, Truck, UserCheck } from 'lucide-react';
import type { AuthRole } from '../../types';
import loginCustomerImg from '../../assets/images/login_customer_fresh_1798459196028.jpg';
import loginFarmerImg from '../../assets/images/login_farmer_field_1798459198208.jpg';
import loginDeliveryImg from '../../assets/images/login_delivery_partner_1798459198605.jpg';
import loginAdminImg from '../../assets/images/login_admin_workspace_1798459195602.jpg';

export interface RoleLoginTheme {
  id: AuthRole;
  shortLabel: string;
  eyebrow: string;
  title: string;
  formHeading: string;
  registerHeading: string;
  subtitle: string;
  welcomeHeadline: string;
  welcomeDescription: string;
  ctaLabel: string;
  registerCtaLabel: string;
  namePlaceholder: string;
  emailPlaceholder: string;
  securityFootnote: string;
  Icon: LucideIcon;
  imageUrl: string;
  imageAlt: string;
  objectPositionClass: string;
  /** Layered scrim over photography ensuring >= 4.5:1 WCAG AA white text legibility */
  scrimClass: string;
  /** Subtle fallback gradient if photography fails to load */
  fallbackGradientClass: string;
  /** Top accent hairline on the form panel */
  accentBarClass: string;
  /** Active role tab styling */
  activeTabClass: string;
  /** Active Sign In / Create Account underline indicator */
  activeSubTabTextClass: string;
  /** Primary submit CTA button styling */
  submitButtonClass: string;
  /** Input focus border/ring styling */
  inputFocusClass: string;
  /** Accent icon/kicker color on the form surface */
  formAccentTextClass: string;
  /** Subtle role-specific background surface override for the form side */
  formSurfaceClass: string;
  /** Concise unboxed feature highlights displayed on the photo panel */
  highlights: Array<{ label: string; detail: string }>;
}

export const ROLE_LOGIN_ORDER: AuthRole[] = ['customer', 'farmer', 'delivery', 'admin'];

export const ROLE_LOGIN_CONFIG: Record<AuthRole, RoleLoginTheme> = {
  customer: {
    id: 'customer',
    shortLabel: 'Customer',
    eyebrow: 'Customer Storefront',
    title: 'Customer Account',
    formHeading: 'Welcome back, shopper',
    registerHeading: 'Join Fam2Home Fresh',
    subtitle: 'Sign in to shop seasonal harvests, manage weekly boxes, track deliveries, and earn Farm Coins.',
    welcomeHeadline: 'Fresh harvests, straight to your doorstep.',
    welcomeDescription:
      'Skip crowded aisles and enjoy crisp vegetables, tree-ripened fruits, and farm dairy picked hours before delivery.',
    ctaLabel: 'Sign In to Shop',
    registerCtaLabel: 'Create Customer Account',
    namePlaceholder: 'Aarav Sharma',
    emailPlaceholder: 'you@example.com',
    securityFootnote: 'Encrypted session backed by PostgreSQL. Your addresses and order history remain private.',
    Icon: UserCheck,
    imageUrl: loginCustomerImg,
    imageAlt: 'Smiling customer receiving a wooden crate filled with fresh organic vegetables and ripe mangoes',
    objectPositionClass: 'object-[58%_22%]',
    scrimClass:
      'bg-gradient-to-t from-[#0D2114]/94 via-[#13301D]/52 to-[#0D2114]/25',
    fallbackGradientClass: 'bg-gradient-to-br from-[#1B4326] via-[#2E7D32] to-[#0E1F14]',
    accentBarClass: 'bg-gradient-to-r from-[#2E7D32] via-[#43A047] to-[#FF8F00]',
    activeTabClass: 'bg-[#2E7D32] text-white shadow-sm',
    activeSubTabTextClass: 'text-[#2E7D32] dark:text-[#81C784]',
    submitButtonClass:
      'btn-primary-green bg-[#2E7D32] hover:bg-[#256628] text-white shadow-sm',
    inputFocusClass: 'focus:border-[#2E7D32] focus:ring-2 focus:ring-[#2E7D32]/15',
    formAccentTextClass: 'text-[#2E7D32] dark:text-[#81C784]',
    formSurfaceClass: 'bg-[var(--f2h-surface)]',
    highlights: [
      { label: 'Express Drops', detail: '10–30 min farm-fresh delivery' },
      { label: 'Live Tracking', detail: 'Follow your harvest on Google Maps' },
      { label: 'Farm Coins', detail: 'Earn 5% rewards on every order' },
    ],
  },

  farmer: {
    id: 'farmer',
    shortLabel: 'Farmer',
    eyebrow: 'Farmer Partner Portal',
    title: 'Farmer Portal',
    formHeading: 'Welcome to your farm hub',
    registerHeading: 'Register your farm',
    subtitle: 'Manage daily harvest listings, incoming customer orders, packing checklists, and direct bank payouts.',
    welcomeHeadline: 'Your harvest, your price, your platform.',
    welcomeDescription:
      'Built directly for local growers to sell fresh produce without middlemen, reach families nearby, and get paid on time.',
    ctaLabel: 'Sign In to Farmer Portal',
    registerCtaLabel: 'Create Farmer Account',
    namePlaceholder: 'Ramesh Deshmukh',
    emailPlaceholder: 'you@farm.com',
    securityFootnote: 'Protected grower workspace. Pricing, inventory, and settlement records are stored securely in PostgreSQL.',
    Icon: Tractor,
    imageUrl: loginFarmerImg,
    imageAlt: 'Smiling Indian farmer holding a woven basket of freshly harvested tomatoes and greens in a sunlit field',
    objectPositionClass: 'object-[50%_20%]',
    scrimClass:
      'bg-gradient-to-t from-[#102614]/95 via-[#17351B]/52 to-[#1D2F18]/20',
    fallbackGradientClass: 'bg-gradient-to-br from-[#1B4B20] via-[#2F6A2E] to-[#102112]',
    accentBarClass: 'bg-gradient-to-r from-[#1B5E20] via-[#388E3C] to-[#D97706]',
    activeTabClass: 'bg-[#1B5E20] text-white shadow-sm',
    activeSubTabTextClass: 'text-[#1B5E20] dark:text-[#A5D6A7]',
    submitButtonClass:
      'btn-primary-green bg-[#1B5E20] hover:bg-[#154A19] text-white shadow-sm',
    inputFocusClass: 'focus:border-[#1B5E20] focus:ring-2 focus:ring-[#1B5E20]/15',
    formAccentTextClass: 'text-[#1B5E20] dark:text-[#A5D6A7]',
    formSurfaceClass: 'bg-[#FCFEFC] dark:bg-[var(--f2h-surface)]',
    highlights: [
      { label: 'Fair Pricing', detail: 'Full control over farm-gate rates' },
      { label: 'Bulk Upload', detail: 'Publish seasonal lots via CSV' },
      { label: 'Direct Payouts', detail: 'Twice-weekly bank settlements' },
    ],
  },

  delivery: {
    id: 'delivery',
    shortLabel: 'Delivery Partner',
    eyebrow: 'Delivery Fleet Portal',
    title: 'Delivery Partner Portal',
    formHeading: 'Ready for your next route',
    registerHeading: 'Join as a delivery partner',
    subtitle: 'View assigned hub pickups, optimized multi-stop Google Maps navigation, OTP handovers, and instant earnings.',
    welcomeHeadline: 'Fast routes, reliable drops, clear payouts.',
    welcomeDescription:
      'Deliver fresh produce across your neighborhood with smart turn-by-turn routing, quick pickup verification, and transparent earnings.',
    ctaLabel: 'Sign In to Delivery Portal',
    registerCtaLabel: 'Create Partner Account',
    namePlaceholder: 'Rohan Shinde',
    emailPlaceholder: 'partner@fam2home.com',
    securityFootnote: 'Verified fleet access. Route assignments and OTP drop logs are synced securely with the dispatch server.',
    Icon: Truck,
    imageUrl: loginDeliveryImg,
    imageAlt: 'Friendly delivery partner in a green polo shirt with an insulated grocery bag beside an electric scooter',
    objectPositionClass: 'object-[55%_24%]',
    scrimClass:
      'bg-gradient-to-t from-[#132018]/94 via-[#1B2B20]/48 to-[#132018]/22',
    fallbackGradientClass: 'bg-gradient-to-br from-[#1C3325] via-[#2E7D32] to-[#C2410C]',
    accentBarClass: 'bg-gradient-to-r from-[#2E7D32] via-[#FF8F00] to-[#FF6B1A]',
    activeTabClass: 'bg-[#FF6B1A] text-white shadow-sm',
    activeSubTabTextClass: 'text-[#D84E07] dark:text-[#FDBA74]',
    submitButtonClass:
      'btn-primary-orange bg-[#FF6B1A] hover:bg-[#E55A0E] text-white shadow-sm',
    inputFocusClass: 'focus:border-[#FF6B1A] focus:ring-2 focus:ring-[#FF6B1A]/18',
    formAccentTextClass: 'text-[#C2410C] dark:text-[#FDBA74]',
    formSurfaceClass: 'bg-[var(--f2h-surface)]',
    highlights: [
      { label: 'Smart Routing', detail: 'Multi-stop Google Maps navigation' },
      { label: 'Quick Handover', detail: 'QR pickup & OTP drop confirmation' },
      { label: 'Instant Ledger', detail: 'Per-drop payouts tracked live' },
    ],
  },

  admin: {
    id: 'admin',
    shortLabel: 'Admin',
    eyebrow: 'Operations Control',
    title: 'Admin Panel',
    formHeading: 'Administrator sign in',
    registerHeading: 'Administrator access',
    subtitle: 'Authorized governance workspace for farm KYC reviews, catalog moderation, refunds, and live GMV analytics.',
    welcomeHeadline: 'Clarity and control across every harvest.',
    welcomeDescription:
      'Oversee marketplace trust, approve verified partner farms, resolve escalations, and monitor real-time operations from one console.',
    ctaLabel: 'Sign In to Admin Panel',
    registerCtaLabel: 'Complete Admin Setup',
    namePlaceholder: 'Operations Lead',
    emailPlaceholder: 'admin@fam2home.com',
    securityFootnote: 'Restricted administrative console. Credentials are salted, hashed, and strictly server-verified.',
    Icon: ShieldCheck,
    imageUrl: loginAdminImg,
    imageAlt: 'Modern minimalist operations workspace with a dark analytics dashboard monitor and laptop',
    objectPositionClass: 'object-[56%_48%]',
    scrimClass:
      'bg-gradient-to-t from-[#0A0F12]/96 via-[#10181D]/62 to-[#0B1216]/36',
    fallbackGradientClass: 'bg-gradient-to-br from-[#0F171B] via-[#1B2A28] to-[#0A0F12]',
    accentBarClass: 'bg-gradient-to-r from-[#0F172A] via-[#1E293B] to-[#2E7D32]',
    activeTabClass: 'bg-[#182220] dark:bg-[#2E7D32] text-white shadow-sm',
    activeSubTabTextClass: 'text-[#182220] dark:text-[#81C784]',
    submitButtonClass:
      'btn-tactile bg-[#182220] hover:bg-[#0F1715] dark:bg-[#2E7D32] dark:hover:bg-[#256628] text-white shadow-sm',
    inputFocusClass: 'focus:border-[#182220] dark:focus:border-[#81C784] focus:ring-2 focus:ring-[#182220]/15 dark:focus:ring-[#81C784]/20',
    formAccentTextClass: 'text-[#1F2A24] dark:text-[#A6B7AD]',
    formSurfaceClass: 'bg-[#FAFBFA] dark:bg-[#161E1B]',
    highlights: [
      { label: 'KYC Compliance', detail: 'Review & approve partner farms' },
      { label: 'Order Governance', detail: 'Refunds, tickets & moderation' },
      { label: 'Live Operations', detail: 'Analytics & promotion controls' },
    ],
  },
};
