import { useState, useRef } from 'react';
import { motion, useMotionValue, useMotionTemplate, useSpring } from 'framer-motion';
import { TIERS } from '@/data/saints';
import SaintPortrait from './SaintPortrait';

const STAT_LABELS = {
  faith: 'Faith',
  hope: 'Hope',
  charity: 'Charity',
  fortitude: 'Fortitude',
  wisdom: 'Wisdom',
};

export default function SaintCard({ saint, size = 'md', interactive = true, foilSeed = 0 }) {
  const [flipped, setFlipped] = useState(false);
  const cardRef = useRef(null);

  const tier = TIERS[saint.tier];
  const dims =
    size === 'lg'
      ? { w: 320, h: 460 }
      : size === 'sm'
        ? { w: 168, h: 240 }
        : { w: 240, h: 340 };

  // Tilt motion values (spring-smoothed)
  const rxRaw = useMotionValue(0);
  const ryRaw = useMotionValue(0);
  const rx = useSpring(rxRaw, { stiffness: 220, damping: 22, mass: 0.6 });
  const ry = useSpring(ryRaw, { stiffness: 220, damping: 22, mass: 0.6 });

  // Glare
  const glareX = useMotionValue(50);
  const glareY = useMotionValue(50);
  const glareTemplate = useMotionTemplate`radial-gradient(circle at ${glareX}% ${glareY}%, ${tier.glow}aa 0%, transparent 38%)`;

  const isHolo = saint.tier === 'epic' || saint.tier === 'legendary' || saint.tier === 'beatific';

  function handleMove(e) {
    if (!interactive || flipped) return;
    const rect = cardRef.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    ryRaw.set((px - 0.5) * 18);
    rxRaw.set(-(py - 0.5) * 18);
    glareX.set(px * 100);
    glareY.set(py * 100);
  }

  function handleLeave() {
    rxRaw.set(0);
    ryRaw.set(0);
    glareX.set(50);
    glareY.set(50);
  }

  return (
    <div
      style={{ width: dims.w, height: dims.h, perspective: 1400 }}
      className="relative select-none"
    >
      {/* Flip wrapper */}
      <motion.div
        animate={{ rotateY: flipped ? 180 : 0 }}
        transition={{ type: 'spring', stiffness: 110, damping: 16 }}
        style={{ width: '100%', height: '100%', transformStyle: 'preserve-3d' }}
        className="relative"
      >
        {/* Tilt wrapper around the FRONT only */}
        <motion.div
          ref={cardRef}
          onMouseMove={handleMove}
          onMouseLeave={handleLeave}
          onClick={() => interactive && setFlipped((f) => !f)}
          style={{
            position: 'absolute',
            inset: 0,
            transformStyle: 'preserve-3d',
            rotateX: rx,
            rotateY: ry,
            backfaceVisibility: 'hidden',
            cursor: interactive ? 'pointer' : 'default',
          }}
        >
          <div
            className="absolute inset-0 rounded-[22px] overflow-hidden"
            style={{
              boxShadow: `0 18px 50px -10px ${tier.border}66, 0 0 0 2px ${tier.border}`,
              background: `linear-gradient(160deg, ${tier.border}33, #0a0612 60%)`,
            }}
          >
            <SaintPortrait saint={saint} tier={tier} size={dims.w} />

            {/* Holographic foil */}
            {isHolo && (
              <>
                <div
                  className="absolute inset-0 pointer-events-none mix-blend-color-dodge opacity-30"
                  style={{
                    background: `conic-gradient(from ${foilSeed * 47}deg, #ff7a8a55, #6db2ff55, #ffd76b55, #c2a8ff55, #ff7a8a55)`,
                  }}
                />
                <motion.div
                  className="absolute inset-0 pointer-events-none mix-blend-screen"
                  style={{ background: glareTemplate, opacity: 0.55 }}
                />
              </>
            )}

            {/* Tier badge */}
            <div
              className="absolute left-3 top-3 px-2 py-0.5 rounded-md text-[10px] tracking-widest uppercase font-semibold"
              style={{
                background: '#0a0612cc',
                color: tier.glow,
                border: `1px solid ${tier.border}66`,
              }}
            >
              {tier.name} · {tier.label}
            </div>

            {/* Star rating */}
            <div className="absolute right-3 top-3 flex gap-[2px]">
              {Array.from({ length: tier.starCount }).map((_, i) => (
                <span key={i} style={{ color: tier.glow, fontSize: 12 }}>
                  ★
                </span>
              ))}
            </div>

            {/* Name plate */}
            <div
              className="absolute left-0 right-0 bottom-0 px-3 py-3"
              style={{ background: 'linear-gradient(to top, #0a0612 65%, transparent)' }}
            >
              <div
                className="text-[15px] leading-tight"
                style={{
                  fontFamily: 'Cormorant Garamond, serif',
                  color: tier.glow,
                  fontWeight: 600,
                }}
              >
                {saint.name}
              </div>
              <div
                className="text-[10px] uppercase tracking-widest opacity-70"
                style={{ color: tier.border }}
              >
                {saint.title}
              </div>

              <div className="mt-2 grid grid-cols-5 gap-1">
                {Object.entries(saint.stats).map(([k, v]) => (
                  <div key={k} className="flex flex-col items-center">
                    <div className="w-full h-1 rounded-full bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${v}%`, background: tier.glow }}
                      />
                    </div>
                    <div className="mt-1 text-[8px] uppercase tracking-wider opacity-60 text-white">
                      {k[0]}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </motion.div>

        {/* BACK */}
        <div
          onClick={() => interactive && setFlipped((f) => !f)}
          className="absolute inset-0 rounded-[22px] overflow-hidden p-4 text-white text-[12px]"
          style={{
            backfaceVisibility: 'hidden',
            transform: 'rotateY(180deg)',
            background: `radial-gradient(circle at 50% 0%, ${tier.border}44, #0a0612 72%)`,
            boxShadow: `0 18px 50px -10px ${tier.border}66, 0 0 0 2px ${tier.border}`,
            cursor: interactive ? 'pointer' : 'default',
          }}
        >
          <div className="text-[10px] uppercase tracking-widest mb-1" style={{ color: tier.glow }}>
            {tier.name} · {saint.years}
          </div>
          <div
            className="text-[15px] leading-tight"
            style={{
              fontFamily: 'Cormorant Garamond, serif',
              color: tier.glow,
              fontWeight: 600,
            }}
          >
            {saint.name}
          </div>
          <div className="text-[10px] opacity-70 mb-3">{saint.title}</div>

          <div
            className="text-[11px] italic opacity-90 leading-snug mb-3"
            style={{ color: tier.glow }}
          >
            {saint.quote}
          </div>
          <div className="text-[10.5px] opacity-80 leading-snug">{saint.bio}</div>

          <div className="mt-3 text-[10px]">
            <div>
              <span className="opacity-60">Feast: </span>
              {saint.feast}
            </div>
            <div>
              <span className="opacity-60">Patron of: </span>
              {saint.patron}
            </div>
          </div>

          <div className="mt-3">
            <div className="text-[9px] uppercase tracking-widest opacity-60 mb-1">Stats</div>
            {Object.entries(saint.stats).map(([k, v]) => (
              <div key={k} className="flex items-center gap-2 mb-1">
                <div className="text-[10px] w-16 opacity-80">{STAT_LABELS[k]}</div>
                <div className="flex-1 h-1.5 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${v}%`, background: tier.glow }}
                  />
                </div>
                <div className="text-[10px] w-6 text-right opacity-80">{v}</div>
              </div>
            ))}
          </div>

          <div className="mt-2 text-[10px]">
            <span className="opacity-60">Grants: </span>
            {Object.entries(saint.grants).map(([k, v]) => (
              <span key={k} className="mr-2" style={{ color: tier.glow }}>
                +{v} {k}
              </span>
            ))}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
