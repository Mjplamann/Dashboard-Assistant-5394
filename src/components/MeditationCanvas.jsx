import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { mulberry32 } from '@/lib/random';

// A generative SVG "stained-glass / radiant-light" backdrop.
// Given a seed and a mystery palette, produces a one-of-a-kind devotional image.

const SIGIL_PATHS = {
  cross: 'M50 14 L50 86 M28 38 L72 38',
  dove:
    'M28 56 C28 44 38 36 50 36 C56 36 64 38 70 32 L66 48 C70 52 72 58 70 62 ' +
    'C66 70 56 74 46 70 C36 66 28 62 28 56 Z',
  sun: 'M50 30 m-14 0 a14 14 0 1 0 28 0 a14 14 0 1 0 -28 0',
  flame:
    'M50 18 C58 30 66 36 64 50 C62 64 56 70 50 78 C44 70 38 64 36 50 C34 36 42 30 50 18 Z',
  rose:
    'M50 32 C58 32 64 38 64 46 C64 54 58 60 50 60 C42 60 36 54 36 46 C36 38 42 32 50 32 Z ' +
    'M50 40 C54 40 56 42 56 46 C56 50 54 52 50 52 C46 52 44 50 44 46 C44 42 46 40 50 40 Z',
  star: 'M50 22 L56 42 L78 42 L60 54 L66 76 L50 62 L34 76 L40 54 L22 42 L44 42 Z',
  heart:
    'M50 78 C28 62 22 50 22 38 C22 28 30 22 38 22 C44 22 48 26 50 32 ' +
    'C52 26 56 22 62 22 C70 22 78 28 78 38 C78 50 72 62 50 78 Z',
};

function pickSigil(name) {
  return SIGIL_PATHS[name] || SIGIL_PATHS.cross;
}

export default function MeditationCanvas({ seed = 1, palette, sigil = 'cross', intensity = 1 }) {
  const data = useMemo(() => {
    const rng = mulberry32(seed || 1);

    const rays = [];
    const rayCount = 8 + Math.floor(rng() * 10);
    for (let i = 0; i < rayCount; i++) {
      const angle = (i / rayCount) * Math.PI * 2 + rng() * 0.6;
      const length = 280 + rng() * 220;
      const width = 8 + rng() * 28;
      rays.push({ angle, length, width, opacity: 0.05 + rng() * 0.16 });
    }

    const particles = [];
    const particleCount = 40 + Math.floor(rng() * 40);
    for (let i = 0; i < particleCount; i++) {
      particles.push({
        x: rng() * 100,
        y: rng() * 100,
        r: 0.4 + rng() * 1.6,
        o: 0.25 + rng() * 0.55,
        delay: rng() * 4,
        dur: 3 + rng() * 4,
      });
    }

    const mandalaPetals = 6 + Math.floor(rng() * 6) * 2; // even number
    const mandala = [];
    for (let i = 0; i < mandalaPetals; i++) {
      const a = (i / mandalaPetals) * Math.PI * 2;
      mandala.push({
        rotate: (a * 180) / Math.PI,
        opacity: 0.07 + rng() * 0.1,
        scale: 0.9 + rng() * 0.4,
      });
    }

    const glow = {
      cx: 45 + rng() * 10,
      cy: 42 + rng() * 10,
      r: 28 + rng() * 14,
    };

    return { rays, particles, mandala, glow };
  }, [seed]);

  const p = palette;

  return (
    <div className="absolute inset-0 overflow-hidden">
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 h-full w-full"
      >
        <defs>
          <radialGradient id={`bg-${seed}`} cx="50%" cy="46%" r="78%">
            <stop offset="0%" stopColor={p.glow} stopOpacity="0.78" />
            <stop offset="22%" stopColor={p.sky} stopOpacity="0.55" />
            <stop offset="55%" stopColor={p.accent} stopOpacity="0.32" />
            <stop offset="100%" stopColor={p.deep} stopOpacity="1" />
          </radialGradient>
          <radialGradient id={`orb-${seed}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={p.glow} stopOpacity="1" />
            <stop offset="45%" stopColor={p.gold} stopOpacity="0.6" />
            <stop offset="100%" stopColor={p.gold} stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`ray-${seed}`} x1="0" x2="1" y1="0" y2="0">
            <stop offset="0%" stopColor={p.glow} stopOpacity="0.85" />
            <stop offset="40%" stopColor={p.gold} stopOpacity="0.5" />
            <stop offset="100%" stopColor={p.gold} stopOpacity="0" />
          </linearGradient>
          <filter id={`blur-${seed}`} x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="0.6" />
          </filter>
        </defs>

        <rect x="0" y="0" width="100" height="100" fill={p.deep} />
        <rect x="0" y="0" width="100" height="100" fill={`url(#bg-${seed})`} />

        {/* Mandala petals — softly suggesting stained glass */}
        <g transform={`translate(${data.glow.cx} ${data.glow.cy})`} opacity={0.85 * intensity}>
          {data.mandala.map((m, i) => (
            <g key={i} transform={`rotate(${m.rotate}) scale(${m.scale})`}>
              <path
                d="M0 -22 C8 -18 8 -8 0 -2 C-8 -8 -8 -18 0 -22 Z"
                fill={p.accent}
                opacity={m.opacity}
              />
            </g>
          ))}
        </g>

        {/* Light rays from the center */}
        <g transform={`translate(${data.glow.cx} ${data.glow.cy})`} opacity={0.9 * intensity}>
          {data.rays.map((r, i) => {
            const x2 = Math.cos(r.angle) * r.length;
            const y2 = Math.sin(r.angle) * r.length;
            return (
              <line
                key={i}
                x1="0"
                y1="0"
                x2={x2}
                y2={y2}
                stroke={`url(#ray-${seed})`}
                strokeWidth={r.width / 8}
                strokeOpacity={r.opacity}
                strokeLinecap="round"
              />
            );
          })}
        </g>

        {/* Central radiance orb */}
        <circle
          cx={data.glow.cx}
          cy={data.glow.cy}
          r={data.glow.r}
          fill={`url(#orb-${seed})`}
          filter={`url(#blur-${seed})`}
        />

        {/* Central sigil */}
        <g
          transform={`translate(${data.glow.cx - 50} ${data.glow.cy - 50})`}
          opacity="0.88"
        >
          <path
            d={pickSigil(sigil)}
            fill="none"
            stroke={p.glow}
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity="0.95"
          />
          <path
            d={pickSigil(sigil)}
            fill="none"
            stroke={p.gold}
            strokeWidth="0.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>

        {/* Floating dust / sparks — opacity only to avoid SVG attr animation issues */}
        {data.particles.map((pt, i) => (
          <motion.circle
            key={i}
            cx={pt.x}
            cy={pt.y}
            r={pt.r}
            fill={p.glow}
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, pt.o, 0] }}
            transition={{
              duration: pt.dur,
              delay: pt.delay,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
          />
        ))}

        {/* Subtle vignette */}
        <radialGradient id={`vig-${seed}`} cx="50%" cy="50%" r="80%">
          <stop offset="60%" stopColor="#000" stopOpacity="0" />
          <stop offset="100%" stopColor={p.deep} stopOpacity="0.55" />
        </radialGradient>
        <rect x="0" y="0" width="100" height="100" fill={`url(#vig-${seed})`} />
      </svg>
    </div>
  );
}
