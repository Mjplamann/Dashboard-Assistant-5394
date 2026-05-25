import { useCallback } from 'react';

// Wraps navigator.vibrate with sensible patterns and graceful fallback.
// Different "strengths" map to different vibration durations.

const PATTERNS = {
  bead: 8,
  bead_strong: [14],
  decade: [12, 40, 24],
  complete: [20, 60, 20, 60, 80],
  unlock: [30, 40, 30, 40, 30, 80],
  fail: [40, 30, 40],
  soft: 4,
};

export function useHaptic() {
  return useCallback((kind = 'bead') => {
    try {
      if (typeof navigator === 'undefined' || !navigator.vibrate) return;
      navigator.vibrate(PATTERNS[kind] ?? PATTERNS.bead);
    } catch {
      // some browsers throw when vibrate is restricted; ignore
    }
  }, []);
}
