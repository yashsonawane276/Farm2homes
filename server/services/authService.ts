/**
 * ============================================================================
 * SECTION: AUTH & SESSION BUSINESS LOGIC (POSTGRESQL-BACKED)
 * FILE:    server/services/authService.ts
 * PURPOSE: Salted scrypt password hashing, role-isolated accounts, Firebase Google Sign-In sync, and revocable PostgreSQL sessions.
 * API/ENV: Uses PostgreSQL `users` & `sessions` tables via Drizzle ORM and ADMIN_PASSCODE from server/config/env.ts.
 * EDIT:    Extend user roles or session TTL here.
 * ============================================================================
 */
import { eq, lt } from 'drizzle-orm';
import { db } from '../../src/db/index.ts';
import { sessions, users } from '../../src/db/schema.ts';
import { getOrCreateFirebaseUser } from '../../src/db/users.ts';
import { env } from '../config/env.ts';
import {
  hashPassword,
  randomId,
  randomToken,
  safeCompareString,
  signSessionId,
  verifyAndExtractSessionId,
  verifyPassword,
} from '../utils/crypto.ts';

export type AuthRole = 'customer' | 'farmer' | 'admin' | 'delivery';

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: AuthRole;
}

export interface ActiveSession {
  userId: string;
  role: AuthRole;
  name: string;
  email: string;
  expiresAt: number;
}

export interface AuthResult<T> {
  ok: boolean;
  status: number;
  data?: T;
  error?: string;
}

const VALID_ROLES = new Set<AuthRole>(['customer', 'farmer', 'admin', 'delivery']);
const REGISTERABLE_ROLES = new Set<AuthRole>(['customer', 'farmer', 'delivery']);
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;

function userKey(role: AuthRole, email: string): string {
  return `${role}:${email.trim().toLowerCase()}`;
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

async function hasRegisteredAdmin(): Promise<boolean> {
  const rows = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.role, 'admin'))
    .limit(1);
  return rows.length > 0;
}

async function issueSession(dbUserId: number, user: PublicUser): Promise<string> {
  const sessionId = randomToken(24);
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

  await db.insert(sessions).values({
    sessionId,
    userId: dbUserId,
    role: user.role,
    name: user.name,
    email: user.email,
    expiresAt,
  });

  // Opportunistic cleanup of expired sessions
  db.delete(sessions).where(lt(sessions.expiresAt, new Date())).catch(() => {});

  return signSessionId(sessionId);
}

export async function getAuthStatus() {
  const envAdminActive = env.adminPasscode.length > 0;
  try {
    const allUsers = await db.select({ id: users.id, role: users.role }).from(users);
    const hasAdmin = allUsers.some((u) => u.role === 'admin');
    return {
      adminConfigured: envAdminActive || hasAdmin,
      envAdminActive,
      usersCount: allUsers.length,
    };
  } catch (error) {
    console.error('Database getAuthStatus failed:', error);
    return {
      adminConfigured: envAdminActive,
      envAdminActive,
      usersCount: 0,
    };
  }
}

export async function listRegisteredUsers(): Promise<Array<PublicUser & { authProvider: string; createdAt: string }>> {
  try {
    const rows = await db
      .select({
        uid: users.uid,
        name: users.name,
        email: users.email,
        role: users.role,
        authProvider: users.authProvider,
        createdAt: users.createdAt,
      })
      .from(users);

    return rows.map((r) => ({
      id: r.uid,
      name: r.name,
      email: r.email,
      role: (VALID_ROLES.has(r.role as AuthRole) ? r.role : 'customer') as AuthRole,
      authProvider: r.authProvider,
      createdAt: r.createdAt.toISOString(),
    }));
  } catch (error) {
    console.error('Database listRegisteredUsers failed:', error);
    throw new Error('Failed to load registered users.', { cause: error });
  }
}

export async function resolveSessionFromToken(
  token: string,
): Promise<{ sessionId: string; session: ActiveSession } | null> {
  const sessionId = verifyAndExtractSessionId(token);
  if (!sessionId) return null;

  try {
    const rows = await db
      .select({
        sessionId: sessions.sessionId,
        userId: users.uid,
        role: sessions.role,
        name: sessions.name,
        email: sessions.email,
        expiresAt: sessions.expiresAt,
      })
      .from(sessions)
      .innerJoin(users, eq(sessions.userId, users.id))
      .where(eq(sessions.sessionId, sessionId))
      .limit(1);

    const row = rows[0];
    if (!row) return null;
    if (row.expiresAt.getTime() < Date.now()) {
      await db.delete(sessions).where(eq(sessions.sessionId, sessionId));
      return null;
    }

    return {
      sessionId: row.sessionId,
      session: {
        userId: row.userId,
        role: (VALID_ROLES.has(row.role as AuthRole) ? row.role : 'customer') as AuthRole,
        name: row.name,
        email: row.email,
        expiresAt: row.expiresAt.getTime(),
      },
    };
  } catch (error) {
    console.error('Database resolveSessionFromToken failed:', error);
    return null;
  }
}

