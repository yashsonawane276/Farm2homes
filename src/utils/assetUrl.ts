/**
 * ============================================================================
 * SECTION: BASE-PATH SAFE ASSET URL HELPER
 * FILE:    src/utils/assetUrl.ts
 * PURPOSE: Prefixes local public/ and src/assets/ paths with Vite's BASE_URL so images load on GitHub Pages (/Farm2homes/), Vercel (/), and local dev (/).
 * API/ENV: import.meta.env.BASE_URL (set automatically by vite.config.ts)
 * EDIT:    Pass any relative local asset path (e.g. 'assets/farmtohome/fam2home-logo.png').
 * ============================================================================
 */
export function resolveAssetUrl(path: string): string {
  const trimmed = path.trim();
  if (!trimmed) return '';
  if (/^(https?:|data:|blob:)/i.test(trimmed)) {
    return trimmed;
  }

  const base = import.meta.env.BASE_URL || '/';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  const cleanPath = trimmed.replace(/^\/+/, '');

  // Avoid double-prefixing if the path already starts with the configured base path.
  if (normalizedBase !== '/' && trimmed.startsWith(normalizedBase)) {
    return trimmed;
  }

  return `${normalizedBase}${cleanPath}`;
}
