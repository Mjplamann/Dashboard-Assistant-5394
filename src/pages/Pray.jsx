import { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { motion, AnimatePresence, useMotionValue, useTransform } from 'framer-motion';
import { ChevronUp, X, Hand } from 'lucide-react';
import { buildSequence, buildBeadMap, stepToPrayer } from '@/lib/rosary';
import { prayers } from '@/data/prayers';
import { freshSeed } from '@/lib/random';
import { useHaptic } from '@/hooks/useHaptic';
import { useProfile } from '@/hooks/useProfile';
import { drawSaint } from '@/lib/draw';
import MeditationCanvas from '@/components/MeditationCanvas';
import RosaryLoop from '@/components/RosaryLoop';

export default function Pray() {
  const { mysteryId } = useParams();
  const navigate = useNavigate();
  const haptic = useHaptic();
  const { profile, recordRosary } = useProfile();

  const { mystery, steps } = useMemo(() => buildSequence(mysteryId), [mysteryId]);
  const beadMap = useMemo(() => buildBeadMap(steps), [steps]);

  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  // Per-step seed so meditation art is unique each tap. Stored so going back yields same art.
  const seedsRef = useRef([]);
  if (seedsRef.current.length === 0) {
    seedsRef.current = steps.map(() => freshSeed());
  }

  const step = steps[index];
  const beadNode = beadMap[index];
  const isDecadeStep = step.kind === 'hail' || step.kind === 'our' || step.kind === 'announce' || step.kind === 'glory' || step.kind === 'fatima';
  const decade = isDecadeStep ? mystery.decades[step.decadeIndex] : null;
  const seed = seedsRef.current[index];

  const advance = useCallback(() => {
    if (index >= steps.length - 1) return;
    const nextStep = steps[index + 1];
    haptic(nextStep.kind === 'announce' ? 'decade' : 'bead');
    setDirection(1);
    setIndex((i) => i + 1);
  }, [index, steps, haptic]);

  const back = useCallback(() => {
    if (index === 0) return;
    haptic('soft');
    setDirection(-1);
    setIndex((i) => i - 1);
  }, [index, haptic]);

  // Trigger completion + saint draw exactly once
  const completedRef = useRef(false);
  useEffect(() => {
    if (step.kind === 'complete' && !completedRef.current) {
      completedRef.current = true;
      haptic('complete');
      const allVirtueGrants = mystery.decades.reduce((acc, d) => {
        acc[d.virtue] = (acc[d.virtue] ?? 0) + 8;
        return acc;
      }, {});
      // small bonus for the intro Hail Marys
      allVirtueGrants.faith = (allVirtueGrants.faith ?? 0) + 3;
      allVirtueGrants.hope = (allVirtueGrants.hope ?? 0) + 3;
      allVirtueGrants.charity = (allVirtueGrants.charity ?? 0) + 3;
      // virtues from the patroness's grants come later in Reveal
      const saint = drawSaint({ rosariesSinceRare: profile.rosariesPrayed % 50 });
      recordRosary({
        mysteryId,
        virtueGrants: allVirtueGrants,
        saint,
      });
      // Persist the drawn saint id for the reveal screen
      sessionStorage.setItem('rosaria.lastDraw', JSON.stringify({ saintId: saint.id, mysteryId }));
      setTimeout(() => {
        navigate('/reveal');
      }, 1100);
    }
  }, [step, mystery, mysteryId, navigate, profile.rosariesPrayed, recordRosary, haptic]);

  // Keyboard nav
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === ' ' || e.key === 'ArrowDown' || e.key === 'ArrowRight' || e.key === 'Enter') {
        e.preventDefault();
        advance();
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
        e.preventDefault();
        back();
      } else if (e.key === 'Escape') {
        navigate('/mysteries');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [advance, back, navigate]);

  // Scroll wheel advance (throttled)
  const wheelLockRef = useRef(0);
  useEffect(() => {
    const onWheel = (e) => {
      const now = Date.now();
      if (now - wheelLockRef.current < 380) return;
      wheelLockRef.current = now;
      if (e.deltaY > 12) advance();
      else if (e.deltaY < -12) back();
    };
    window.addEventListener('wheel', onWheel, { passive: true });
    return () => window.removeEventListener('wheel', onWheel);
  }, [advance, back]);

  // Drag handling
  const y = useMotionValue(0);
  const dragOpacity = useTransform(y, [-260, 0, 260], [0, 1, 0]);
  const dragScale = useTransform(y, [-260, 0, 260], [0.94, 1, 0.94]);

  const onDragEnd = (_, info) => {
    if (info.offset.y < -80 || info.velocity.y < -300) {
      advance();
    } else if (info.offset.y > 100 || info.velocity.y > 400) {
      back();
    }
    y.set(0);
  };

  const prayerKey = stepToPrayer[step.kind];
  const prayer = prayerKey ? prayers[prayerKey] : null;

  // Build per-step subtitle
  let subtitle = null;
  if (step.kind === 'announce') subtitle = `Decade ${step.decadeIndex + 1}`;
  else if (step.kind === 'hail') subtitle = `Bead ${step.beadIndex + 1} of 10`;
  else if (step.kind === 'intro-hail') subtitle = `For ${step.virtue}`;
  else if (step.kind === 'fatima') subtitle = 'After each decade';

  const totalSteps = steps.length;
  const progressPct = ((index + 1) / totalSteps) * 100;

  return (
    <div
      className="fixed inset-0 overflow-hidden text-white"
      style={{ background: mystery.palette.deep }}
    >
      {/* Top progress + nav */}
      <div className="absolute top-0 inset-x-0 z-30 px-4 pt-4 flex items-center gap-3">
        <button
          onClick={() => navigate('/mysteries')}
          className="rounded-full bg-white/10 hover:bg-white/20 backdrop-blur p-2 transition"
          aria-label="Close"
        >
          <X size={16} />
        </button>
        <div className="flex-1 h-1 rounded-full bg-white/10 overflow-hidden">
          <motion.div
            className="h-full"
            style={{ background: mystery.palette.gold }}
            animate={{ width: `${progressPct}%` }}
            transition={{ type: 'spring', stiffness: 100, damping: 18 }}
          />
        </div>
        <div className="text-[11px] tabular-nums opacity-70 w-12 text-right">
          {index + 1}/{totalSteps}
        </div>
      </div>

      {/* Backdrop: a fresh meditation canvas per bead */}
      <AnimatePresence mode="wait">
        <motion.div
          key={`bg-${index}`}
          initial={{ opacity: 0, scale: 1.04 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.98 }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
          className="absolute inset-0"
        >
          <MeditationCanvas
            seed={seed}
            palette={mystery.palette}
            sigil={mystery.sigil}
          />
        </motion.div>
      </AnimatePresence>

      {/* Text legibility scrim — gentle dark band behind the prayer */}
      <div
        className="absolute inset-x-0 top-0 bottom-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse 75% 50% at 50% 48%, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0.18) 60%, transparent 100%)',
        }}
      />

      {/* Card stack */}
      <div className="absolute inset-0 flex items-center justify-center px-6">
        <AnimatePresence custom={direction} mode="wait">
          <motion.div
            key={`step-${index}`}
            custom={direction}
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={0.4}
            style={{ y, opacity: dragOpacity, scale: dragScale }}
            onDragEnd={onDragEnd}
            initial={{
              y: direction > 0 ? 70 : -70,
              opacity: 0,
              scale: 0.98,
              filter: 'blur(8px)',
            }}
            animate={{ y: 0, opacity: 1, scale: 1, filter: 'blur(0px)' }}
            exit={{
              y: direction > 0 ? -90 : 90,
              opacity: 0,
              scale: 0.96,
              filter: 'blur(8px)',
            }}
            transition={{ type: 'spring', stiffness: 130, damping: 18 }}
            className="w-full max-w-md text-center cursor-pointer touch-none"
            onClick={advance}
          >
            {step.kind === 'complete' ? (
              <CompletionCard mystery={mystery} />
            ) : (
              <PrayerView
                step={step}
                prayer={prayer}
                decade={decade}
                subtitle={subtitle}
                mystery={mystery}
                index={index}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Bottom: rosary loop + hint */}
      <div className="absolute bottom-0 inset-x-0 z-20 pb-4 flex flex-col items-center gap-1 pointer-events-none">
        <div className="opacity-70">
          <RosaryLoop activeNode={beadNode} palette={mystery.palette} size={150} />
        </div>
        <motion.div
          className="flex items-center gap-1.5 text-[11px] opacity-50"
          animate={{ y: [0, -3, 0] }}
          transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
        >
          <ChevronUp size={14} />
          <span>swipe up · tap · space</span>
          <Hand size={12} />
        </motion.div>
      </div>
    </div>
  );
}

