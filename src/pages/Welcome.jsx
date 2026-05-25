import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useProfile } from '@/hooks/useProfile';

export default function Welcome() {
  const { profile, setName } = useProfile();
  const navigate = useNavigate();
  const [draft, setDraft] = useState(profile.name || '');

  function enter(e) {
    e?.preventDefault();
    if (draft.trim()) setName(draft.trim());
    navigate('/mysteries');
  }

  return (
    <div className="fixed inset-0 overflow-hidden text-white" style={{ background: '#070414' }}>
      <BackdropStars />

      <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9 }}
        >
          <div className="text-[10px] tracking-[0.5em] opacity-70 uppercase mb-2" style={{ color: '#ffd76b' }}>
            Ora et Contempla
          </div>
          <h1
            className="text-5xl sm:text-6xl"
            style={{ fontFamily: 'Cormorant Garamond, serif', fontWeight: 600, color: '#fff' }}
          >
            Rosaria
          </h1>
          <div className="mt-3 text-sm opacity-70 max-w-xs">
            Pray the Rosary, bead by bead. Collect the saints. Grow in virtue.
          </div>
        </motion.div>

        <motion.form
          onSubmit={enter}
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5, duration: 0.7 }}
          className="mt-12 w-full max-w-sm"
        >
          <label className="block text-[10px] tracking-widest uppercase opacity-60 mb-2">
            Name (optional)
          </label>
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="e.g. Maria"
            className="w-full bg-white/5 border border-white/15 rounded-xl px-4 py-3 text-center focus:outline-none focus:border-amber-300/60"
          />
          <button
            type="submit"
            className="mt-4 w-full rounded-xl py-3 font-medium"
            style={{
              background: 'linear-gradient(90deg, #ffd76b, #ffba5a)',
              color: '#1b0f33',
            }}
          >
            Enter
          </button>
          {profile.rosariesPrayed > 0 && (
            <div className="mt-4 text-[12px] opacity-60">
              Welcome back. {profile.rosariesPrayed} rosaries prayed · {profile.streak.current}-day streak
            </div>
          )}
        </motion.form>
      </div>
    </div>
  );
}

function BackdropStars() {
  const stars = Array.from({ length: 60 }).map((_, i) => ({
    id: i,
    x: Math.random() * 100,
    y: Math.random() * 100,
    r: 0.3 + Math.random() * 1.4,
    delay: Math.random() * 4,
    dur: 2 + Math.random() * 4,
  }));
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
      <defs>
        <radialGradient id="welcomeBg" cx="50%" cy="40%" r="80%">
          <stop offset="0%" stopColor="#1a1136" stopOpacity="1" />
          <stop offset="60%" stopColor="#070414" stopOpacity="1" />
        </radialGradient>
      </defs>
      <rect x="0" y="0" width="100" height="100" fill="url(#welcomeBg)" />
      {stars.map((s) => (
        <circle key={s.id} cx={s.x} cy={s.y} r={s.r} fill="#fff7d6">
          <animate
            attributeName="opacity"
            values="0.15;0.85;0.15"
            dur={`${s.dur}s`}
            begin={`${s.delay}s`}
            repeatCount="indefinite"
          />
        </circle>
      ))}
    </svg>
  );
}
