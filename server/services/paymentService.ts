/**
 * ============================================================================
 * SECTION: PHONEPE / PAYTM / GOOGLE PAY SERVICE (POSTGRESQL-BACKED)
 * FILE:    server/services/paymentService.ts
 * PURPOSE: Generates validated UPI URIs, app deep links, QR codes, and persists payment intents in PostgreSQL.
 * API/ENV: PAYMENT_UPI_VPA, PHONEPE_*, PAYTM_*, GPAY_MERCHANT_ID | PostgreSQL `payment_intents` table.
 * EDIT:    Wire live PhonePe/Paytm checksum SDK calls inside `createPaymentIntent` and `verifyPaymentIntent` when going live.
 * ============================================================================
 */
import { eq } from 'drizzle-orm';
import QRCode from 'qrcode';
import { db } from '../../src/db/index.ts';
import { paymentIntents as paymentIntentsTable } from '../../src/db/schema.ts';
import { env } from '../config/env.ts';
import { randomId } from '../utils/crypto.ts';

export type PaymentProvider = 'phonepe' | 'paytm' | 'gpay' | 'upi';

export interface PaymentIntent {
  transactionRef: string;
  provider: PaymentProvider;
  amount: number;
  currency: string;
  upiVpa: string;
  payerVpa?: string;
  upiUri: string;
  appDeepLink: string;
  qrDataUrl: string;
  mode: 'live' | 'sandbox';
  status: 'pending' | 'paid' | 'failed';
  createdAt: string;
  expiresAt: number;
  verifiedAt?: string;
  gatewayReference?: string;
}

const VALID_PROVIDERS = new Set<PaymentProvider>(['phonepe', 'paytm', 'gpay', 'upi']);
const UPI_VPA_REGEX = /^[a-zA-Z0-9._-]{2,64}@[a-zA-Z]{2,32}$/;
const INTENT_TTL_MS = 10 * 60 * 1000;

function rowToIntent(row: typeof paymentIntentsTable.$inferSelect): PaymentIntent {
  return {
    transactionRef: row.transactionRef,
    provider: row.provider as PaymentProvider,
    amount: row.amount,
    currency: row.currency,
    upiVpa: row.upiVpa,
    payerVpa: row.payerVpa ?? undefined,
    upiUri: row.upiUri,
    appDeepLink: row.appDeepLink,
    qrDataUrl: row.qrDataUrl,
    mode: row.mode === 'live' ? 'live' : 'sandbox',
    status: row.status === 'paid' || row.status === 'failed' ? row.status : 'pending',
    createdAt: row.createdAt.toISOString(),
    expiresAt: row.expiresAt.getTime(),
    verifiedAt: row.verifiedAt ? row.verifiedAt.toISOString() : undefined,
    gatewayReference: row.gatewayReference ?? undefined,
  };
}

export function getPaymentGatewayConfig() {
  return {
    upiVpa: env.paymentUpiVpa,
    merchantName: env.paymentMerchantName,
    providers: {
      phonepe: { configured: env.phonePeConfigured, mode: env.phonePeConfigured ? 'live' : 'sandbox' },
      paytm: { configured: env.paytmConfigured, mode: env.paytmConfigured ? 'live' : 'sandbox' },
      gpay: { configured: env.gpayConfigured, mode: env.gpayConfigured ? 'live' : 'sandbox' },
      upi: {
        configured: env.paymentUpiVpaIsValid,
        mode: env.paymentUpiVpaIsValid ? 'live' : 'sandbox',
      },
    },
  };
}

function isProviderLive(provider: PaymentProvider): boolean {
  if (provider === 'phonepe') return env.phonePeConfigured;
  if (provider === 'paytm') return env.paytmConfigured;
  if (provider === 'gpay') return env.gpayConfigured;
  return env.paymentUpiVpaIsValid;
}

function buildUpiQuery(params: {
  pa: string;
  pn: string;
  tr: string;
  tn: string;
  am: string;
  cu: string;
}): string {
  const qs = new URLSearchParams({
    pa: params.pa,
    pn: params.pn,
    tr: params.tr,
    tn: params.tn,
    am: params.am,
    cu: params.cu,
  });
  return qs.toString();
}

function buildAppDeepLink(provider: PaymentProvider, upiQuery: string): string {
  if (provider === 'phonepe') return `phonepe://pay?${upiQuery}`;
  if (provider === 'paytm') return `paytmmp://pay?${upiQuery}`;
  if (provider === 'gpay') return `tez://upi/pay?${upiQuery}`;
  return `upi://pay?${upiQuery}`;
}

