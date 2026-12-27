/**
 * ============================================================================
 * SECTION: MAIN LOGIN SCREEN & PANEL AUTH GATE
 * FILE:    src/components/auth/AuthGate.tsx
 * PURPOSE: Full-screen entry login page, reusable modal/embedded login form for Farmer/Admin/Delivery panels, and active session bar.
 * IMAGES:  /assets/farmtohome/fam2home-logo.png (brand logo), HERO_FARM_IMAGE & FARM_STORY_IMAGE (from ProduceVisual.tsx)
 * API/ENV: authApi (/api/auth/status, /login, /register, /claim-admin)
 * EDIT:    Edit role highlights, login copy, or background harvest imagery here.
 * ============================================================================
 */
import { useEffect, useState } from 'react';
import { Eye, EyeOff, Lock, LogOut, Moon, ShieldCheck, Sun, Tractor, Truck, UserCheck, X } from 'lucide-react';
import type { AuthRole, AuthUser } from '../../types';
import { FARM_STORY_IMAGE, HERO_FARM_IMAGE } from '../storefront/ProduceVisual';
import { authApi } from '../../services/api';
import { signInWithGoogle } from '../../lib/firebase';
import { resolveAssetUrl } from '../../utils/assetUrl';

const ROLE_META: Record<
  AuthRole,
  {
    title: string;
    subtitle: string;
    ctaLabel: string;
    Icon: typeof Lock;
    badgeColor: string;
    highlights: string[];
  }
> = {
  customer: {
    title: 'Customer Account',
    subtitle: 'Sign in to manage household addresses, weekly boxes, rewards, and live order tracking.',
    ctaLabel: 'Sign In to Shop',
    Icon: UserCheck,
    badgeColor: 'bg-[#E8F5E9] text-[#2E7D32]',
    highlights: ['Express 10–30 min farm drops', 'Track harvests live on Google Maps', 'Earn 5% Farm Coins on every order'],
  },
  farmer: {
    title: 'Farmer Portal',
    subtitle: 'Manage daily harvest listings, incoming customer orders, packing checklists, and bank payouts.',
    ctaLabel: 'Sign In to Farmer Portal',
    Icon: Tractor,
    badgeColor: 'bg-[#E8F5E9] text-[#2E7D32]',
    highlights: ['Direct farm-gate pricing control', 'CSV bulk produce upload', 'Twice-weekly bank settlements'],
  },
  admin: {
    title: 'Admin Panel',
    subtitle: 'Authorized governance workspace for farm KYC approvals, listing moderation, refunds, and GMV analytics.',
    ctaLabel: 'Sign In to Admin Panel',
    Icon: ShieldCheck,
    badgeColor: 'bg-[#1F2A24] text-white',
    highlights: ['Farmer compliance review queue', 'Order refund & ticket oversight', 'Live promotion banner manager'],
  },
  delivery: {
    title: 'Delivery Partner Portal',
    subtitle: 'Access assigned hub pickups, multi-stop Google Maps navigation, OTP handover verification, and earnings.',
    ctaLabel: 'Sign In to Delivery Portal',
    Icon: Truck,
    badgeColor: 'bg-[#FFF3EB] text-[#C2410C]',
    highlights: ['Turn-by-turn Google Maps routes', 'QR pickup & OTP drop confirmation', 'Instant per-drop payout ledger'],
  },
};

export interface AuthSession {
  token: string;
  user: AuthUser;
}

interface AuthGateProps {
  role: AuthRole;
  mode?: 'page' | 'modal' | 'embedded';
  onSuccess: (session: AuthSession) => void;
  onClose?: () => void;
}

