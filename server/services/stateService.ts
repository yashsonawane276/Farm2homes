/**
 * ============================================================================
 * SECTION: MARKETPLACE STATE POSTGRESQL SERVICE
 * FILE:    server/services/stateService.ts
 * PURPOSE: Persists shared Fam2Home catalog, farmers, orders, reviews, tickets, and workspace state in PostgreSQL.
 * API/ENV: Uses Drizzle ORM tables `app_state`, `products`, and `orders` via src/db/index.ts.
 * EDIT:    Extend `syncNormalizedTables` to project additional entities into dedicated SQL tables.
 * ============================================================================
 */
import { eq } from 'drizzle-orm';
import { db } from '../../src/db/index.ts';
import { appState, orders, products } from '../../src/db/schema.ts';

const MARKETPLACE_SCOPE = 'marketplace';

const ALLOWED_STATE_KEYS = new Set([
  'products',
  'farmers',
  'orders',
  'banners',
  'reviews',
  'tickets',
  'deliveryTasks',
  'subscriptions',
  'notifications',
  'addresses',
  'wishlist',
  'cart',
  'savedForLater',
  'coinsBalance',
  'followedFarmers',
  'couponCode',
  'pinCode',
  'locale',
  'regionCode',
]);

interface RawProduct {
  id?: unknown;
  name?: unknown;
  category?: unknown;
  price?: unknown;
  priceInr?: unknown;
  unit?: unknown;
  unitLabel?: unknown;
  baseUnit?: unknown;
  stockQty?: unknown;
  stock?: unknown;
  farmerId?: unknown;
  organic?: unknown;
}

interface RawOrder {
  id?: unknown;
  status?: unknown;
  total?: unknown;
  totalInr?: unknown;
  currency?: unknown;
  paymentMethod?: unknown;
  transactionRef?: unknown;
  customerEmail?: unknown;
}

function readFiniteNumber(primary: unknown, fallback: unknown, defaultValue = 0): number {
  const first = Number(primary);
  if (primary !== undefined && primary !== null && Number.isFinite(first)) return first;
  const second = Number(fallback);
  if (fallback !== undefined && fallback !== null && Number.isFinite(second)) return second;
  return defaultValue;
}

function sanitizePayload(raw: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(raw)) {
    if (ALLOWED_STATE_KEYS.has(key)) {
      out[key] = value;
    }
  }
  return out;
}

export async function loadMarketplaceState(): Promise<{ payload: Record<string, unknown> | null; updatedAt: string | null }> {
  try {
    const rows = await db
      .select({
        payload: appState.payload,
        updatedAt: appState.updatedAt,
      })
      .from(appState)
      .where(eq(appState.scope, MARKETPLACE_SCOPE))
      .limit(1);

    if (!rows[0]) {
      return { payload: null, updatedAt: null };
    }
    const payload =
      rows[0].payload && typeof rows[0].payload === 'object'
        ? (rows[0].payload as Record<string, unknown>)
        : null;
    return {
      payload,
      updatedAt: rows[0].updatedAt ? rows[0].updatedAt.toISOString() : null,
    };
  } catch (error) {
    console.error('Database loadMarketplaceState failed:', error);
    throw new Error('Failed to load marketplace data. Please try again later.', { cause: error });
  }
}

export async function saveMarketplaceState(
  rawPayload: Record<string, unknown>,
  actorEmail?: string,
): Promise<{ ok: boolean; updatedAt: string }> {
  const now = new Date();
  const payload = sanitizePayload(rawPayload);

  try {
    await db
      .insert(appState)
      .values({
        scope: MARKETPLACE_SCOPE,
        payload,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: appState.scope,
        set: {
          payload,
          updatedAt: now,
        },
      });

    if (Array.isArray(payload.products)) {
      for (const item of payload.products as RawProduct[]) {
        if (!item || typeof item.id !== 'string' || typeof item.name !== 'string') continue;
        // Support both frontend Product fields (priceInr, stock, unitLabel/baseUnit)
        // and legacy normalized fields (price, stockQty, unit).
        const resolvedPrice = Math.max(0, readFiniteNumber(item.priceInr, item.price, 0));
        const resolvedStock = Math.max(0, Math.round(readFiniteNumber(item.stock, item.stockQty, 0)));
        const resolvedUnit =
          typeof item.unitLabel === 'string' && item.unitLabel.trim()
            ? item.unitLabel.trim()
            : typeof item.unit === 'string' && item.unit.trim()
              ? item.unit.trim()
              : typeof item.baseUnit === 'string' && item.baseUnit.trim()
                ? item.baseUnit.trim()
                : '1 kg';
        const resolvedCategory =
          typeof item.category === 'string' && item.category.trim() ? item.category.trim() : 'Produce';
        const resolvedFarmerId =
          typeof item.farmerId === 'string' && item.farmerId.trim() ? item.farmerId.trim() : 'unknown';

        await db
          .insert(products)
          .values({
            id: item.id,
            name: item.name,
            category: resolvedCategory,
            price: resolvedPrice,
            unit: resolvedUnit,
            stockQty: resolvedStock,
            farmerId: resolvedFarmerId,
            organic: Boolean(item.organic),
            data: item,
            updatedAt: now,
          })
          .onConflictDoUpdate({
            target: products.id,
            set: {
              name: item.name,
              category: resolvedCategory,
              price: resolvedPrice,
              unit: resolvedUnit,
              stockQty: resolvedStock,
              farmerId: resolvedFarmerId,
              organic: Boolean(item.organic),
              data: item,
              updatedAt: now,
            },
          });
      }
    }

    if (Array.isArray(payload.orders)) {
      for (const item of payload.orders as RawOrder[]) {
        if (!item || typeof item.id !== 'string') continue;
        // Support both frontend Order totalInr and legacy total fields.
        const resolvedTotal = Math.max(0, readFiniteNumber(item.totalInr, item.total, 0));
        const resolvedStatus =
          typeof item.status === 'string' && item.status.trim() ? item.status.trim() : 'placed';
        const resolvedCurrency =
          typeof item.currency === 'string' && item.currency.trim() ? item.currency.trim() : 'INR';
        const resolvedPaymentMethod =
          typeof item.paymentMethod === 'string' && item.paymentMethod.trim()
            ? item.paymentMethod.trim()
            : 'UPI';

        await db
          .insert(orders)
          .values({
            id: item.id,
            status: resolvedStatus,
            total: resolvedTotal,
            currency: resolvedCurrency,
            paymentMethod: resolvedPaymentMethod,
            transactionRef: typeof item.transactionRef === 'string' ? item.transactionRef : null,
            customerEmail:
              typeof item.customerEmail === 'string'
                ? item.customerEmail
                : actorEmail ?? null,
            data: item,
            updatedAt: now,
          })
          .onConflictDoUpdate({
            target: orders.id,
            set: {
              status: resolvedStatus,
              total: resolvedTotal,
              currency: resolvedCurrency,
              paymentMethod: resolvedPaymentMethod,
              transactionRef: typeof item.transactionRef === 'string' ? item.transactionRef : null,
              data: item,
              updatedAt: now,
            },
          });
      }
    }

    return { ok: true, updatedAt: now.toISOString() };
  } catch (error) {
    console.error('Database saveMarketplaceState failed:', error);
    throw new Error('Failed to save marketplace data. Please try again later.', { cause: error });
  }
}
