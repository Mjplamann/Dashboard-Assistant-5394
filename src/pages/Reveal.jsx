import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Layers, Repeat } from 'lucide-react';
import { getSaint, TIERS } from '@/data/saints';
import { mysteries } from '@/data/mysteries';
import SaintCard from '@/components/SaintCard';
import MeditationCanvas from '@/components/MeditationCanvas';
import { useHaptic } from '@/hooks/useHaptic';
import { useProfile } from '@/hooks/useProfile';

export default function Reveal() {
  const navigate = useNavigate();
  const haptic = useHaptic();
  const { profile, setProfile } = useProfile();
  const [revealed, setRevealed] = useState(false);

  const draw = useMemo(() => {
    try {
      const raw = sessionStorage.getItem('rosaria.lastDraw');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }, []);

  const saint = draw ? getSaint(draw.saintId) : null;
  const mystery = draw ? mysteries[draw.mysteryId] : null;
  const tier = saint ? TIERS[saint.tier] : null;

  const isDuplicate =
    saint && (profile.collection[saint.id]?.count ?? 0) > 1;

  // Apply saint's virtue grants exactly once
  useEffect(() => {
    if (!saint) return;
    const flagKey = `rosaria.granted.${saint.id}.${draw.mysteryId}.${profile.rosariesPrayed}`;
    if (sessionStorage.getItem(flagKey)) return;
    sessionStorage.setItem(flagKey, '1');
    setProfile((p) => {
      const next = { ...p, virtues: { ...p.virtues } };
      for (const [k, v] of Object.entries(saint.grants || {})) {
        next.virtues[k] = (next.virtues[k] ?? 0) + v;
      }
      return next;
    });
  }, [saint, draw, profile.rosariesPrayed, setProfile]);

  useEffect(() => {
    if (!saint) return;
    const t = setTimeout(() => {
      haptic('unlock');
      setRevealed(true);
    }, 900);
    return () => clearTimeout(t);
  }, [haptic, saint]);

  if (!saint || !mystery) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-black text-white">
        <button
          className="rounded-full bg-white/10 px-4 py-2 text-sm"
          onClick={() => navigate('/mysteries')}
        >
          Return
        </button>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 overflow-hidden text-white" style={{ background: mystery.palette.deep }}>
      <MeditationCanvas
        seed={9999}
        palette={mystery.palette}
        sigil="sun"
        intensity={1.1}
      />

      {/* Curtain reveal */}
      <motion.div
        initial={{ scaleY: 1 }}
        animate={{ scaleY: revealed ? 0 : 1 }}
        transition={{ duration: 0.9, ease: [0.7, 0, 0.3, 1] }}
        style={{ background: '#000', originY: 0 }}
        className="absolute inset-x-0 top-0 bottom-1/2 z-10"
      />
      <motion.div
        initial={{ scaleY: 1 }}
        animate={{ scaleY: revealed ? 0 : 1 }}
        transition={{ duration: 0.9, ease: [0.7, 0, 0.3, 1] }}
        style={{ background: '#000', originY: 1 }}
        className="absolute inset-x-0 bottom-0 top-1/2 z-10"
      />

      <div className="absolute inset-0 z-20 flex flex-col items-center justify-center p-6 text-center">
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: revealed ? 1 : 0, y: revealed ? 0 : 8 }}
          transition={{ delay: 0.4 }}
          className="text-[10px] uppercase tracking-[0.5em] mb-1"
          style={{ color: tier.glow }}
        >
          {isDuplicate ? 'A Second Visit From' : 'You Have Been Visited By'}
        </motion.div>

        <motion.div
          initial={{ scale: 0.55, opacity: 0, rotateY: -40 }}
          animate={{
            scale: revealed ? 1 : 0.55,
            opacity: revealed ? 1 : 0,
            rotateY: revealed ? 0 : -40,
          }}
          transition={{ type: 'spring', stiffness: 90, damping: 14, delay: 0.4 }}
          className="mt-4"
        >
          <SaintCard saint={saint} size="lg" foilSeed={profile.rosariesPrayed} />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: revealed ? 1 : 0, y: revealed ? 0 : 12 }}
          transition={{ delay: 0.9 }}
          className="mt-5 text-[12px] opacity-80 max-w-xs"
        >
          {isDuplicate
            ? `You now hold ${profile.collection[saint.id]?.count} cards of this saint.`
            : `Added to your collection.`}
          <div className="mt-1 opacity-70 italic">{saint.quote}</div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: revealed ? 1 : 0, y: revealed ? 0 : 12 }}
          transition={{ delay: 1.1 }}
          className="mt-6 flex gap-3"
        >
          <button
            onClick={() => navigate('/mysteries')}
            className="rounded-full px-5 py-2.5 text-sm flex items-center gap-2 font-medium"
            style={{ background: tier.glow, color: '#0a0612' }}
          >
            <Repeat size={14} /> Pray Again
          </button>
          <button
            onClick={() => navigate('/collection')}
            className="rounded-full px-5 py-2.5 text-sm flex items-center gap-2 border border-white/20 bg-white/5"
          >
            <Layers size={14} /> Collection
          </button>
        </motion.div>
      </div>
    </div>
  );
}
