import { TIERS, saints } from '@/data/saints';

// Weighted random saint draw, with optional pity for repeated commons.
export function drawSaint({ rosariesSinceRare = 0 } = {}) {
  // Pity: every 10th rosary, guarantee at least rare. Every 50th, at least legendary.
  const entries = Object.values(TIERS);
  let minTierIndex = 0;
  if (rosariesSinceRare >= 50) minTierIndex = 3; // legendary
  else if (rosariesSinceRare >= 10) minTierIndex = 1; // rare

  const allowed = entries.slice(minTierIndex);
  const totalWeight = allowed.reduce((s, t) => s + t.weight, 0);
  let pick = Math.random() * totalWeight;
  let chosenTier = allowed[0];
  for (const t of allowed) {
    if (pick < t.weight) {
      chosenTier = t;
      break;
    }
    pick -= t.weight;
  }
  const pool = saints.filter((s) => s.tier === chosenTier.id);
  return pool[Math.floor(Math.random() * pool.length)];
}
