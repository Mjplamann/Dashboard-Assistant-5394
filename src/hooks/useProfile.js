import { useCallback, useEffect, useState } from 'react';
import { VIRTUE_IDS } from '@/data/virtues';

const STORAGE_KEY = 'rosaria.profile.v1';

function emptyVirtues() {
  const v = {};
  for (const id of VIRTUE_IDS) v[id] = 0;
  return v;
}

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

function daysBetween(a, b) {
  const ad = new Date(a + 'T00:00:00Z').getTime();
  const bd = new Date(b + 'T00:00:00Z').getTime();
  return Math.round((bd - ad) / (1000 * 60 * 60 * 24));
}

function freshProfile() {
  return {
    name: '',
    joined: todayISO(),
    rosariesPrayed: 0,
    rosariesByMystery: { joyful: 0, sorrowful: 0, glorious: 0, luminous: 0 },
    virtues: emptyVirtues(),
    collection: {}, // saintId -> { count, firstAcquired, lastAcquired }
    streak: { current: 0, longest: 0, lastDate: null },
    lastSeed: null,
  };
}

function loadRaw() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return { ...freshProfile(), ...parsed, virtues: { ...emptyVirtues(), ...(parsed.virtues || {}) } };
  } catch {
    return null;
  }
}

function persist(p) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(p));
  } catch {
    // storage may be full or blocked; not fatal
  }
}

export function useProfile() {
  const [profile, setProfile] = useState(() => loadRaw() ?? freshProfile());

  useEffect(() => {
    persist(profile);
  }, [profile]);

  const setName = useCallback((name) => {
    setProfile((p) => ({ ...p, name }));
  }, []);

  const reset = useCallback(() => {
    const fresh = freshProfile();
    setProfile(fresh);
  }, []);

  const recordRosary = useCallback(
    ({ mysteryId, virtueGrants, saint }) => {
      setProfile((p) => {
        const next = { ...p };
        next.rosariesPrayed = p.rosariesPrayed + 1;
        next.rosariesByMystery = {
          ...p.rosariesByMystery,
          [mysteryId]: (p.rosariesByMystery[mysteryId] ?? 0) + 1,
        };
        next.virtues = { ...p.virtues };
        for (const [k, v] of Object.entries(virtueGrants || {})) {
          next.virtues[k] = (next.virtues[k] ?? 0) + v;
        }
        // streak
        const today = todayISO();
        const last = p.streak.lastDate;
        let current = p.streak.current;
        if (!last) current = 1;
        else if (last === today) current = current; // already counted today
        else if (daysBetween(last, today) === 1) current = current + 1;
        else current = 1;
        next.streak = {
          current,
          longest: Math.max(p.streak.longest, current),
          lastDate: today,
        };
        // collection
        if (saint) {
          const existing = p.collection[saint.id];
          next.collection = {
            ...p.collection,
            [saint.id]: {
              count: (existing?.count ?? 0) + 1,
              firstAcquired: existing?.firstAcquired ?? today,
              lastAcquired: today,
            },
          };
        }
        return next;
      });
    },
    [],
  );

  return { profile, setName, reset, recordRosary, setProfile };
}
