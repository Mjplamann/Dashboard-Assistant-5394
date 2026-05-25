import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Lock } from 'lucide-react';
import { saints, TIERS, TIER_IDS } from '@/data/saints';
import { virtues, VIRTUE_IDS, levelFor } from '@/data/virtues';
import { useProfile } from '@/hooks/useProfile';
import SaintCard from '@/components/SaintCard';
import SaintPortrait from '@/components/SaintPortrait';

export default function Collection() {
  const navigate = useNavigate();
  const { profile } = useProfile();
  const [activeSaint, setActiveSaint] = useState(null);
  const [tab, setTab] = useState('saints');

  const grouped = useMemo(() => {
    const out = {};
    for (const t of TIER_IDS) out[t] = saints.filter((s) => s.tier === t);
    return out;
  }, []);

  const collected = Object.keys(profile.collection).length;

  return (
    <div className="fixed inset-0 overflow-y-auto text-white" style={{ background: '#070414' }}>
      <div className="max-w-4xl mx-auto px-5 pt-6 pb-32">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/mysteries')}
            className="rounded-full bg-white/10 hover:bg-white/20 p-2"
            aria-label="Back"
          >
            <ArrowLeft size={16} />
          </button>
          <div>
            <div className="text-[10px] uppercase tracking-[0.4em] opacity-60" style={{ color: '#ffd76b' }}>
              Communio Sanctorum
            </div>
            <h1 className="text-2xl mt-0.5" style={{ fontFamily: 'Cormorant Garamond, serif', fontWeight: 600 }}>
              Your Collection
            </h1>
          </div>
        </div>

        <div className="mt-5 flex gap-2">
          <Tab id="saints" current={tab} setTab={setTab} label={`Saints · ${collected}/${saints.length}`} />
          <Tab id="virtues" current={tab} setTab={setTab} label="Virtues" />
        </div>

        {tab === 'saints' && (
          <div className="mt-6 space-y-8">
            {TIER_IDS.map((tid) => {
              const tier = TIERS[tid];
              const pool = grouped[tid];
              const owned = pool.filter((s) => profile.collection[s.id]).length;
              return (
                <section key={tid}>
                  <div className="flex items-baseline justify-between mb-3">
                    <div>
                      <div className="text-[10px] uppercase tracking-widest" style={{ color: tier.glow }}>
                        {tier.name}
                      </div>
                      <div className="text-lg" style={{ fontFamily: 'Cormorant Garamond, serif', color: tier.glow }}>
                        {tier.label} {Array.from({ length: tier.starCount }).map(() => '★').join('')}
                      </div>
                    </div>
                    <div className="text-[11px] opacity-70 tabular-nums">{owned} / {pool.length}</div>
                  </div>
                  <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3">
                    {pool.map((s) => {
                      const entry = profile.collection[s.id];
                      const owned = !!entry;
                      return (
                        <button
                          key={s.id}
                          onClick={() => owned && setActiveSaint(s)}
                          className="relative aspect-[3/4] rounded-xl overflow-hidden group"
                          style={{
                            boxShadow: owned
                              ? `0 6px 18px -6px ${tier.glow}55, 0 0 0 1px ${tier.border}`
                              : `0 0 0 1px #ffffff15`,
                            background: '#0a0612',
                          }}
                        >
                          {owned ? (
                            <>
                              <SaintPortrait saint={s} tier={tier} size={150} />
                              <div
                                className="absolute inset-x-0 bottom-0 px-2 py-1.5 text-[10px]"
                                style={{
                                  background: 'linear-gradient(to top, #0a0612 70%, transparent)',
                                  color: tier.glow,
                                  fontFamily: 'Cormorant Garamond, serif',
                                }}
                              >
                                <div className="truncate">{s.name.replace('St. ', '')}</div>
                                {entry.count > 1 && (
                                  <div className="text-[9px] opacity-70">×{entry.count}</div>
                                )}
                              </div>
                            </>
                          ) : (
                            <div className="absolute inset-0 flex flex-col items-center justify-center text-white/30">
                              <Lock size={18} />
                              <div className="text-[10px] mt-1 uppercase tracking-widest">?</div>
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>
        )}

        {tab === 'virtues' && (
          <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {VIRTUE_IDS.map((vid) => {
              const v = virtues[vid];
              const xp = profile.virtues[vid] ?? 0;
              const { current, next, progress } = levelFor(xp);
              return (
                <motion.div
                  key={vid}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="rounded-xl bg-white/5 border border-white/10 p-4"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className="w-9 h-9 rounded-full flex items-center justify-center"
                      style={{ background: `${v.color}33`, color: v.color }}
                    >
                      <span className="text-base">{v.glyph}</span>
                    </div>
                    <div className="flex-1">
                      <div className="flex items-baseline justify-between">
                        <div
                          className="text-lg leading-none"
                          style={{ fontFamily: 'Cormorant Garamond, serif', color: v.color, fontWeight: 600 }}
                        >
                          {v.name}
                        </div>
                        <div className="text-[10px] opacity-70 tabular-nums">
                          Lv {current.level} · {current.title}
                        </div>
                      </div>
                      <div className="text-[10.5px] opacity-60 italic mt-0.5">{v.description}</div>
                    </div>
                  </div>
                  <div className="mt-3">
                    <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                      <motion.div
                        className="h-full"
                        style={{ background: v.color }}
                        initial={{ width: 0 }}
                        animate={{ width: `${progress * 100}%` }}
                        transition={{ duration: 0.8 }}
                      />
                    </div>
                    <div className="mt-1 flex justify-between text-[10px] opacity-60 tabular-nums">
                      <span>{xp} XP</span>
                      <span>
                        {next.xp > current.xp ? `${next.xp} XP · ${next.title}` : 'Max'}
                      </span>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>

      {/* Active card modal */}
      {activeSaint && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-6"
          onClick={() => setActiveSaint(null)}
        >
          <div onClick={(e) => e.stopPropagation()}>
            <SaintCard saint={activeSaint} size="lg" foilSeed={1} />
            <div className="mt-3 text-[10px] uppercase tracking-widest opacity-60 text-center">
              Tap card to flip · Tap outside to close
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Tab({ id, current, setTab, label }) {
  const active = id === current;
  return (
    <button
      onClick={() => setTab(id)}
      className="px-3 py-1.5 text-[12px] rounded-full transition"
      style={{
        background: active ? '#ffd76b' : 'rgba(255,255,255,0.06)',
        color: active ? '#1b0f33' : '#fff',
        border: active ? '1px solid #ffd76b' : '1px solid rgba(255,255,255,0.1)',
      }}
    >
      {label}
    </button>
  );
}
