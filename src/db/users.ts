/**
 * ============================================================================
 * SECTION: USER REPOSITORY (FIREBASE SYNC & ACCOUNT QUERIES)
 * FILE:    src/db/users.ts
 * PURPOSE: Atomic upsert for Firebase Google Sign-In users and sanitized two-layer DB error handling.
 * API/ENV: Reads/writes `users` table in PostgreSQL via Drizzle ORM.
 * EDIT:    Add profile update queries here as user profile fields expand.
 * ============================================================================
 */
import { eq } from 'drizzle-orm';
import { db } from './index.ts';
import { users } from './schema.ts';

export async function getOrCreateFirebaseUser(params: {
  uid: string;
  email: string;
  name?: string;
  role?: string;
}) {
  const safeEmail = params.email.trim().toLowerCase();
  const safeName = (params.name?.trim() || safeEmail.split('@')[0] || 'Fam2Home Member').slice(0, 80);
  const safeRole =
    params.role === 'farmer' || params.role === 'delivery' || params.role === 'admin'
      ? params.role
      : 'customer';
  const accountKey = `firebase:${params.uid}`;

  try {
    const result = await db
      .insert(users)
      .values({
        uid: params.uid,
        accountKey,
        email: safeEmail,
        name: safeName,
        role: safeRole,
        authProvider: 'firebase',
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email: safeEmail,
          name: safeName,
          updatedAt: new Date(),
        },
      })
      .returning({
        id: users.id,
        uid: users.uid,
        email: users.email,
        name: users.name,
        role: users.role,
        authProvider: users.authProvider,
      });

    return result[0];
  } catch (error) {
    console.error('Database user upsert failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function getUserByFirebaseUid(uid: string) {
  try {
    const rows = await db
      .select({
        id: users.id,
        uid: users.uid,
        email: users.email,
        name: users.name,
        role: users.role,
        authProvider: users.authProvider,
      })
      .from(users)
      .where(eq(users.uid, uid))
      .limit(1);
    return rows[0] ?? null;
  } catch (error) {
    console.error('Database user lookup failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}
