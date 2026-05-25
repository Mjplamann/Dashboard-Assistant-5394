// Stylized SVG saint portrait: halo + monogram + attribute symbol.
// Used inside SaintCard.

const SYMBOL_PATHS = {
  rose: 'M50 56 C58 50 64 46 64 38 C64 32 60 30 56 32 C54 33 52 36 50 38 C48 36 46 33 44 32 C40 30 36 32 36 38 C36 46 42 50 50 56 Z',
  lily: 'M50 26 L50 62 M50 36 C42 30 36 32 36 40 C42 40 48 38 50 36 M50 36 C58 30 64 32 64 40 C58 40 52 38 50 36',
  flame:
    'M50 22 C58 32 62 38 60 48 C58 58 54 62 50 68 C46 62 42 58 40 48 C38 38 42 32 50 22 Z',
  sun: 'M50 32 m-10 0 a10 10 0 1 0 20 0 a10 10 0 1 0 -20 0 M50 18 L50 24 M50 40 L50 46 M64 32 L70 32 M30 32 L36 32',
  cross: 'M50 20 L50 60 M38 32 L62 32',
  sword: 'M50 22 L50 58 L46 62 L54 62 L50 58 M44 30 L56 30',
  key: 'M40 36 a6 6 0 1 0 12 0 a6 6 0 1 0 -12 0 M52 36 L66 36 M62 36 L62 40 M58 36 L58 42',
  shamrock:
    'M50 36 a6 6 0 1 0 0 -0.1 M44 42 a6 6 0 1 0 0.1 0 M56 42 a6 6 0 1 0 -0.1 0 M50 50 L50 60',
  bird: 'M36 42 C42 36 48 36 52 40 C56 44 58 46 64 44 L60 50 C62 52 62 56 60 58 C56 60 50 60 46 58 C40 55 36 50 36 42 Z',
  water: 'M50 24 C56 34 62 42 60 50 C58 58 54 60 50 60 C46 60 42 58 40 50 C38 42 44 34 50 24 Z',
  heart: 'M50 60 C36 50 32 44 32 38 C32 32 38 28 42 28 C46 28 48 30 50 34 C52 30 54 28 58 28 C62 28 68 32 68 38 C68 44 64 50 50 60 Z',
  crown: 'M30 50 L34 32 L42 42 L50 28 L58 42 L66 32 L70 50 Z M30 54 L70 54',
};

export default function SaintPortrait({ saint, tier, size = 200 }) {
  return (
    <svg viewBox="0 0 100 110" width={size} height={size * 1.1} className="block">
      <defs>
        <radialGradient id={`halo-${saint.id}`} cx="50%" cy="40%" r="55%">
          <stop offset="0%" stopColor={tier.glow} stopOpacity="0.95" />
          <stop offset="40%" stopColor={saint.accent} stopOpacity="0.4" />
          <stop offset="100%" stopColor={saint.accent} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`robe-${saint.id}`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor={saint.accent} stopOpacity="0.7" />
          <stop offset="100%" stopColor="#0a0612" stopOpacity="0.6" />
        </linearGradient>
        <radialGradient id={`sky-${saint.id}`} cx="50%" cy="40%" r="80%">
          <stop offset="0%" stopColor={saint.accent} stopOpacity="0.7" />
          <stop offset="100%" stopColor="#0a0612" stopOpacity="1" />
        </radialGradient>
      </defs>

      {/* Backdrop */}
      <rect x="0" y="0" width="100" height="110" fill={`url(#sky-${saint.id})`} />

      {/* Halo */}
      <circle cx="50" cy="40" r="34" fill={`url(#halo-${saint.id})`} />
      <circle
        cx="50"
        cy="40"
        r="22"
        fill="none"
        stroke={tier.glow}
        strokeWidth="0.6"
        strokeDasharray="0.6 1.2"
        opacity="0.8"
      />
      <circle
        cx="50"
        cy="40"
        r="18"
        fill="none"
        stroke={tier.border}
        strokeWidth="0.4"
        opacity="0.6"
      />

      {/* Sun rays around the head */}
      {Array.from({ length: 16 }).map((_, i) => {
        const a = (i / 16) * Math.PI * 2;
        const r1 = 24;
        const r2 = 31;
        const x1 = 50 + Math.cos(a) * r1;
        const y1 = 40 + Math.sin(a) * r1;
        const x2 = 50 + Math.cos(a) * r2;
        const y2 = 40 + Math.sin(a) * r2;
        return (
          <line
            key={i}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            stroke={tier.glow}
            strokeWidth="0.4"
            opacity="0.6"
          />
        );
      })}

      {/* Shoulders/robe */}
      <path
        d="M 12 110 C 18 86 32 76 50 76 C 68 76 82 86 88 110 Z"
        fill={`url(#robe-${saint.id})`}
      />
      <path
        d="M 30 110 C 36 92 44 88 50 88 C 56 88 64 92 70 110 Z"
        fill="#0a0612"
        opacity="0.45"
      />
      {/* Collar */}
      <path
        d="M 38 86 C 44 92 56 92 62 86 L 60 100 L 40 100 Z"
        fill={tier.border}
        opacity="0.45"
      />

      {/* Head (oval) */}
      <ellipse
        cx="50"
        cy="40"
        rx="11"
        ry="14"
        fill="#0a0612"
        stroke={tier.glow}
        strokeWidth="0.6"
        opacity="0.95"
      />
      {/* Monogram */}
      <text
        x="50"
        y="46"
        textAnchor="middle"
        fontSize="11"
        fill={tier.glow}
        style={{ fontFamily: 'Cormorant Garamond, serif', fontWeight: 600 }}
      >
        {saint.monogram}
      </text>

      {/* Attribute symbol — bottom right corner */}
      <g opacity="0.85">
        <circle cx="78" cy="86" r="9" fill="#0a0612" stroke={tier.border} strokeWidth="0.5" />
        <g transform="translate(28 36)">
          <path
            d={SYMBOL_PATHS[saint.symbol] ?? SYMBOL_PATHS.cross}
            fill="none"
            stroke={tier.glow}
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            transform="scale(0.5)"
          />
        </g>
      </g>
    </svg>
  );
}
