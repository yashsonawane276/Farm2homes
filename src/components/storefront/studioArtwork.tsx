/**
 * ============================================================================
 * SECTION: BESPOKE STUDIO VECTOR ARTWORK FOR SECONDARY CATALOG ITEMS
 * FILE:    src/components/storefront/studioArtwork.tsx
 * PURPOSE: Clean, flat-studio botanical and pantry SVG visuals for catalog items without dedicated raster photos (zero emojis, zero broken image frames).
 * API/ENV: Pure React SVG helper
 * EDIT:    Extend visual keys here when adding new organic produce or pantry items.
 * ============================================================================
 */
interface ArtworkSpec {
  accent: string;
  secondary: string;
  highlight: string;
  label: string;
  sub: string;
  shape: 'fruit' | 'veggie' | 'dairy' | 'grain' | 'bottle' | 'jar' | 'pouch' | 'box' | 'tea' | 'care';
}

const ARTWORK_SPECS: Record<string, ArtworkSpec> = {
  bananas: { accent: '#E8B923', secondary: '#C9960D', highlight: '#FFF0A5', label: 'Organic', sub: 'Bananas', shape: 'fruit' },
  mangoes: { accent: '#F29D22', secondary: '#D96A0B', highlight: '#FFE08A', label: 'Alphonso', sub: 'Ratnagiri', shape: 'fruit' },
  oranges: { accent: '#F47A1F', secondary: '#D95B00', highlight: '#FFC58F', label: 'Valencia', sub: 'Oranges', shape: 'fruit' },
  broccoli: { accent: '#2E7D32', secondary: '#1B5E20', highlight: '#7EC87E', label: 'Fresh', sub: 'Broccoli', shape: 'veggie' },
  onions: { accent: '#8E3251', secondary: '#691D37', highlight: '#D587A2', label: 'Nashik', sub: 'Red Onion', shape: 'veggie' },
  potatoes: { accent: '#B88D56', secondary: '#8E6737', highlight: '#E5CAA3', label: 'Harvest', sub: 'Potatoes', shape: 'veggie' },
  curd: { accent: '#2E7D32', secondary: '#1E5B22', highlight: '#DCEFD9', label: 'A2 CURD', sub: 'Probiotic', shape: 'dairy' },
  paneer: { accent: '#2E7D32', secondary: '#4C8F50', highlight: '#F7FAF5', label: 'MALAI', sub: 'Paneer', shape: 'dairy' },
  dal: { accent: '#E3A91C', secondary: '#BD860C', highlight: '#FCE6A2', label: 'TOOR DAL', sub: 'Unpolished', shape: 'grain' },
  atta: { accent: '#A8743B', secondary: '#7D5122', highlight: '#E6CFAF', label: 'MULTIGRAIN', sub: 'Chakki Atta', shape: 'pouch' },
  dates: { accent: '#6B3E26', secondary: '#4A2817', highlight: '#A87454', label: 'MEDJOOL', sub: 'Dates', shape: 'box' },
  oil_mustard: { accent: '#D8A20B', secondary: '#9E7200', highlight: '#FCE28D', label: 'MUSTARD', sub: 'Cold-Pressed', shape: 'bottle' },
  jaggery: { accent: '#B87328', secondary: '#8A4F12', highlight: '#E8BC84', label: 'JAGGERY', sub: 'Organic Powder', shape: 'jar' },
  garam_masala: { accent: '#8C3B22', secondary: '#5E2413', highlight: '#D8967A', label: 'MASALA', sub: 'Hand-Pounded', shape: 'jar' },
  bread: { accent: '#B37A42', secondary: '#7F5023', highlight: '#E9CFAF', label: 'MULTIGRAIN', sub: 'Sourdough', shape: 'box' },
  chips: { accent: '#C6893A', secondary: '#9A6320', highlight: '#F2D3A0', label: 'MILLET', sub: 'Baked Crisps', shape: 'pouch' },
  coconut_water: { accent: '#3D8C40', secondary: '#246427', highlight: '#B6E0B4', label: 'COCONUT', sub: 'Pure Water', shape: 'bottle' },
  green_tea: { accent: '#2E7D32', secondary: '#1B5E20', highlight: '#CBE6CA', label: 'TULSI TEA', sub: 'Whole Leaf', shape: 'tea' },
  soap: { accent: '#4C8B52', secondary: '#2E6334', highlight: '#D6ECD6', label: 'NEEM & ALOE', sub: 'Botanical Bar', shape: 'care' },
  cleaner: { accent: '#3B8A42', secondary: '#25662A', highlight: '#D9F0D8', label: 'BIO-ENZYME', sub: 'Citrus Clean', shape: 'bottle' },
};