function PrayerView({ step, prayer, decade, subtitle, mystery, index }) {
  const title = prayer?.title ?? step.label;
  const showMeditation = step.kind === 'announce';
  // For the bead Hail Marys, rotate a meditation prompt from the decade
  const prompt = useMemo(() => {
    if (!decade) return null;
    if (step.kind === 'hail') {
      return decade.prompts[step.beadIndex % decade.prompts.length];
    }
    if (step.kind === 'announce') return decade.meditation;
    if (step.kind === 'our' || step.kind === 'glory' || step.kind === 'fatima') {
      return decade.prompts[index % decade.prompts.length];
    }
    return null;
  }, [step, decade, index]);

  return (
    <div className="space-y-4">
      <div
        className="text-[10px] uppercase tracking-[0.3em] opacity-70"
        style={{ color: mystery.palette.gold }}
      >
        {mystery.name}
      </div>
      {subtitle && (
        <div className="text-[11px] uppercase tracking-widest opacity-60">{subtitle}</div>
      )}
      <h1
        className="text-3xl sm:text-4xl leading-tight"
        style={{ fontFamily: 'Cormorant Garamond, serif', fontWeight: 600, color: '#fff' }}
      >
        {title}
      </h1>

      {showMeditation && decade && (
        <div
          className="text-[14px] opacity-90 italic mt-1"
          style={{ color: mystery.palette.glow }}
        >
          {decade.verse}
        </div>
      )}

      {prayer && (
        <div
          className="text-base sm:text-[17px] leading-relaxed opacity-95 max-w-prose mx-auto whitespace-pre-line"
          style={{ fontFamily: 'Cormorant Garamond, serif' }}
        >
          {prayer.text}
        </div>
      )}

      {prayer && prayer.instruction && (
        <div className="text-xs opacity-60 italic">{prayer.instruction}</div>
      )}

      {prompt && (
        <div className="pt-3">
          <div
            className="inline-block px-4 py-2 rounded-xl text-[13px] backdrop-blur"
            style={{
              background: '#0a0612aa',
              border: `1px solid ${mystery.palette.gold}55`,
              color: mystery.palette.glow,
            }}
          >
            ✧ {prompt}
          </div>
        </div>
      )}

      {decade && (step.kind === 'hail' || step.kind === 'our') && (
        <div className="pt-2 text-[10px] uppercase tracking-widest opacity-50">
          Fruit · {decade.fruit}
        </div>
      )}
    </div>
  );
}

function CompletionCard({ mystery }) {
  return (
    <div className="space-y-4">
      <motion.div
        initial={{ scale: 0.6, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 100, damping: 14 }}
        className="text-6xl"
        style={{ color: mystery.palette.glow }}
      >
        ✠
      </motion.div>
      <h1
        className="text-3xl"
        style={{ fontFamily: 'Cormorant Garamond, serif', color: mystery.palette.glow, fontWeight: 600 }}
      >
        Rosary Complete
      </h1>
      <div className="text-sm opacity-80">A new soul is rising to meet you…</div>
    </div>
  );
}
