/**
 * ============================================================================
 * SECTION: SERVER ENVIRONMENT & API KEY LOADER
 * FILE:    server/config/env.ts
 * PURPOSE: Reads all server-side secrets from process.env with safe runtime defaults (never hardcoded secrets).
 * API/ENV: GEMINI_API_KEY, ADMIN_PASSCODE, SESSION_SECRET, PAYMENT_UPI_VPA, PHONEPE_*, PAYTM_*, GPAY_MERCHANT_ID
 * EDIT:    Add any new server-side env variable getter here and document it in .env.example.
 * ============================================================================
 */
import crypto from 'crypto';
import dotenv from 'dotenv';

dotenv.config();

// Runtime session signing secret (never hardcoded; fallback uses CSPRNG per server boot)
const fallbackSessionSecret = crypto.randomBytes(32).toString('hex');

const parsedPort = Number(process.env.PORT?.trim());
const resolvedPort =
  Number.isInteger(parsedPort) && parsedPort > 0 && parsedPort <= 65535 ? parsedPort : 3000;

export const env = {
  /** Server HTTP port & mode (reads process.env.PORT on Render/cloud, defaults to 3000 locally) */
  port: resolvedPort,
  nodeEnv: process.env.NODE_ENV ?? 'development',
  isProd: process.env.NODE_ENV === 'production',

  /** HMAC secret used to sign Bearer session tokens (falls back to random key per boot) */
  sessionSecret: process.env.SESSION_SECRET?.trim() || fallbackSessionSecret,

  /**
   * API KEY SECTION: Admin Panel Passcode
   * Set ADMIN_PASSCODE in .env or Settings > Secrets to lock Admin Panel login.
   * When blank, the Admin tab shows a one-time setup form on first visit.
   */
  get adminPasscode(): string {
    return process.env.ADMIN_PASSCODE?.trim() ?? '';
  },

  /**
   * API KEY SECTION: Gemini AI Key (Server-side only)
   * Powers POST /api/suggestions (AI Healthy Eating Recommendations).
   * Never prefix with VITE_ or expose in browser code.
   */
  get geminiApiKey(): string {
    return process.env.GEMINI_API_KEY?.trim() ?? '';
  },

  /**
   * API KEY SECTION: Merchant UPI Handle & Name
   * Embedded inside PhonePe, Paytm, Google Pay deep links and scannable QR codes.
   * Falls back to a valid demo UPI handle (`fam2home.demo@ybl`) if unset or invalid (e.g. digits after `@`).
   */
  get paymentUpiVpaIsValid(): boolean {
    const raw = process.env.PAYMENT_UPI_VPA?.trim() ?? '';
    return /^[a-zA-Z0-9._-]{2,64}@[a-zA-Z]{2,32}$/.test(raw);
  },
  get paymentUpiVpa(): string {
    const raw = process.env.PAYMENT_UPI_VPA?.trim() ?? '';
    return /^[a-zA-Z0-9._-]{2,64}@[a-zA-Z]{2,32}$/.test(raw) ? raw : 'fam2home.demo@ybl';
  },
  get paymentMerchantName(): string {
    const raw = process.env.PAYMENT_MERCHANT_NAME?.trim() ?? '';
    return raw && !raw.includes('@') ? raw : 'Fam2Home';
  },

  /**
   * API KEY SECTION: Live Gateway Credentials (Optional)
   * When configured, each provider switches from Sandbox/Test mode to Live mode.
   */
  get phonePeConfigured(): boolean {
    return Boolean(process.env.PHONEPE_MERCHANT_ID?.trim() && process.env.PHONEPE_SALT_KEY?.trim());
  },
  get paytmConfigured(): boolean {
    return Boolean(process.env.PAYTM_MID?.trim() && process.env.PAYTM_MERCHANT_KEY?.trim());
  },
  get gpayConfigured(): boolean {
    return Boolean(process.env.GPAY_MERCHANT_ID?.trim() && this.paymentUpiVpaIsValid);
  },
};
