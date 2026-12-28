/**
 * ============================================================================
 * SECTION: MULTI-ROLE SPLIT-SCREEN LOGIN & AUTH GATE
 * FILE:    src/components/auth/AuthGate.tsx
 * PURPOSE: Distinct split-screen login experiences for Customer, Farmer, Delivery Partner, and Admin roles, preserving all PostgreSQL, Firebase Google Sign-In, and one-time Admin setup auth flows.
 * IMAGES:  Managed via src/components/auth/roleLoginConfig.ts (4 realistic role photos) + /assets/farmtohome/fam2home-logo.png
 * API/ENV: authApi (/api/auth/status, /login, /register, /claim-admin, /firebase, /logout)
 * EDIT:    Adjust layout or shared form behavior here; customize per-role photos and copy in roleLoginConfig.ts.
 * ============================================================================
 */
import { useEffect, useState } from 'react';
import { Eye, EyeOff, Lock, LogOut, Moon, ShieldCheck, Sun, X } from 'lucide-react';
import type { AuthRole, AuthUser } from '../../types';
import { authApi } from '../../services/api';
import { signInWithGoogle } from '../../lib/firebase';
import { resolveAssetUrl } from '../../utils/assetUrl';
import {
  ROLE_LOGIN_CONFIG,
  ROLE_LOGIN_ORDER,
  type RoleLoginTheme,
} from './roleLoginConfig';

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

const SHORT_TAB_LABELS: Record<AuthRole, string> = {
  customer: 'Customer',
  farmer: 'Farmer',
  delivery: 'Delivery',
  admin: 'Admin',
};

function BrandLockup({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-3 text-white">
      <div className="bg-white/95 rounded-2xl px-2 py-1.5 shadow-sm shrink-0 flex items-center justify-center">
        <img
          src={resolveAssetUrl('assets/farmtohome/fam2home-logo.png')}
          alt="Fam2Home logo"
          width={512}
          height={423}
          className={`${compact ? 'h-9 sm:h-10' : 'h-10 sm:h-12'} w-auto aspect-[512/423] max-w-none object-contain`}
        />
      </div>
      <div className="min-w-0">
        <div className={`${compact ? 'text-lg sm:text-xl' : 'text-xl sm:text-[22px]'} font-extrabold tracking-tight leading-none whitespace-nowrap`}>
          Fam<span className="text-[#FF8F00]">2</span>Home
        </div>
        {!compact && (
          <p className="text-xs text-white/85 mt-1 truncate">
            Fresh from farmers, direct to your home.
          </p>
        )}
      </div>
    </div>
  );
}

function RolePhotoLayer({
  theme,
  active = true,
  eager = true,
}: {
  theme: RoleLoginTheme;
  active?: boolean;
  eager?: boolean;
}) {
  const [failed, setFailed] = useState(false);

  return (
    <div
      aria-hidden={!active}
      className={`absolute inset-0 transition-opacity duration-500 ease-out ${
        active ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
      }`}
    >
      {/* Fallback atmospheric gradient if photography fails to load */}
      <div className={`absolute inset-0 ${theme.fallbackGradientClass}`} />
      {!failed && (
        <img
          src={theme.imageUrl}
          alt={active ? theme.imageAlt : ''}
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className={`absolute inset-0 w-full h-full object-cover ${theme.objectPositionClass} transition-transform duration-700 ease-out ${
            active ? 'scale-100' : 'scale-[1.03]'
          }`}
        />
      )}
      <div className={`absolute inset-0 ${theme.scrimClass}`} aria-hidden="true" />
      <div
        className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-black/60 via-black/22 to-transparent pointer-events-none"
        aria-hidden="true"
      />
    </div>
  );
}