export function AuthGate({ role, mode = 'page', onSuccess, onClose }: AuthGateProps) {
  const meta = ROLE_META[role];
  const Icon = meta.Icon;

  const [tab, setTab] = useState<'login' | 'register' | 'setup'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [adminStatus, setAdminStatus] = useState<{
    loaded: boolean;
    adminConfigured: boolean;
    envAdminActive: boolean;
  }>({ loaded: role !== 'admin', adminConfigured: true, envAdminActive: false });

  useEffect(() => {
    setError(null);
    if (role !== 'admin') {
      setTab('login');
      return;
    }
    let active = true;
    authApi
      .status()
      .then((res) => {
        if (!active) return;
        if (!res.ok || !res.data) {
          setAdminStatus({ loaded: true, adminConfigured: true, envAdminActive: false });
          return;
        }
        const configured = Boolean(res.data.adminConfigured);
        const envActive = Boolean(res.data.envAdminActive);
        setAdminStatus({ loaded: true, adminConfigured: configured, envAdminActive: envActive });
        if (!configured && !envActive) {
          setTab('setup');
        } else {
          setTab('login');
        }
      })
      .catch(() => {
        if (!active) return;
        setAdminStatus({ loaded: true, adminConfigured: true, envAdminActive: false });
      });
    return () => {
      active = false;
    };
  }, [role]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res =
        tab === 'register'
          ? await authApi.register({ role, name: name.trim(), email: email.trim(), password })
          : tab === 'setup'
            ? await authApi.claimAdmin({
                name: name.trim() || 'Fam2Home Admin',
                email: email.trim(),
                password,
              })
            : await authApi.login({ role, email: email.trim(), password });

      if (!res.ok || !res.data?.token || !res.data?.user) {
        setError(res.error ?? 'Authentication failed. Please try again.');
        return;
      }
      onSuccess({ token: res.data.token, user: res.data.user });
    } catch {
      setError('Unable to reach authentication server. Please retry.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    setLoading(true);
    try {
      const credential = await signInWithGoogle();
      const idToken = await credential.user.getIdToken();
      const res = await authApi.loginWithFirebase(idToken, role);
      if (!res.ok || !res.data?.token || !res.data?.user) {
        setError(res.error ?? 'Could not sign in with Google. Please try again.');
        return;
      }
      onSuccess({ token: res.data.token, user: res.data.user });
    } catch (err) {
      const msg =
        err instanceof Error && err.message.includes('popup-closed-by-user')
          ? 'Google sign-in was cancelled.'
          : 'Google sign-in failed or popup was blocked. Please allow popups or use email sign-in.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const card = (
    <div className="relative w-full max-w-4xl rounded-3xl overflow-hidden bg-[var(--f2h-surface)] border border-[var(--f2h-border)] shadow-2xl grid grid-cols-1 md:grid-cols-12">
      {mode === 'modal' && onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Close sign in dialog"
          className="absolute top-4 end-4 z-20 w-9 h-9 rounded-full bg-[var(--f2h-surface)]/90 border border-[var(--f2h-border)] flex items-center justify-center text-[var(--f2h-ink)] hover:bg-[var(--f2h-surface-muted)] cursor-pointer"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      )}

      {/* Editorial photo panel */}
      <div className="relative md:col-span-5 min-h-[200px] md:min-h-[460px] flex flex-col justify-between p-7 text-white overflow-hidden">
        {/*
          PICTURE SECTION: Login Card Brand Backdrop & Logo
          Backdrop: FARM_STORY_IMAGE (defined in src/components/storefront/ProduceVisual.tsx)
          Logo:     /public/assets/farmtohome/fam2home-logo.png
        */}
        <img
          src={FARM_STORY_IMAGE}
          alt="Fresh morning produce harvest from Fam2Home partner farms"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#122618]/92 via-[#122618]/65 to-[#122618]/40" aria-hidden="true" />
        <div className="relative z-10 flex items-center gap-2">
          <img
            src={resolveAssetUrl('assets/farmtohome/fam2home-logo.png')}
            alt="Fam2Home"
            className="w-9 h-9 rounded-lg bg-white p-0.5 object-contain"
          />
          <span className="text-lg font-extrabold tracking-tight">
            Fam<span className="text-[#FF6B1A]">2</span>Home
          </span>
        </div>

        <div className="relative z-10 space-y-3 mt-8">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full bg-white/15 backdrop-blur border border-white/25">
            <Lock className="w-3.5 h-3.5" aria-hidden="true" />
            Protected Workspace
          </span>
          <h2 className="text-2xl font-extrabold leading-tight">{meta.title}</h2>
          <ul className="space-y-2 text-xs text-white/90 pt-1">
            {meta.highlights.map((h) => (
              <li key={h} className="flex items-start gap-2">
                <span className="mt-1 w-1.5 h-1.5 rounded-full bg-[#81C784] shrink-0" aria-hidden="true" />
                <span>{h}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Form panel */}
      <div className="md:col-span-7 p-6 sm:p-9 flex flex-col justify-center gap-5">
        <div className="space-y-1.5">
          <span className={`inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-lg ${meta.badgeColor}`}>
            <Icon className="w-3.5 h-3.5" aria-hidden="true" />
            {meta.title}
          </span>
          <h1 className="text-2xl font-extrabold text-[var(--f2h-ink)]">
            {tab === 'setup'
              ? 'First-Time Admin Setup'
              : tab === 'register'
                ? `Create ${meta.title.replace(' Account', '').replace(' Portal', '').replace(' Panel', '')} Account`
                : `Sign In to ${meta.title}`}
          </h1>
          <p className="text-sm text-[var(--f2h-ink-muted)] leading-relaxed">
            {tab === 'setup'
              ? 'No admin account exists yet. Set your credentials below once to lock down the Admin Panel.'
              : meta.subtitle}
          </p>
        </div>

        {/* Tabs */}
        {role !== 'admin' ? (
          <div className="grid grid-cols-2 p-1 rounded-xl bg-[var(--f2h-surface-muted)] border border-[var(--f2h-border)]">
            <button
              type="button"
              onClick={() => {
                setTab('login');
                setError(null);
              }}
              className={`min-h-[38px] rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                tab === 'login'
                  ? 'bg-[var(--f2h-surface)] text-[#2E7D32] shadow-xs'
                  : 'text-[var(--f2h-ink-muted)] hover:text-[var(--f2h-ink)]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('register');
                setError(null);
              }}
              className={`min-h-[38px] rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                tab === 'register'
                  ? 'bg-[var(--f2h-surface)] text-[#2E7D32] shadow-xs'
                  : 'text-[var(--f2h-ink-muted)] hover:text-[var(--f2h-ink)]'
              }`}
            >
              Create Account
            </button>
          </div>
        ) : (
          adminStatus.loaded &&
          !adminStatus.adminConfigured &&
          !adminStatus.envAdminActive && (
            <div className="rounded-xl bg-[#FFF7ED] border border-[#FDBA74] px-3.5 py-2.5 text-xs text-[#9A3412]">
              One-time setup mode is active because no admin credentials have been configured yet.
              Once claimed, registration locks permanently.
            </div>
          )
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {(tab === 'register' || tab === 'setup') && (
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-[var(--f2h-ink)]">Full Name</span>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={role === 'farmer' ? 'Ramesh Deshmukh' : role === 'delivery' ? 'Rohan Shinde' : 'Your full name'}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[var(--f2h-bg)] border border-[var(--f2h-border)] text-sm text-[var(--f2h-ink)] focus:border-[#2E7D32] focus:outline-none"
              />
            </label>
          )}

          <label className="block space-y-1">
            <span className="text-xs font-semibold text-[var(--f2h-ink)]">
              {role === 'admin' && adminStatus.envAdminActive ? 'Admin Email (optional with passcode)' : 'Email Address'}
            </span>
            <input
              type="email"
              required={!(role === 'admin' && adminStatus.envAdminActive)}
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={`you@${role === 'farmer' ? 'farm' : 'example'}.com`}
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[var(--f2h-bg)] border border-[var(--f2h-border)] text-sm text-[var(--f2h-ink)] focus:border-[#2E7D32] focus:outline-none"
            />
          </label>

          <label className="block space-y-1">
            <span className="text-xs font-semibold text-[var(--f2h-ink)]">
              {role === 'admin' && adminStatus.envAdminActive ? 'Admin Passcode or Password' : 'Password'}
            </span>
            <div className="relative">
              <input
                type={showPwd ? 'text' : 'password'}
                required
                minLength={tab === 'setup' ? 8 : tab === 'register' ? 6 : 1}
                autoComplete={tab === 'login' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={
                  tab === 'setup'
                    ? 'Create strong password (8+ chars)'
                    : tab === 'register'
                      ? 'Minimum 6 characters'
                      : 'Enter your password'
                }
                className="w-full min-h-[44px] ps-3.5 pe-11 rounded-xl bg-[var(--f2h-bg)] border border-[var(--f2h-border)] text-sm text-[var(--f2h-ink)] focus:border-[#2E7D32] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPwd((v) => !v)}
                aria-label={showPwd ? 'Hide password' : 'Show password'}
                className="absolute end-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center text-[var(--f2h-ink-muted)] hover:bg-[var(--f2h-surface-muted)] cursor-pointer"
              >
                {showPwd ? <EyeOff className="w-4 h-4" aria-hidden="true" /> : <Eye className="w-4 h-4" aria-hidden="true" />}
              </button>
            </div>
          </label>

          {error && (
            <div role="alert" className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] px-3.5 py-2.5 text-xs font-medium text-[#B91C1C]">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="btn-primary-green w-full min-h-[46px] rounded-xl bg-[#2E7D32] hover:bg-[#256628] text-white font-bold text-sm cursor-pointer disabled:opacity-60 shadow-sm"
          >
            {loading
              ? 'Verifying...'
              : tab === 'setup'
                ? 'Claim & Enter Admin Panel'
                : tab === 'register'
                  ? `Create Account & Continue`
                  : meta.ctaLabel}
          </button>

          {role !== 'admin' && (
            <>
              <div className="relative flex items-center py-0.5">
                <div className="flex-grow border-t border-[var(--f2h-border)]" />
                <span className="shrink-0 mx-3 text-[11px] font-medium text-[var(--f2h-ink-subtle)] uppercase tracking-wider">
                  or
                </span>
                <div className="flex-grow border-t border-[var(--f2h-border)]" />
              </div>

              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={loading}
                className="w-full min-h-[44px] rounded-xl bg-[var(--f2h-surface)] hover:bg-[var(--f2h-surface-muted)] border border-[var(--f2h-border)] text-[var(--f2h-ink)] font-semibold text-sm flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-60 transition-colors"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
                Continue with Google
              </button>
            </>
          )}
        </form>

        <p className="text-[11px] text-[var(--f2h-ink-subtle)] leading-relaxed">
          Passwords are salted and securely hashed on the server. Accounts and marketplace data are saved securely in PostgreSQL.
        </p>
      </div>
    </div>
  );

  if (mode === 'modal') {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`${meta.title} authentication`}
        className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
      >
        {card}
      </div>
    );
  }

  if (mode === 'embedded') {
    return <div className="w-full flex justify-center">{card}</div>;
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 flex justify-center">
      {card}
    </div>
  );
}

export function PanelSessionBar({
  user,
  onLogout,
  loggingOut,
}: {
  user: AuthUser;
  onLogout: () => void;
  loggingOut?: boolean;
}) {
  const roleLabel: Record<AuthRole, string> = {
    customer: 'Customer',
    farmer: 'Farmer Portal',
    admin: 'Admin Panel',
    delivery: 'Delivery Partner',
  };

  return (
    <div className="bg-[var(--f2h-surface)] border-b border-[var(--f2h-border)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 font-bold px-2.5 py-1 rounded-lg bg-[var(--f2h-primary-light)] text-[#2E7D32]">
            <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
            {roleLabel[user.role]}
          </span>
          <span className="font-semibold text-[var(--f2h-ink)]">{user.name}</span>
          <span className="text-[var(--f2h-ink-muted)] hidden sm:inline">({user.email})</span>
        </div>

        <button
          type="button"
          onClick={onLogout}
          disabled={loggingOut}
          className="btn-tactile min-h-[34px] inline-flex items-center gap-1.5 px-3.5 rounded-lg border border-[#C62828]/35 text-[#C62828] hover:bg-[#FEF2F2] font-semibold cursor-pointer disabled:opacity-60"
        >
          <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
          {loggingOut ? 'Signing out...' : 'Log Out'}
        </button>
      </div>
    </div>
  );
}

const ROLE_TABS: Array<{ id: AuthRole; label: string; Icon: typeof UserCheck }> = [
  { id: 'customer', label: 'Customer', Icon: UserCheck },
  { id: 'farmer', label: 'Farmer', Icon: Tractor },
  { id: 'delivery', label: 'Delivery Partner', Icon: Truck },
  { id: 'admin', label: 'Admin', Icon: ShieldCheck },
];

export function MainLoginScreen({
  darkMode,
  onToggleDark,
  onSuccess,
  onEnterPreview,
}: {
  darkMode: boolean;
  onToggleDark: () => void;
  onSuccess: (session: AuthSession) => void;
  onEnterPreview?: () => void;
}) {
  const [selectedRole, setSelectedRole] = useState<AuthRole>('customer');
  const [backendOffline, setBackendOffline] = useState(false);

  useEffect(() => {
    let active = true;
    authApi
      .status()
      .then((res) => {
        if (!active) return;
        if (!res.ok && res.isStaticFallback) {
          setBackendOffline(true);
        }
      })
      .catch(() => {
        if (!active) return;
        setBackendOffline(true);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="relative isolate min-h-screen flex flex-col justify-between overflow-x-hidden bg-[#102216]">
      {/* Real full-bleed farm photography background */}
      <img
        src={HERO_FARM_IMAGE}
        alt="Fresh organic farm harvest table at sunrise"
        className="absolute inset-0 w-full h-full object-cover object-center z-0"
      />
      <div
        className="absolute inset-0 bg-gradient-to-br from-[#0F2416]/85 via-[#152E1D]/74 to-[#0E1E14]/90 z-0"
        aria-hidden="true"
      />

      {/* Minimal entry website header */}
      <header className="relative z-10 max-w-6xl w-full mx-auto px-4 sm:px-6 py-5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5 text-white">
          {/*
            PICTURE SECTION: Main Entry Header Logo
            File path: /public/assets/farmtohome/fam2home-logo.png
          */}
          <img
            src={resolveAssetUrl('assets/farmtohome/fam2home-logo.png')}
            alt="Fam2Home logo"
            className="w-10 h-10 object-contain rounded-xl bg-white p-0.5 shadow-md"
          />
          <div>
            <div className="text-xl font-extrabold tracking-tight leading-none">
              Fam<span className="text-[#FF6B1A]">2</span>Home
            </div>
            <div className="text-xs text-white/80 mt-0.5">
              Fresh from Farmers, Direct to Your Home.
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleDark}
          aria-label={darkMode ? 'Switch to light theme' : 'Switch to dark theme'}
          className="btn-tactile min-h-[40px] min-w-[40px] rounded-xl bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/25 text-white flex items-center justify-center cursor-pointer"
        >
          {darkMode ? <Sun className="w-4 h-4" aria-hidden="true" /> : <Moon className="w-4 h-4" aria-hidden="true" />}
        </button>
      </header>

      {/* Main unified login card with role picker */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 sm:px-6 py-6 gap-5">
        <div className="text-center text-white space-y-1.5 max-w-xl">
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
            Welcome to Fam<span className="text-[#FF6B1A]">2</span>Home
          </h1>
          <p className="text-sm sm:text-base text-white/85">
            Sign in once below to enter the storefront, farmer portal, delivery view, or admin panel.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Choose account type to sign in"
          className="inline-flex flex-wrap justify-center gap-1.5 p-1.5 rounded-2xl bg-black/35 backdrop-blur-md border border-white/20"
        >
          {ROLE_TABS.map(({ id, label, Icon }) => {
            const active = selectedRole === id;
            return (
              <button
                key={id}
                role="tab"
                aria-selected={active}
                type="button"
                onClick={() => setSelectedRole(id)}
                className={`btn-tactile min-h-[40px] inline-flex items-center gap-2 px-4 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap cursor-pointer transition-all ${
                  active
                    ? 'bg-[#FF6B1A] text-white shadow-md'
                    : 'text-white/90 hover:bg-white/15'
                }`}
              >
                <Icon className="w-4 h-4" aria-hidden="true" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        <div className="w-full max-w-4xl">
          <AuthGate key={selectedRole} role={selectedRole} mode="embedded" onSuccess={onSuccess} />
        </div>

        {backendOffline && onEnterPreview && (
          <div className="w-full max-w-4xl rounded-2xl bg-black/45 backdrop-blur-md border border-white/25 px-5 py-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-white">
            <div className="text-center sm:text-left">
              <p className="text-sm font-bold">Static Hosting Preview Available</p>
              <p className="text-xs text-white/80">
                The Node.js backend API is not connected on this static deployment. Browse the full storefront now using local data.
              </p>
            </div>
            <button
              type="button"
              onClick={onEnterPreview}
              className="btn-primary-orange shrink-0 min-h-[42px] px-5 rounded-xl bg-[#FF6B1A] hover:bg-[#e55a0e] text-white text-sm font-bold cursor-pointer shadow-md whitespace-nowrap"
            >
              Explore Storefront Preview
            </button>
          </div>
        )}
      </main>

      <footer className="relative z-10 text-center text-xs text-white/70 px-4 py-4">
        © 2026 Fam2Home Marketplace · Secure Server-Verified Access
      </footer>
    </div>
  );
}
