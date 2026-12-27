/**
 * ============================================================================
 * SECTION: AUTHENTICATION REST ROUTES (POSTGRESQL + FIREBASE)
 * FILE:    server/routes/authRoutes.ts
 * PURPOSE: Async HTTP handlers for account status, registration, admin claim, login, Firebase Google sync, session check, and logout.
 * API/ENV: GET /api/auth/status | POST /register, /claim-admin, /login, /firebase, /logout | GET /me
 * EDIT:    Update request/response payloads or add password-reset endpoints here.
 * ============================================================================
 */
import { Router } from 'express';
import { adminAuth } from '../../src/lib/firebase-admin.ts';
import {
  claimAdmin,
  getAuthStatus,
  listRegisteredUsers,
  loginUser,
  loginWithFirebaseUser,
  registerUser,
  revokeSession,
} from '../services/authService.ts';
import {
  getAuthenticatedSession,
  getBearerToken,
  requireAuth,
  type AuthenticatedRequest,
} from '../middleware/auth.ts';

export const authRouter = Router();

authRouter.get('/status', async (_req, res) => {
  res.json(await getAuthStatus());
});

authRouter.post('/register', async (req, res) => {
  const result = await registerUser(req.body ?? {});
  if (!result.ok || !result.data) {
    res.status(result.status).json({ error: result.error });
    return;
  }
  res.status(result.status).json(result.data);
});

authRouter.post('/claim-admin', async (req, res) => {
  const result = await claimAdmin(req.body ?? {});
  if (!result.ok || !result.data) {
    res.status(result.status).json({ error: result.error });
    return;
  }
  res.status(result.status).json(result.data);
});

authRouter.post('/login', async (req, res) => {
  const result = await loginUser(req.body ?? {});
  if (!result.ok || !result.data) {
    res.status(result.status).json({ error: result.error });
    return;
  }
  res.status(result.status).json(result.data);
});

authRouter.post('/firebase', async (req, res) => {
  const idToken = getBearerToken(req);
  if (!idToken) {
    res.status(401).json({ error: 'Missing Google sign-in token.' });
    return;
  }

  try {
    const decoded = await adminAuth.verifyIdToken(idToken);
    const result = await loginWithFirebaseUser({
      uid: decoded.uid,
      email: decoded.email ?? '',
      name: decoded.name,
      requestedRole: req.body?.role,
    });
    if (!result.ok || !result.data) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.status(result.status).json(result.data);
  } catch (error) {
    console.error('Error verifying Firebase ID token:', error);
    res.status(401).json({ error: 'Invalid Google sign-in token. Please try again.' });
  }
});

authRouter.get('/me', requireAuth, (req: AuthenticatedRequest, res) => {
  const { session } = req.auth!;
  res.json({
    user: {
      id: session.userId,
      name: session.name,
      email: session.email,
      role: session.role,
    },
  });
});

authRouter.get('/users', requireAuth, async (req: AuthenticatedRequest, res) => {
  if (req.auth?.session.role !== 'admin') {
    res.status(403).json({ error: 'Admin access required to view all registered users.' });
    return;
  }
  try {
    const list = await listRegisteredUsers();
    res.json({ users: list });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Could not fetch users.';
    res.status(500).json({ error: message });
  }
});

authRouter.post('/logout', async (req, res) => {
  const auth = await getAuthenticatedSession(req);
  if (auth && !auth.sessionId.startsWith('firebase:')) {
    await revokeSession(auth.sessionId);
  }
  res.json({ ok: true });
});
