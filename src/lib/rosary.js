import { mysteries } from '@/data/mysteries';
import { introIntentions } from '@/data/prayers';

// Builds the full ordered sequence of "beads" for a chosen mystery.
// Each bead is one tap/swipe to advance.
//
// Step shapes:
//   { kind: 'open' | 'creed' | 'intro-our' | 'intro-hail' | 'intro-glory'
//          | 'announce' | 'our' | 'hail' | 'glory' | 'fatima'
//          | 'salve' | 'close' | 'sign-out' | 'complete' }
//
// Decade-related steps carry { decadeIndex, beadIndex? }.

export function buildSequence(mysteryId) {
  const mystery = mysteries[mysteryId];
  if (!mystery) throw new Error(`Unknown mystery ${mysteryId}`);

  const steps = [];

  steps.push({ kind: 'open', label: 'Sign of the Cross' });
  steps.push({ kind: 'creed', label: "Apostles' Creed" });
  steps.push({ kind: 'intro-our', label: 'Our Father', intention: 'For the gift of God' });

  introIntentions.forEach((it, i) => {
    steps.push({
      kind: 'intro-hail',
      label: 'Hail Mary',
      intention: it.text,
      virtue: it.virtue,
      beadIndex: i,
    });
  });
  steps.push({ kind: 'intro-glory', label: 'Glory Be' });

  mystery.decades.forEach((decade, dIdx) => {
    steps.push({
      kind: 'announce',
      decadeIndex: dIdx,
      label: `${dIdx + 1}. ${decade.name}`,
    });
    steps.push({
      kind: 'our',
      decadeIndex: dIdx,
      label: 'Our Father',
    });
    for (let b = 0; b < 10; b++) {
      steps.push({
        kind: 'hail',
        decadeIndex: dIdx,
        beadIndex: b,
        label: `Hail Mary ${b + 1} of 10`,
      });
    }
    steps.push({
      kind: 'glory',
      decadeIndex: dIdx,
      label: 'Glory Be',
    });
    steps.push({
      kind: 'fatima',
      decadeIndex: dIdx,
      label: 'Fatima Prayer',
    });
  });

  steps.push({ kind: 'salve', label: 'Hail, Holy Queen' });
  steps.push({ kind: 'close', label: 'Closing Prayer' });
  steps.push({ kind: 'sign-out', label: 'Sign of the Cross' });
  steps.push({ kind: 'complete', label: 'Rosary Complete' });

  return { mystery, steps };
}

// Map a step to a prayer key from /data/prayers.
export const stepToPrayer = {
  open: 'signOfTheCross',
  creed: 'apostlesCreed',
  'intro-our': 'ourFather',
  'intro-hail': 'hailMary',
  'intro-glory': 'gloryBe',
  our: 'ourFather',
  hail: 'hailMary',
  glory: 'gloryBe',
  fatima: 'fatima',
  salve: 'hailHolyQueen',
  close: 'closing',
  'sign-out': 'signOfTheCross',
};

// For the rosary loop diagram. Returns 59 nodes:
//   1 cross + 1 large bead (Our Father intro) + 3 small (intro Hail Marys) + 1 large (intro Glory + decade junction)
//   then for each of 5 decades: 1 large (Our Father) + 10 small (Hail Marys)
//   plus a centerpiece medal where the loop joins.
// We map each step to a node index (or null if it's narration only).
export function buildBeadMap(steps) {
  // beadGraph order: cross(0), intro-our(1), intro-hail x3 (2,3,4), intro-glory(5),
  // then decade1: announce-marker uses decade's our-bead position
  // decade i has 11 nodes: our (1) + hail x10
  // Total nodes: 6 + 5*11 = 61, plus centerpiece (not in nodes).
  const map = new Array(steps.length).fill(null);

  // Find intro positions in steps
  steps.forEach((step, idx) => {
    if (step.kind === 'open' || step.kind === 'sign-out') {
      map[idx] = 0; // cross
    } else if (step.kind === 'creed') {
      map[idx] = 0; // also on cross
    } else if (step.kind === 'intro-our') {
      map[idx] = 1;
    } else if (step.kind === 'intro-hail') {
      map[idx] = 2 + step.beadIndex;
    } else if (step.kind === 'intro-glory') {
      map[idx] = 5;
    } else if (step.kind === 'announce') {
      // hover on the decade Our Father
      map[idx] = 6 + step.decadeIndex * 11;
    } else if (step.kind === 'our') {
      map[idx] = 6 + step.decadeIndex * 11;
    } else if (step.kind === 'hail') {
      map[idx] = 6 + step.decadeIndex * 11 + 1 + step.beadIndex;
    } else if (step.kind === 'glory' || step.kind === 'fatima') {
      // sit on the last Hail Mary of the decade
      map[idx] = 6 + step.decadeIndex * 11 + 10;
    } else if (step.kind === 'salve' || step.kind === 'close') {
      // centerpiece (-1 sentinel)
      map[idx] = -1;
    } else if (step.kind === 'complete') {
      map[idx] = -1;
    }
  });

  return map;
}

export const TOTAL_BEAD_NODES = 6 + 5 * 11; // 61
