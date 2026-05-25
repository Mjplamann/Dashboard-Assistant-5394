// The seven heroic virtues plus humility. Each rosary contributes XP toward
// virtues tied to the mystery prayed.

export const virtues = {
  faith: {
    id: 'faith',
    name: 'Faith',
    color: '#6db2ff',
    glyph: '✝',
    description: 'Belief that holds when the lights go out.',
  },
  hope: {
    id: 'hope',
    name: 'Hope',
    color: '#7ad7c0',
    glyph: '⚓',
    description: 'The forward lean of the soul toward heaven.',
  },
  charity: {
    id: 'charity',
    name: 'Charity',
    color: '#ff7a8a',
    glyph: '♥',
    description: 'Love poured out, freely, for God and neighbor.',
  },
  prudence: {
    id: 'prudence',
    name: 'Prudence',
    color: '#c7a3ff',
    glyph: '⚖',
    description: 'Right reason in action; the eyes of the soul.',
  },
  justice: {
    id: 'justice',
    name: 'Justice',
    color: '#ffd76b',
    glyph: '⚔',
    description: 'Giving to each what is due, beginning with God.',
  },
  fortitude: {
    id: 'fortitude',
    name: 'Fortitude',
    color: '#ff8c5a',
    glyph: '🛡',
    description: 'Steadiness in the long, costly good.',
  },
  temperance: {
    id: 'temperance',
    name: 'Temperance',
    color: '#8ad3a8',
    glyph: '◯',
    description: 'Right measure; mastery of self.',
  },
  humility: {
    id: 'humility',
    name: 'Humility',
    color: '#b9b3a4',
    glyph: '✦',
    description: 'Standing in the truth before God.',
  },
  wisdom: {
    id: 'wisdom',
    name: 'Wisdom',
    color: '#e8c46b',
    glyph: '☉',
    description: 'Tasting the things of God.',
  },
  obedience: {
    id: 'obedience',
    name: 'Obedience',
    color: '#a3c9ff',
    glyph: '✧',
    description: 'The fiat — Yes — that opens every door.',
  },
  patience: {
    id: 'patience',
    name: 'Patience',
    color: '#dbb38a',
    glyph: '⏳',
    description: 'Suffering held in love until it ripens.',
  },
};

export const VIRTUE_IDS = Object.keys(virtues);

// XP table: each level requires more XP than the last.
// Levels are 0..10. Title at each tier.
export const virtueLevels = [
  { level: 0, xp: 0, title: 'Seedling' },
  { level: 1, xp: 25, title: 'Stirring' },
  { level: 2, xp: 75, title: 'Kindled' },
  { level: 3, xp: 175, title: 'Steady Flame' },
  { level: 4, xp: 350, title: 'Bright' },
  { level: 5, xp: 600, title: 'Radiant' },
  { level: 6, xp: 950, title: 'Burning' },
  { level: 7, xp: 1400, title: 'Pillar' },
  { level: 8, xp: 2000, title: 'Beacon' },
  { level: 9, xp: 2750, title: 'Glory' },
  { level: 10, xp: 3650, title: 'Heroic' },
];

export function levelFor(xp) {
  let last = virtueLevels[0];
  for (const tier of virtueLevels) {
    if (xp >= tier.xp) last = tier;
    else break;
  }
  const next = virtueLevels[Math.min(last.level + 1, virtueLevels.length - 1)];
  const progress =
    next.xp === last.xp ? 1 : Math.min(1, (xp - last.xp) / (next.xp - last.xp));
  return { current: last, next, progress };
}