export function renderStudioArtwork(visualKey: string, alt: string, className: string) {
  const spec = ARTWORK_SPECS[visualKey];
  if (!spec) return null;

  return (
    <svg
      viewBox="0 0 240 180"
      role="img"
      aria-label={alt}
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <radialGradient id={`art-bg-${visualKey}`} cx="50%" cy="38%" r="70%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.82" />
          <stop offset="100%" stopColor={spec.accent} stopOpacity="0.14" />
        </radialGradient>
        <filter id={`art-shadow-${visualKey}`} x="-15%" y="-15%" width="130%" height="145%">
          <feDropShadow dx="0" dy="8" stdDeviation="6" floodColor="#1E2920" floodOpacity="0.13" />
        </filter>
      </defs>

      <rect width="240" height="180" fill={`url(#art-bg-${visualKey})`} />
      <ellipse cx="120" cy="148" rx="64" ry="9" fill="#1E2920" opacity="0.09" />

      <g filter={`url(#art-shadow-${visualKey})`}>
        {spec.shape === 'bottle' && (
          <g>
            <rect x="104" y="26" width="32" height="12" rx="4" fill="#6D4C41" />
            <path d="M108 38 L132 38 L136 58 L148 76 L148 138 C148 144 143 149 136 149 L104 149 C97 149 92 144 92 138 L92 76 L104 58 Z" fill={spec.accent} stroke={spec.secondary} strokeWidth="2.5" />
            <rect x="98" y="68" width="6" height="68" rx="3" fill={spec.highlight} opacity="0.55" />
            <rect x="96" y="88" width="48" height="38" rx="6" fill="#FFFFFF" opacity="0.96" />
            <text x="120" y="106" textAnchor="middle" fill="#222222" fontSize="8.5" fontWeight="800">{spec.label}</text>
            <text x="120" y="117" textAnchor="middle" fill="#2E7D32" fontSize="6.5" fontWeight="600">{spec.sub}</text>
          </g>
        )}

        {(spec.shape === 'jar' || spec.shape === 'dairy' || spec.shape === 'tea') && (
          <g>
            <rect x="84" y="42" width="72" height="16" rx="5" fill={spec.secondary} />
            <rect x="76" y="58" width="88" height="88" rx="18" fill={spec.shape === 'dairy' ? '#FFFFFF' : spec.accent} stroke={spec.secondary} strokeWidth="2.5" />
            <rect x="84" y="68" width="10" height="64" rx="5" fill={spec.highlight} opacity="0.5" />
            <rect x="88" y="86" width="64" height="38" rx="8" fill={spec.shape === 'dairy' ? spec.highlight : '#FFFFFF'} />
            <text x="120" y="104" textAnchor="middle" fill="#222222" fontSize="9.5" fontWeight="800">{spec.label}</text>
            <text x="120" y="116" textAnchor="middle" fill="#2E7D32" fontSize="7" fontWeight="600">{spec.sub}</text>
          </g>
        )}

        {(spec.shape === 'pouch' || spec.shape === 'box') && (
          <g>
            <rect x="74" y="40" width="92" height="106" rx="12" fill="#F8F4EC" stroke={spec.accent} strokeWidth="2.5" />
            <rect x="74" y="40" width="92" height="22" rx="10" fill={spec.accent} />
            <rect x="88" y="76" width="64" height="44" rx="8" fill="#FFFFFF" />
            <circle cx="120" cy="62" r="14" fill={spec.highlight} />
            <circle cx="120" cy="62" r="6" fill={spec.secondary} opacity="0.65" />
            <text x="120" y="97" textAnchor="middle" fill="#222222" fontSize="8.5" fontWeight="800">{spec.label}</text>
            <text x="120" y="109" textAnchor="middle" fill="#515E54" fontSize="7" fontWeight="600">{spec.sub}</text>
            <rect x="92" y="128" width="56" height="5" rx="2.5" fill={spec.accent} opacity="0.35" />
          </g>
        )}

        {spec.shape === 'care' && (
          <g>
            <rect x="64" y="64" width="112" height="72" rx="16" fill={spec.highlight} stroke={spec.accent} strokeWidth="2.5" />
            <rect x="76" y="78" width="88" height="44" rx="8" fill="#FFFFFF" />
            <path d="M120 42 C136 42, 146 56, 134 68 C122 72, 114 58, 120 42 Z" fill={spec.accent} />
            <path d="M118 46 C104 42, 92 56, 106 68 C114 70, 120 58, 118 46 Z" fill={spec.secondary} />
            <text x="120" y="99" textAnchor="middle" fill="#222222" fontSize="9" fontWeight="800">{spec.label}</text>
            <text x="120" y="112" textAnchor="middle" fill="#2E7D32" fontSize="7" fontWeight="600">{spec.sub}</text>
          </g>
        )}

        {spec.shape === 'grain' && (
          <g>
            <path d="M62 94 L178 94 L166 138 C164 145 157 148 150 148 L90 148 C83 148 76 145 74 138 Z" fill="#FFFFFF" stroke="#D7D0C4" strokeWidth="2.5" />
            <ellipse cx="120" cy="94" rx="58" ry="18" fill={spec.accent} />
            <ellipse cx="114" cy="90" rx="44" ry="10" fill={spec.highlight} opacity="0.55" />
            <circle cx="98" cy="90" r="3" fill={spec.secondary} opacity="0.6" />
            <circle cx="120" cy="95" r="3.5" fill={spec.secondary} opacity="0.55" />
            <circle cx="142" cy="89" r="3" fill={spec.secondary} opacity="0.6" />
            <text x="120" y="128" textAnchor="middle" fill="#222222" fontSize="9.5" fontWeight="800">{spec.label}</text>
          </g>
        )}

        {spec.shape === 'fruit' && (
          <g>
            {visualKey === 'bananas' ? (
              <g>
                <path d="M66 116 C92 146 154 144 176 92 C160 118 112 126 74 102 Z" fill={spec.accent} stroke={spec.secondary} strokeWidth="2" />
                <path d="M76 96 C100 124 152 122 172 72 C156 96 114 104 82 82 Z" fill={spec.highlight} stroke={spec.secondary} strokeWidth="2" />
                <rect x="166" y="64" width="12" height="10" rx="3" fill="#6D4C41" />
              </g>
            ) : (
              <g>
                <path d="M120 48 C138 36 156 42 146 58 C134 62 124 54 120 48 Z" fill="#2E7D32" />
                <ellipse cx="102" cy="106" rx="34" ry="38" transform="rotate(-12 102 106)" fill={spec.secondary} />
                <ellipse cx="136" cy="98" rx="36" ry="40" transform="rotate(8 136 98)" fill={spec.accent} />
                <ellipse cx="122" cy="84" rx="12" ry="16" transform="rotate(-22 122 84)" fill={spec.highlight} opacity="0.55" />
              </g>
            )}
          </g>
        )}

        {spec.shape === 'veggie' && (
          <g>
            {visualKey === 'broccoli' ? (
              <g>
                <rect x="108" y="98" width="24" height="44" rx="8" fill="#7CB342" />
                <circle cx="94" cy="84" r="26" fill={spec.secondary} />
                <circle cx="146" cy="84" r="26" fill={spec.secondary} />
                <circle cx="120" cy="68" r="30" fill={spec.accent} />
                <circle cx="108" cy="60" r="10" fill={spec.highlight} opacity="0.45" />
              </g>
            ) : (
              <g>
                <circle cx="96" cy="106" r="32" fill={spec.secondary} />
                <circle cx="144" cy="104" r="30" fill={spec.accent} />
                <circle cx="120" cy="96" r="35" fill={spec.accent} />
                <ellipse cx="107" cy="84" rx="10" ry="15" transform="rotate(-22 107 84)" fill={spec.highlight} opacity="0.45" />
                <path d="M116 58 L120 42 L124 58 Z" fill={spec.secondary} />
              </g>
            )}
          </g>
        )}
      </g>
    </svg>
  );
}