function RoleShowcaseCopy({
  theme,
  compact = false,
}: {
  theme: RoleLoginTheme;
  compact?: boolean;
}) {
  const Icon = theme.Icon;
  return (
    <div key={theme.id} className="relative z-20 text-white animate-fade-up">
      <div className="flex items-center gap-2 text-xs font-semibold tracking-wide text-white/85 mb-2.5">
        <Icon className="w-4 h-4 text-white/90 shrink-0" aria-hidden="true" />
        <span>{theme.eyebrow}</span>
        <span aria-hidden="true" className="text-white/40">·</span>
        <span className="text-white/75">Fam2Home</span>
      </div>

      <h2
        className={`font-extrabold tracking-tight leading-[1.12] text-balance ${
          compact
            ? 'text-2xl sm:text-3xl max-w-md'
            : 'text-[clamp(2rem,3vw,2.85rem)] max-w-xl'
        }`}
      >
        {theme.welcomeHeadline}
      </h2>

      <p
        className={`text-white/85 leading-relaxed mt-2 sm:mt-3 ${
          compact ? 'hidden sm:block text-xs sm:text-sm max-w-md' : 'hidden sm:block text-sm sm:text-base max-w-lg'
        }`}
      >
        {theme.welcomeDescription}
      </p>

      {/* Clean hairline-separated editorial highlight strip (zero pill boxes) */}
      <div
        className={`hidden sm:grid ${
          compact ? 'sm:grid-cols-3 gap-3 mt-5 pt-4' : 'sm:grid-cols-3 gap-5 mt-8 pt-6'
        } border-t border-white/20`}
      >
        {theme.highlights.map((item) => (
          <div key={item.label} className="space-y-0.5 min-w-0">
            <div className="text-xs font-bold text-white tracking-tight">
              {item.label}
            </div>
            <div className="text-[11px] sm:text-xs text-white/75 leading-snug">
              {item.detail}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function RoleAuthForm({
  role,
  onSuccess,
  showRoleHeader = true,
}: {
  role: AuthRole;
  onSuccess: (session: AuthSession) => void;
  showRoleHeader?: boolean;
}) {
  const theme = ROLE_LOGIN_CONFIG[role];
  const Icon = theme.Icon;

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
        setTab(!configured && !envActive ? 'setup' : 'login');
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

  const headingText =
    tab === 'setup'
      ? 'First-time admin setup'
      : tab === 'register'
        ? theme.registerHeading
        : theme.formHeading;

  const descriptionText =
    tab === 'setup'
      ? 'No admin account exists yet. Set your credentials below once to lock down the Admin Panel.'
      : theme.subtitle;

  return (
    <div className="space-y-5 animate-fade-up">
      {showRoleHeader && (
        <div className="space-y-1.5">
          <div className={`flex items-center gap-1.5 text-xs font-bold tracking-tight ${theme.formAccentTextClass}`}>
            <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{theme.title}</span>
            {role === 'admin' && (
              <>
                <span aria-hidden="true" className="text-[var(--f2h-ink-subtle)]">·</span>
                <span className="inline-flex items-center gap-1 text-[var(--f2h-ink-subtle)] font-medium">
                  <Lock className="w-3 h-3" aria-hidden="true" />
                  Protected
                </span>
              </>
            )}
          </div>
          <h1 className="text-2xl sm:text-[26px] font-extrabold tracking-tight text-[var(--f2h-ink)] leading-tight">
            {headingText}
          </h1>
          <p className="text-sm text-[var(--f2h-ink-muted)] leading-relaxed">
            {descriptionText}
          </p>
        </div>
      )}

      {/* Mode Switcher */}
      {role !== 'admin' ? (
        <div
          role="tablist"
          aria-label="Authentication mode"
          className="grid grid-cols-2 p-1 rounded-xl bg-[var(--f2h-surface-muted)] border border-[var(--f2h-border)]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'login'}
            onClick={() => {
              setTab('login');
              setError(null);
            }}
            className={`min-h-[40px] rounded-lg text-sm font-semibold transition-all whitespace-nowrap cursor-pointer ${
              tab === 'login'
                ? `bg-[var(--f2h-surface)] shadow-xs ${theme.activeSubTabTextClass}`
                : 'text-[var(--f2h-ink-muted)] hover:text-[var(--f2h-ink)]'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'register'}
            onClick={() => {
              setTab('register');
              setError(null);
            }}
            className={`min-h-[40px] rounded-lg text-sm font-semibold transition-all whitespace-nowrap cursor-pointer ${
              tab === 'register'
                ? `bg-[var(--f2h-surface)] shadow-xs ${theme.activeSubTabTextClass}`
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
          <div className="rounded-xl bg-[#FFF7ED] dark:bg-[#352116] border border-[#FDBA74]/70 dark:border-[#C2410C]/40 px-4 py-3 text-xs text-[#9A3412] dark:text-[#FDBA74] leading-relaxed">
            One-time setup mode is active because no admin credentials have been configured yet.
            Once claimed, registration locks permanently.
          </div>
        )
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {(tab === 'register' || tab === 'setup') && (
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-[var(--f2h-ink)]">Full name</span>
            <input
              type="text"
              required
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={theme.namePlaceholder}
              className={`w-full min-h-[46px] px-3.5 rounded-xl bg-[var(--f2h-bg)] border border-[var(--f2h-border)] text-sm text-[var(--f2h-ink)] placeholder:text-[var(--f2h-ink-subtle)] focus:outline-none transition-colors ${theme.inputFocusClass}`}
            />
          </label>
        )}

        <label className="block space-y-1.5">
          <span className="text-xs font-semibold text-[var(--f2h-ink)]">
            {role === 'admin' && adminStatus.envAdminActive
              ? 'Admin email (optional with passcode)'
              : 'Email address'}
          </span>
          <input
            type="email"
            required={!(role === 'admin' && adminStatus.envAdminActive)}
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={theme.emailPlaceholder}
            className={`w-full min-h-[46px] px-3.5 rounded-xl bg-[var(--f2h-bg)] border border-[var(--f2h-border)] text-sm text-[var(--f2h-ink)] placeholder:text-[var(--f2h-ink-subtle)] focus:outline-none transition-colors ${theme.inputFocusClass}`}
          />
        </label>

        <label className="block space-y-1.5">
          <span className="text-xs font-semibold text-[var(--f2h-ink)]">
            {role === 'admin' && adminStatus.envAdminActive
              ? 'Admin passcode or password'
              : 'Password'}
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
              className={`w-full min-h-[46px] ps-3.5 pe-12 rounded-xl bg-[var(--f2h-bg)] border border-[var(--f2h-border)] text-sm text-[var(--f2h-ink)] placeholder:text-[var(--f2h-ink-subtle)] focus:outline-none transition-colors ${theme.inputFocusClass}`}
            />
            <button
              type="button"
              onClick={() => setShowPwd((v) => !v)}
              aria-label={showPwd ? 'Hide password' : 'Show password'}
              className="absolute end-1.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg flex items-center justify-center text-[var(--f2h-ink-muted)] hover:text-[var(--f2h-ink)] hover:bg-[var(--f2h-surface-muted)] cursor-pointer transition-colors"
            >
              {showPwd ? (
                <EyeOff className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Eye className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </label>

        {error && (
          <div
            role="alert"
            className="rounded-xl bg-[#FEF2F2] dark:bg-[#3A1B1B] border border-[#FECACA] dark:border-[#7F1D1D] px-3.5 py-2.5 text-xs font-medium text-[#B91C1C] dark:text-[#FCA5A5] leading-relaxed"
          >
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className={`w-full min-h-[48px] rounded-xl font-bold text-sm cursor-pointer disabled:opacity-60 whitespace-nowrap ${theme.submitButtonClass}`}
        >
          {loading
            ? 'Verifying...'
            : tab === 'setup'
              ? 'Claim & Enter Admin Panel'
              : tab === 'register'
                ? theme.registerCtaLabel
                : theme.ctaLabel}
        </button>

        {role !== 'admin' && (
          <>
            <div className="relative flex items-center py-1">
              <div className="flex-grow border-t border-[var(--f2h-border)]" />
              <span className="shrink-0 mx-3 text-xs text-[var(--f2h-ink-subtle)]">
                or continue with
              </span>
              <div className="flex-grow border-t border-[var(--f2h-border)]" />
            </div>

            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={loading}
              className="btn-tactile w-full min-h-[46px] rounded-xl bg-[var(--f2h-surface)] hover:bg-[var(--f2h-surface-muted)] border border-[var(--f2h-border)] text-[var(--f2h-ink)] font-semibold text-sm flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-60"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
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
              <span>Continue with Google</span>
            </button>
          </>
        )}
      </form>

      <p className="text-xs text-[var(--f2h-ink-subtle)] leading-relaxed pt-1 flex items-start gap-2">
        <Lock className="w-3.5 h-3.5 mt-0.5 shrink-0 opacity-75" aria-hidden="true" />
        <span>{theme.securityFootnote}</span>
      </p>
    </div>
  );
}

export function AuthGate({ role, mode = 'page', onSuccess, onClose }: AuthGateProps) {
  const theme = ROLE_LOGIN_CONFIG[role];

  useEffect(() => {
    if (mode !== 'modal' || !onClose) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [mode, onClose]);

  if (mode === 'embedded') {
    return (
      <div className="w-full">
        <RoleAuthForm key={role} role={role} onSuccess={onSuccess} />
      </div>
    );
  }

  const card = (
    <div
      className={`relative w-full max-w-5xl rounded-3xl overflow-hidden border border-[var(--f2h-border)] shadow-2xl grid grid-cols-1 md:grid-cols-12 items-stretch ${theme.formSurfaceClass}`}
    >
      {/* Subtle top role identity accent line */}
      <div className={`md:hidden h-1 w-full ${theme.accentBarClass}`} aria-hidden="true" />

      {mode === 'modal' && onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Close sign in dialog"
          className="absolute top-4 end-4 z-30 w-9 h-9 rounded-xl bg-[var(--f2h-surface)]/92 border border-[var(--f2h-border)] flex items-center justify-center text-[var(--f2h-ink)] hover:bg-[var(--f2h-surface-muted)] cursor-pointer transition-colors"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      )}

      {/* Left photographic panel */}
      <div className="relative md:col-span-6 min-h-[210px] sm:min-h-[270px] md:min-h-[580px] flex flex-col justify-between p-5 sm:p-8 lg:p-9 overflow-hidden">
        <RolePhotoLayer theme={theme} active eager />
        <div className="relative z-20">
          <BrandLockup compact />
        </div>
        <div className="relative z-20 mt-10 md:mt-0">
          <RoleShowcaseCopy theme={theme} compact />
        </div>
      </div>

      {/* Right login form panel */}
      <div className="relative md:col-span-6 flex flex-col justify-center">
        <div className={`hidden md:block absolute top-0 inset-x-0 h-1 ${theme.accentBarClass}`} aria-hidden="true" />
        <div className="p-6 sm:p-9 lg:p-11">
          <RoleAuthForm key={role} role={role} onSuccess={onSuccess} />
        </div>
      </div>
    </div>
  );

  if (mode === 'modal') {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`${theme.title} authentication`}
        className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
        onClick={(e) => {
          if (e.target === e.currentTarget && onClose) onClose();
        }}
      >
        {card}
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-14 flex justify-center">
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
          <span className="inline-flex items-center gap-1.5 font-bold px-2.5 py-1 rounded-lg bg-[var(--f2h-primary-light)] text-[#2E7D32] dark:text-[#81C784]">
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
          className="btn-tactile min-h-[34px] inline-flex items-center gap-1.5 px-3.5 rounded-lg border border-[#C62828]/35 text-[#C62828] dark:text-[#FCA5A5] hover:bg-[#FEF2F2] dark:hover:bg-[#3A1B1B] font-semibold cursor-pointer disabled:opacity-60 whitespace-nowrap"
        >
          <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
          {loggingOut ? 'Signing out...' : 'Log Out'}
        </button>
      </div>
    </div>
  );
}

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
  const [selectedRole, setSelectedRole] = useState<AuthRole>(ROLE_LOGIN_ORDER[0]);
  const [backendOffline, setBackendOffline] = useState(false);

  const activeTheme = ROLE_LOGIN_CONFIG[selectedRole];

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
    <div className="min-h-screen w-full grid grid-cols-1 lg:grid-cols-12 items-stretch bg-[var(--f2h-bg)]">
      {/* LEFT: Full-bleed role-specific photography showcase */}
      <aside className="relative lg:col-span-6 xl:col-span-7 min-h-[220px] sm:min-h-[300px] lg:min-h-screen flex flex-col justify-between p-5 sm:p-8 lg:p-12 xl:p-14 overflow-hidden bg-[#102216]">
        {/* Stacked photo layers enable instant, smooth cross-fade on role switches */}
        {ROLE_LOGIN_ORDER.map((roleId) => (
          <RolePhotoLayer
            key={roleId}
            theme={ROLE_LOGIN_CONFIG[roleId]}
            active={selectedRole === roleId}
            eager
          />
        ))}

        {/* Top brand bar */}
        <div className="relative z-20 flex items-center justify-between gap-4">
          <BrandLockup />
          {/* Theme toggle floats cleanly on mobile header; desktop shows it inside the right panel */}
          <button
            type="button"
            onClick={onToggleDark}
            aria-label={darkMode ? 'Switch to light theme' : 'Switch to dark theme'}
            className="lg:hidden btn-tactile min-h-[40px] min-w-[40px] rounded-xl bg-black/35 hover:bg-black/50 backdrop-blur-sm border border-white/25 text-white flex items-center justify-center cursor-pointer"
          >
            {darkMode ? <Sun className="w-4 h-4" aria-hidden="true" /> : <Moon className="w-4 h-4" aria-hidden="true" />}
          </button>
        </div>

        {/* Bottom editorial role welcome messaging */}
        <div className="relative z-20 mt-10 lg:mt-0">
          <RoleShowcaseCopy theme={activeTheme} />
        </div>
      </aside>

      {/* RIGHT: Clean, modern split-screen login workspace */}
      <main
        className={`relative lg:col-span-6 xl:col-span-5 flex flex-col justify-between transition-colors duration-300 ${activeTheme.formSurfaceClass}`}
      >
        {/* Role-specific top accent rule */}
        <div className={`h-1 w-full transition-all duration-300 ${activeTheme.accentBarClass}`} aria-hidden="true" />

        {/* Desktop top utility row */}
        <div className="hidden lg:flex items-center justify-between gap-4 px-10 xl:px-14 pt-7">
          <span className="text-xs font-medium text-[var(--f2h-ink-subtle)]">
            Select your portal to sign in
          </span>
          <button
            type="button"
            onClick={onToggleDark}
            aria-label={darkMode ? 'Switch to light theme' : 'Switch to dark theme'}
            className="btn-tactile min-h-[38px] px-3 rounded-xl border border-[var(--f2h-border)] bg-[var(--f2h-bg)] hover:bg-[var(--f2h-surface-muted)] text-[var(--f2h-ink-muted)] hover:text-[var(--f2h-ink)] inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            {darkMode ? (
              <>
                <Sun className="w-3.5 h-3.5" aria-hidden="true" />
                Light
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5" aria-hidden="true" />
                Dark
              </>
            )}
          </button>
        </div>

        {/* Main centered auth column */}
        <div className="flex-1 flex flex-col justify-center px-5 sm:px-10 xl:px-14 py-8 lg:py-10">
          <div className="w-full max-w-[440px] mx-auto space-y-6">
            {/* Role switcher tabs */}
            <div className="space-y-2">
              <p className="lg:hidden text-xs font-medium text-[var(--f2h-ink-subtle)]">
                Choose your account type
              </p>
              <div
                role="tablist"
                aria-label="Choose account type to sign in"
                className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 rounded-2xl bg-[var(--f2h-surface-muted)] border border-[var(--f2h-border)]"
              >
                {ROLE_LOGIN_ORDER.map((roleId) => {
                  const item = ROLE_LOGIN_CONFIG[roleId];
                  const Icon = item.Icon;
                  const isSelected = selectedRole === roleId;
                  return (
                    <button
                      key={roleId}
                      role="tab"
                      aria-selected={isSelected}
                      type="button"
                      onClick={() => setSelectedRole(roleId)}
                      className={`min-h-[42px] px-2.5 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition-all duration-200 ${
                        isSelected
                          ? item.activeTabClass
                          : 'text-[var(--f2h-ink-muted)] hover:text-[var(--f2h-ink)] hover:bg-[var(--f2h-surface)]/70'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>{SHORT_TAB_LABELS[roleId]}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Active role login/register form */}
            <RoleAuthForm key={selectedRole} role={selectedRole} onSuccess={onSuccess} />

            {/* Static-host fallback banner (only shown if backend is unreachable on static deployment) */}
            {backendOffline && onEnterPreview && (
              <div className="rounded-2xl border border-[var(--f2h-border)] bg-[var(--f2h-bg)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[var(--f2h-ink)]">
                    Preview mode available
                  </p>
                  <p className="text-xs text-[var(--f2h-ink-muted)] mt-0.5 leading-snug">
                    No live backend detected here. Explore the storefront using local data.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onEnterPreview}
                  className="btn-primary-orange shrink-0 min-h-[40px] px-4 rounded-xl bg-[#FF6B1A] hover:bg-[#E55A0E] text-white text-xs font-bold cursor-pointer whitespace-nowrap"
                >
                  Explore Storefront Preview
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Quiet footer */}
        <footer className="px-5 sm:px-10 xl:px-14 pb-6 pt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--f2h-ink-subtle)] border-t border-[var(--f2h-border)]/60">
          <span>© 2026 Fam2Home</span>
          <span>Secure server-verified access</span>
        </footer>
      </main>
    </div>
  );
}