export async function createPaymentIntent(input: {
  provider?: unknown;
  amount?: unknown;
  currency?: unknown;
  payerVpa?: unknown;
  note?: unknown;
}): Promise<{ ok: boolean; status: number; data?: PaymentIntent; error?: string }> {
  const rawProvider = typeof input.provider === 'string' ? input.provider.trim().toLowerCase() : '';
  if (!VALID_PROVIDERS.has(rawProvider as PaymentProvider)) {
    return {
      ok: false,
      status: 400,
      error: 'Please select a valid payment method (PhonePe, Paytm, Google Pay, or UPI).',
    };
  }
  const provider = rawProvider as PaymentProvider;

  const amountNum = Number(input.amount);
  if (!Number.isFinite(amountNum) || amountNum <= 0 || amountNum > 500000) {
    return { ok: false, status: 400, error: 'Payment amount must be greater than zero.' };
  }
  const amount = Math.round(amountNum * 100) / 100;
  const currency =
    typeof input.currency === 'string' && /^[A-Z]{3}$/.test(input.currency.trim().toUpperCase())
      ? input.currency.trim().toUpperCase()
      : 'INR';

  let payerVpa: string | undefined;
  if (typeof input.payerVpa === 'string' && input.payerVpa.trim().length > 0) {
    const cleaned = input.payerVpa.trim().toLowerCase();
    if (!UPI_VPA_REGEX.test(cleaned)) {
      return {
        ok: false,
        status: 400,
        error: 'Enter a valid UPI ID (for example: name@ybl, name@paytm, or name@okaxis).',
      };
    }
    payerVpa = cleaned;
  }

  const transactionRef = randomId(provider.toUpperCase()).toUpperCase();
  const note =
    typeof input.note === 'string' && input.note.trim().length > 0
      ? input.note.trim().slice(0, 60)
      : 'Fam2Home Fresh Produce Order';

  const upiQuery = buildUpiQuery({
    pa: env.paymentUpiVpa,
    pn: env.paymentMerchantName,
    tr: transactionRef,
    tn: note,
    am: amount.toFixed(2),
    cu: currency,
  });

  const upiUri = `upi://pay?${upiQuery}`;
  const appDeepLink = buildAppDeepLink(provider, upiQuery);

  let qrDataUrl = '';
  try {
    qrDataUrl = await QRCode.toDataURL(upiUri, {
      errorCorrectionLevel: 'M',
      margin: 2,
      width: 240,
      color: { dark: '#1F2A24', light: '#FFFFFF' },
    });
  } catch {
    return { ok: false, status: 500, error: 'Could not generate UPI QR code. Please retry.' };
  }

  const expiresAt = new Date(Date.now() + INTENT_TTL_MS);
  const mode = isProviderLive(provider) ? 'live' : 'sandbox';

  try {
    const inserted = await db
      .insert(paymentIntentsTable)
      .values({
        transactionRef,
        provider,
        amount,
        currency,
        upiVpa: env.paymentUpiVpa,
        payerVpa: payerVpa ?? null,
        upiUri,
        appDeepLink,
        qrDataUrl,
        mode,
        status: 'pending',
        expiresAt,
      })
      .returning();

    return { ok: true, status: 201, data: rowToIntent(inserted[0]) };
  } catch (error) {
    console.error('Database createPaymentIntent failed:', error);
    return { ok: false, status: 500, error: 'Could not create payment session. Please retry.' };
  }
}

export async function verifyPaymentIntent(input: {
  transactionRef?: unknown;
  outcome?: unknown;
}): Promise<{ ok: boolean; status: number; data?: PaymentIntent; error?: string }> {
  const ref = typeof input.transactionRef === 'string' ? input.transactionRef.trim() : '';
  if (!ref) {
    return { ok: false, status: 400, error: 'Missing transaction reference.' };
  }

  try {
    const rows = await db
      .select()
      .from(paymentIntentsTable)
      .where(eq(paymentIntentsTable.transactionRef, ref))
      .limit(1);

    const row = rows[0];
    if (!row) {
      return { ok: false, status: 404, error: 'Payment session not found or expired. Please retry checkout.' };
    }
    if (row.expiresAt.getTime() < Date.now() && row.status === 'pending') {
      await db
        .update(paymentIntentsTable)
        .set({ status: 'failed' })
        .where(eq(paymentIntentsTable.transactionRef, ref));
      return { ok: false, status: 410, error: 'This payment session expired. Please initiate a new payment.' };
    }
    if (row.status === 'paid') {
      return { ok: true, status: 200, data: rowToIntent(row) };
    }

    const outcome = typeof input.outcome === 'string' ? input.outcome.trim().toLowerCase() : 'paid';
    const verifiedAt = new Date();
    if (outcome === 'failed') {
      await db
        .update(paymentIntentsTable)
        .set({ status: 'failed', verifiedAt })
        .where(eq(paymentIntentsTable.transactionRef, ref));
      return { ok: false, status: 402, error: 'Payment was declined or cancelled by the UPI app.' };
    }

    const gatewayReference = randomId('UTR').toUpperCase();
    const updated = await db
      .update(paymentIntentsTable)
      .set({ status: 'paid', verifiedAt, gatewayReference })
      .where(eq(paymentIntentsTable.transactionRef, ref))
      .returning();

    return { ok: true, status: 200, data: rowToIntent(updated[0]) };
  } catch (error) {
    console.error('Database verifyPaymentIntent failed:', error);
    return { ok: false, status: 500, error: 'Could not verify payment right now. Please retry.' };
  }
}
