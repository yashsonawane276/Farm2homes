/**
 * ============================================================================
 * SECTION: BRAND DESIGN TOKENS
 * FILE:    src/tokens/designTokens.ts
 * PURPOSE: Fam2Home color palette (#2E7D32 green, #E8F5E9 soft surface, #FF6B1A orange CTA), typography, radii, and CSS token export.
 * API/ENV: Consumed by DesignSystemView
 * EDIT:    Update brand palette tokens here and mirror CSS variables in src/index.css.
 * ============================================================================
 */
export const designTokens = {
  brand: {
    name: 'Fam2Home',
    tagline: 'Fresh from Farmers, Direct to Your Home.',
  },
  colors: {
    primary: {
      base: '#2E7D32',
      hover: '#256628',
      lightSurface: '#E8F5E9',
      subtleTint: '#F2F9F2',
    },
    accent: {
      orange: '#FF6B1A',
      orangeHover: '#E55A0E',
      orangeLight: '#FFF3EB',
    },
    neutral: {
      canvas: '#F9FBF9',
      surface: '#FFFFFF',
      muted: '#F2F5F2',
      border: '#DCE5DD',
      ink: '#1F2A24',
      inkMuted: '#516158',
      inkSubtle: '#69796F',
    },
    semantic: {
      success: '#2E7D32',
      warning: '#B45309',
      danger: '#C62828',
      info: '#1565C0',
    },
  },
  typography: {
    displayFont: '"Plus Jakarta Sans", system-ui, sans-serif',
    bodyFont: '"Plus Jakarta Sans", system-ui, sans-serif',
    monoFont: '"JetBrains Mono", ui-monospace, monospace',
    scale: {
      h1: 'clamp(2rem, 3.2vw, 2.5rem)', // 32–40px
      h2: '1.5rem', // 24px
      h3: '1.125rem', // 18px
      body: '1rem', // 16px
      caption: '0.875rem', // 14px minimum
    },
    weights: {
      regular: 400,
      medium: 500,
      semibold: 600,
      bold: 700,
    },
  },
  spacing: {
    baseUnit: '4px',
    containerMax: '1280px',
    cardPadding: '16px',
    sectionGap: '48px',
    touchTargetMin: '44px',
  },
  radius: {
    sm: '8px',
    md: '12px',
    lg: '16px',
    xl: '20px',
  },
  shadows: {
    sm: '0 1px 2px rgba(31, 42, 36, 0.05)',
    md: '0 6px 18px rgba(31, 42, 36, 0.07)',
    lg: '0 14px 34px rgba(31, 42, 36, 0.11)',
  },
  breakpoints: {
    mobile: '390px',
    tablet: '768px',
    desktop: '1440px',
  },
  motion: {
    microMs: 160,
    drawerMs: 220,
    easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
  },
};

export function generateTokensCSS(): string {
  return `:root {
  --f2h-primary: ${designTokens.colors.primary.base};
  --f2h-primary-hover: ${designTokens.colors.primary.hover};
  --f2h-primary-light: ${designTokens.colors.primary.lightSurface};
  --f2h-accent: ${designTokens.colors.accent.orange};
  --f2h-accent-hover: ${designTokens.colors.accent.orangeHover};
  --f2h-bg: ${designTokens.colors.neutral.canvas};
  --f2h-surface: ${designTokens.colors.neutral.surface};
  --f2h-border: ${designTokens.colors.neutral.border};
  --f2h-ink: ${designTokens.colors.neutral.ink};
  --f2h-ink-muted: ${designTokens.colors.neutral.inkMuted};
  --f2h-font-sans: ${designTokens.typography.bodyFont};
  --f2h-font-mono: ${designTokens.typography.monoFont};
  --f2h-radius-md: ${designTokens.radius.md};
  --f2h-radius-lg: ${designTokens.radius.lg};
  --f2h-shadow-sm: ${designTokens.shadows.sm};
  --f2h-shadow-md: ${designTokens.shadows.md};
}`;
}