export async function revokeSession(sessionId: string): Promise<void> {
  try {
    await db.delete(sessions).where(eq(sessions.sessionId, sessionId));
  } catch (error) {
    console.error('Database revokeSession failed:', error);
  }
}

export async function registerUser(input: {
  name?: unknown;
  email?: unknown;
  password?: unknown;
  role?: unknown;
}): Promise<AuthResult<{ token: string; user: PublicUser }>> {
  const rawName = typeof input.name === 'string' ? input.name.trim() : '';
  const rawEmail = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
  const rawPassword = typeof input.password === 'string' ? input.password : '';
  const rawRole = typeof input.role === 'string' ? input.role.trim().toLowerCase() : 'customer';

  if (!REGISTERABLE_ROLES.has(rawRole as AuthRole)) {
    return {
      ok: false,
      status: 403,
      error: 'Admin accounts cannot be self-registered here. Use the Admin setup or login flow.',
    };
  }
  if (rawName.length < 2 || rawName.length > 80) {
    return { ok: false, status: 400, error: 'Please enter your full name (2–80 characters).' };
  }
  if (!isValidEmail(rawEmail)) {
    return { ok: false, status: 400, error: 'Please enter a valid email address.' };
  }
  if (rawPassword.length < 6 || rawPassword.length > 128) {
    return { ok: false, status: 400, error: 'Password must be at least 6 characters long.' };
  }

  const role = rawRole as AuthRole;
  const key = userKey(role, rawEmail);

  try {
    const existing = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.accountKey, key))
      .limit(1);

    if (existing.length > 0) {
      return {
        ok: false,
        status: 409,
        error: `An account for this email already exists in the ${role} panel. Please sign in instead.`,
      };
    }

    const { salt, hash } = hashPassword(rawPassword);
    const uid = randomId('usr');
    const inserted = await db
      .insert(users)
      .values({
        uid,
        accountKey: key,
        name: rawName,
        email: rawEmail,
        role,
        authProvider: 'password',
        passwordSalt: salt,
        passwordHash: hash,
        updatedAt: new Date(),
      })
      .returning({ id: users.id, uid: users.uid, name: users.name, email: users.email, role: users.role });

    const created = inserted[0];
    const publicUser: PublicUser = {
      id: created.uid,
      name: created.name,
      email: created.email,
      role: created.role as AuthRole,
    };
    const token = await issueSession(created.id, publicUser);
    return { ok: true, status: 201, data: { token, user: publicUser } };
  } catch (error) {
    console.error('Database registerUser failed:', error);
    return { ok: false, status: 500, error: 'Could not create account right now. Please try again.' };
  }
}

export async function claimAdmin(input: {
  name?: unknown;
  email?: unknown;
  password?: unknown;
}): Promise<AuthResult<{ token: string; user: PublicUser }>> {
  if (env.adminPasscode) {
    return {
      ok: false,
      status: 403,
      error: 'Admin access is managed by ADMIN_PASSCODE. Please sign in on the Admin tab.',
    };
  }

  try {
    if (await hasRegisteredAdmin()) {
      return {
        ok: false,
        status: 403,
        error: 'An admin account has already been configured. Please sign in with your admin credentials.',
      };
    }

    const rawName = typeof input.name === 'string' ? input.name.trim() : 'Fam2Home Admin';
    const rawEmail = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
    const rawPassword = typeof input.password === 'string' ? input.password : '';

    if (rawName.length < 2 || rawName.length > 80) {
      return { ok: false, status: 400, error: 'Please enter an admin name (2–80 characters).' };
    }
    if (!isValidEmail(rawEmail)) {
      return { ok: false, status: 400, error: 'Please enter a valid admin email address.' };
    }
    if (rawPassword.length < 8 || rawPassword.length > 128) {
      return { ok: false, status: 400, error: 'Admin password must be at least 8 characters long.' };
    }

    const { salt, hash } = hashPassword(rawPassword);
    const uid = randomId('adm');
    const inserted = await db
      .insert(users)
      .values({
        uid,
        accountKey: userKey('admin', rawEmail),
        name: rawName,
        email: rawEmail,
        role: 'admin',
        authProvider: 'password',
        passwordSalt: salt,
        passwordHash: hash,
        updatedAt: new Date(),
      })
      .returning({ id: users.id, uid: users.uid, name: users.name, email: users.email, role: users.role });

    const created = inserted[0];
    const publicUser: PublicUser = {
      id: created.uid,
      name: created.name,
      email: created.email,
      role: 'admin',
    };
    const token = await issueSession(created.id, publicUser);
    return { ok: true, status: 201, data: { token, user: publicUser } };
  } catch (error) {
    console.error('Database claimAdmin failed:', error);
    return { ok: false, status: 500, error: 'Could not configure admin account right now. Please try again.' };
  }
}

