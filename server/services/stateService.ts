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

interface RawProduct {
  id?: unknown;
  name?: unknown;
  category?: unknown;
  price?: unknown;
  unit?: unknown;
  stockQty?: unknown;
  farmerId?: unknown;
  organic?: unknown;
}

interface RawOrder {
  id?: unknown;
  status?: unknown;
  total?: unknown;
  currency?: unknown;
  paymentMethod?: unknown;
  transactionRef?: unknown;
  customerEmail?: unknown;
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
  payload: Record<string, unknown>,
  actorEmail?: string,
): Promise<{ ok: boolean; updatedAt: string }> {
  const now = new Date();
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
        await db
          .insert(products)
          .values({
            id: item.id,
            name: item.name,
            category: typeof item.category === 'string' ? item.category : 'Produce',
            price: Number.isFinite(Number(item.price)) ? Number(item.price) : 0,
            unit: typeof item.unit === 'string' ? item.unit : '1 kg',
            stockQty: Number.isFinite(Number(item.stockQty)) ? Math.max(0, Math.round(Number(item.stockQty))) : 0,
            farmerId: typeof item.farmerId === 'string' ? item.farmerId : 'unknown',
            organic: Boolean(item.organic),
            data: item,
            updatedAt: now,
          })
          .onConflictDoUpdate({
            target: products.id,
            set: {
              name: item.name,
              category: typeof item.category === 'string' ? item.category : 'Produce',
              price: Number.isFinite(Number(item.price)) ? Number(item.price) : 0,
              unit: typeof item.unit === 'string' ? item.unit : '1 kg',
              stockQty: Number.isFinite(Number(item.stockQty)) ? Math.max(0, Math.round(Number(item.stockQty))) : 0,
              farmerId: typeof item.farmerId === 'string' ? item.farmerId : 'unknown',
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
        await db
          .insert(orders)
          .values({
            id: item.id,
            status: typeof item.status === 'string' ? item.status : 'Placed',
            total: Number.isFinite(Number(item.total)) ? Number(item.total) : 0,
            currency: typeof item.currency === 'string' ? item.currency : 'INR',
            paymentMethod: typeof item.paymentMethod === 'string' ? item.paymentMethod : 'UPI',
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
              status: typeof item.status === 'string' ? item.status : 'Placed',
              total: Number.isFinite(Number(item.total)) ? Number(item.total) : 0,
              currency: typeof item.currency === 'string' ? item.currency : 'INR',
              paymentMethod: typeof item.paymentMethod === 'string' ? item.paymentMethod : 'UPI',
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
