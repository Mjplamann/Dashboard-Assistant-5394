import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Sparkles, Layers, Flame, Sun, Cloud, Hammer } from 'lucide-react';
import { MYSTERY_IDS, mysteries, todaysMystery } from '@/data/mysteries';
import { useProfile } from '@/hooks/useProfile';
import MeditationCanvas from '@/components/MeditationCanvas';

const ICONS = {
  joyful: Sun,
  sorrowful: Hammer,
  glorious: Sparkles,
  luminous: Flame,
};

export default function MysterySelect() {
  const navigate = useNavigate();
  const { profile } = useProfile();
  const todays = todaysMystery();

  return (
    <div className="fixed inset-0 overflow-y-auto text-white" style={{ background: '#070414' }}>
      <div className="max-w-3xl mx-auto px-5 pt-8 pb-32">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-[10px] tracking-[0.4em] uppercase opacity-60" style={{ color: '#ffd76b' }}>
              Choose a Mystery
            </div>
            <h1
              className="mt-1 text-3xl"
              style={{ fontFamily: 'Cormorant Garamond, serif', fontWeight: 600 }}
            >
              {profile.name ? `Pax tibi, ${profile.name}` : 'Pax tibi'}
            </h1>
          </div>
          <button
            onClick={() => navigate('/collection')}
            className="rounded-full bg-white/5 hover:bg-white/10 border border-white/10 px-3 py-2 text-[12px] flex items-center gap-1.5"
          >
            <Layers size={14} /> Collection
          </button>
        </div>

        <Stats profile={profile} />

        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {MYSTERY_IDS.map((id, i) => {
            const m = mysteries[id];
            const Icon = ICONS[id] ?? Cloud;
            const isToday = id === todays;
            return (
              <motion.button
                key={id}
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.08, duration: 0.6 }}
                whileHover={{ scale: 1.02, y: -2 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => navigate(`/pray/${id}`)}
                className="group relative h-44 rounded-2xl overflow-hidden text-left p-5 flex flex-col justify-between"
                style={{
                  boxShadow: `0 16px 30px -10px ${m.palette.deep}, 0 0 0 1px ${m.palette.gold}33`,
                }}
              >
                <div className="absolute inset-0">
                  <MeditationCanvas
                    seed={1000 + i}
                    palette={m.palette}
                    sigil={m.sigil}
                    intensity={0.7}
                  />
                </div>
                <div className="relative flex items-start justify-between">
                  <div
                    className="rounded-full p-2"
                    style={{ background: '#0a0612aa', color: m.palette.glow }}
                  >
                    <Icon size={18} />
                  </div>
                  {isToday && (
                    <div
                      className="text-[10px] uppercase tracking-widest px-2 py-1 rounded-full"
                      style={{ background: '#0a0612cc', color: m.palette.gold, border: `1px solid ${m.palette.gold}55` }}
                    >
                      Today
                    </div>
                  )}
                </div>
                <div className="relative">
                  <div
                    className="text-2xl"
                    style={{ fontFamily: 'Cormorant Garamond, serif', fontWeight: 600, color: m.palette.glow }}
                  >
                    {m.name}
                  </div>
                  <div className="text-[11px] opacity-80 mt-0.5">{m.subtitle}</div>
                  <div className="text-[10px] uppercase tracking-widest opacity-50 mt-2">
                    {m.days} · {profile.rosariesByMystery[id] ?? 0} prayed
                  </div>
                </div>
              </motion.button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function Stats({ profile }) {
  const tiles = [
    { label: 'Rosaries', value: profile.rosariesPrayed },
    { label: 'Streak', value: `${profile.streak.current}d` },
    { label: 'Best', value: `${profile.streak.longest}d` },
    { label: 'Saints', value: Object.keys(profile.collection).length },
  ];
  return (
    <div className="mt-5 grid grid-cols-4 gap-2">
      {tiles.map((t) => (
        <div
          key={t.label}
          className="rounded-xl bg-white/5 border border-white/10 p-3 text-center"
        >
          <div className="text-lg" style={{ fontFamily: 'Cormorant Garamond, serif', fontWeight: 600 }}>{t.value}</div>
          <div className="text-[10px] uppercase tracking-widest opacity-60">{t.label}</div>
        </div>
      ))}
    </div>
  );
}