export async function loginUser(input: {
  role?: unknown;
  email?: unknown;
  password?: unknown;
}): Promise<AuthResult<{ token: string; user: PublicUser }>> {
  const rawRole = typeof input.role === 'string' ? input.role.trim().toLowerCase() : '';
  const rawEmail = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
  const rawPassword = typeof input.password === 'string' ? input.password : '';

  if (!VALID_ROLES.has(rawRole as AuthRole)) {
    return { ok: false, status: 400, error: 'Please select a valid panel role.' };
  }
  const role = rawRole as AuthRole;

  try {
    if (role === 'admin' && env.adminPasscode && safeCompareString(rawPassword, env.adminPasscode)) {
      const adminEmail = rawEmail && isValidEmail(rawEmail) ? rawEmail : 'admin@fam2home.local';
      const upserted = await db
        .insert(users)
        .values({
          uid: 'adm_env',
          accountKey: 'admin:env',
          name: 'Fam2Home Administrator',
          email: adminEmail,
          role: 'admin',
          authProvider: 'env',
          updatedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: users.uid,
          set: { email: adminEmail, updatedAt: new Date() },
        })
        .returning({ id: users.id, uid: users.uid, name: users.name, email: users.email });

      const publicUser: PublicUser = {
        id: upserted[0].uid,
        name: upserted[0].name,
        email: upserted[0].email,
        role: 'admin',
      };
      const token = await issueSession(upserted[0].id, publicUser);
      return { ok: true, status: 200, data: { token, user: publicUser } };
    }

    if (!isValidEmail(rawEmail) || rawPassword.length === 0) {
      return { ok: false, status: 400, error: 'Enter both your email address and password.' };
    }

    const rows = await db
      .select()
      .from(users)
      .where(eq(users.accountKey, userKey(role, rawEmail)))
      .limit(1);

    const stored = rows[0];
    if (
      !stored ||
      !stored.passwordSalt ||
      !stored.passwordHash ||
      !verifyPassword(rawPassword, stored.passwordSalt, stored.passwordHash)
    ) {
      return {
        ok: false,
        status: 401,
        error: 'Invalid email or password for this panel. Please check your credentials or create an account.',
      };
    }

    const publicUser: PublicUser = {
      id: stored.uid,
      name: stored.name,
      email: stored.email,
      role: stored.role as AuthRole,
    };
    const token = await issueSession(stored.id, publicUser);
    return { ok: true, status: 200, data: { token, user: publicUser } };
  } catch (error) {
    console.error('Database loginUser failed:', error);
    return { ok: false, status: 500, error: 'Sign-in service failed. Please try again shortly.' };
  }
}

export async function loginWithFirebaseUser(params: {
  uid: string;
  email: string;
  name?: string;
  requestedRole?: unknown;
}): Promise<AuthResult<{ token: string; user: PublicUser }>> {
  const rawRole = typeof params.requestedRole === 'string' ? params.requestedRole.trim().toLowerCase() : 'customer';
  // Block self-elevation to admin via Google Sign-In
  const safeRole: AuthRole =
    rawRole === 'farmer' || rawRole === 'delivery' ? rawRole : 'customer';

  try {
    const dbUser = await getOrCreateFirebaseUser({
      uid: params.uid,
      email: params.email,
      name: params.name,
      role: safeRole,
    });

    const publicUser: PublicUser = {
      id: dbUser.uid,
      name: dbUser.name,
      email: dbUser.email,
      role: (dbUser.role === 'admin' ? 'admin' : safeRole) as AuthRole,
    };
    const token = await issueSession(dbUser.id, publicUser);
    return { ok: true, status: 200, data: { token, user: publicUser } };
  } catch (error) {
    console.error('Firebase user sync failed:', error);
    return { ok: false, status: 500, error: 'Could not sync Google account right now. Please try again.' };
  }
}
