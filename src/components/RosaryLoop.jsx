import { useMemo } from 'react';

// SVG rendering of the iconic rosary loop. Beads laid out along a teardrop:
// - 5 decades (10 small + 1 large) along the loop
// - Intro tail: cross at the bottom, 1 large, 3 small, 1 large to the medal
// activeNode: integer index from buildBeadMap (-1 for centerpiece, 0 for cross, etc.)

export default function RosaryLoop({ activeNode = 0, palette, size = 220 }) {
  const nodes = useMemo(() => {
    // Build coordinates for all 61 nodes plus centerpiece.
    // Layout: a circle at top for 5 decades (55 beads), centerpiece medal at bottom of circle,
    // tail descending: large bead, 3 small beads, large bead, cross.
    const cx = 50;
    const cy = 38;
    const r = 32;
    const out = [];

    // Index 0 = cross (tail tip)
    out.push({ x: 50, y: 96, kind: 'cross', i: 0 });
    // Index 1 = intro large (tail)
    out.push({ x: 50, y: 86, kind: 'large', i: 1 });
    // Indices 2,3,4 = 3 small intro beads
    out.push({ x: 50, y: 80, kind: 'small', i: 2 });
    out.push({ x: 50, y: 76, kind: 'small', i: 3 });
    out.push({ x: 50, y: 72, kind: 'small', i: 4 });
    // Index 5 = intro Glory Be large at the medal junction
    out.push({ x: 50, y: 68, kind: 'large', i: 5 });

    // Medal centerpiece (drawn separately) at (50, 64) sentinel
    // Now decades: 55 beads on the loop, starting just past the medal going clockwise
    const beadsOnLoop = 55;
    const startAngle = Math.PI / 2 + 0.18; // just right of bottom
    const sweep = Math.PI * 2 - 0.36;
    for (let i = 0; i < beadsOnLoop; i++) {
      const t = i / beadsOnLoop;
      const angle = startAngle + t * sweep;
      const px = cx + r * Math.cos(angle);
      const py = cy - r * Math.sin(angle); // flip y
      const decadeIdx = Math.floor(i / 11);
      const posInDecade = i % 11;
      const isLarge = posInDecade === 0; // first bead of each group is the Our Father
      out.push({
        x: px,
        y: py,
        kind: isLarge ? 'large' : 'small',
        i: 6 + i,
        decade: decadeIdx,
      });
    }

    return out;
  }, []);

  const stroke = palette?.gold ?? '#d4a847';
  const glow = palette?.glow ?? '#fff5d6';
  const deep = palette?.deep ?? '#0a0612';

  return (
    <svg
      viewBox="0 0 100 100"
      width={size}
      height={size}
      className="block"
    >
      {/* Connecting chain (loop) */}
      <circle
        cx="50"
        cy="38"
        r="32"
        fill="none"
        stroke={stroke}
        strokeOpacity="0.35"
        strokeWidth="0.6"
        strokeDasharray="1 1.4"
      />
      {/* Tail line */}
      <line
        x1="50"
        y1="68"
        x2="50"
        y2="96"
        stroke={stroke}
        strokeOpacity="0.35"
        strokeWidth="0.6"
        strokeDasharray="1 1.4"
      />
      {/* Medal centerpiece */}
      <g>
        <circle
          cx="50"
          cy="68"
          r="3.6"
          fill={deep}
          stroke={stroke}
          strokeWidth="0.6"
          opacity={activeNode === -1 ? 1 : 0.85}
        />
        <text
          x="50"
          y="69.3"
          textAnchor="middle"
          fontSize="3.4"
          fill={glow}
          opacity="0.95"
          style={{ fontFamily: 'serif' }}
        >
          M
        </text>
        {activeNode === -1 && (
          <circle
            cx="50"
            cy="68"
            r="5.4"
            fill="none"
            stroke={glow}
            strokeWidth="0.6"
            opacity="0.85"
          >
            <animate attributeName="r" values="4.2;6.2;4.2" dur="2.2s" repeatCount="indefinite" />
            <animate attributeName="opacity" values="0.4;0.85;0.4" dur="2.2s" repeatCount="indefinite" />
          </circle>
        )}
      </g>

      {/* Cross */}
      <g>
        <line x1="50" y1="93" x2="50" y2="99.6" stroke={stroke} strokeWidth="0.9" strokeLinecap="round" />
        <line x1="47" y1="96.2" x2="53" y2="96.2" stroke={stroke} strokeWidth="0.9" strokeLinecap="round" />
      </g>

      {/* Beads */}
      {nodes.map((n) => {
        const active = activeNode === n.i;
        const past = activeNode > n.i && activeNode !== -1;
        const baseR = n.kind === 'large' ? 1.7 : 1.15;
        const fill = active ? glow : past ? stroke : deep;
        const sw = active ? 0.55 : 0.4;
        return (
          <g key={n.i}>
            {active && (
              <circle
                cx={n.x}
                cy={n.y}
                r={baseR * 2.4}
                fill={glow}
                opacity="0.35"
              >
                <animate
                  attributeName="r"
                  values={`${baseR * 1.6};${baseR * 2.9};${baseR * 1.6}`}
                  dur="1.6s"
                  repeatCount="indefinite"
                />
                <animate
                  attributeName="opacity"
                  values="0.15;0.55;0.15"
                  dur="1.6s"
                  repeatCount="indefinite"
                />
              </circle>
            )}
            <circle
              cx={n.x}
              cy={n.y}
              r={baseR}
              fill={fill}
              stroke={stroke}
              strokeWidth={sw}
              opacity={past || active ? 1 : 0.75}
            />
          </g>
        );
      })}
    </svg>
  );
}
