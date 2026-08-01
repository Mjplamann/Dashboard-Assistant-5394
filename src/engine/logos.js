/**
 * Team logos.
 *
 * PROVENANCE
 * ----------
 * Logos are served directly from the NCAA's own image CDN, the same source
 * ncaa.com uses:
 *
 *   https://i.turner.ncaa.com/sites/default/files/images/logos/schools/bgl/{slug}.svg
 *
 * They are the trademarks of the respective institutions and are referenced
 * here to identify the team whose statistics are being shown. Nothing is
 * copied into this repository — the marks are hotlinked from the rights
 * holder's CDN rather than redistributed.
 *
 * SLUGS
 * -----
 * NCAA slugs are irregular and cannot be derived from the school name. Two
 * verified examples that break any single rule:
 *
 *   St. John's (Minn.)  ->  saint-johns-mn
 *   St. Olaf            ->  st-olaf
 *
 * So each slug has to be confirmed against the CDN. `verified: true` marks a
 * slug confirmed against ncaa.com; everything else is a convention-based
 * candidate that has NOT been confirmed. Run `npm run logos:resolve` on a
 * machine with open network access to check every candidate and rewrite this
 * table with confirmed values.
 *
 * A wrong slug is harmless: the request 404s and the UI falls back to the
 * team's monogram. Candidates deliberately keep every state disambiguator
 * ("trinity-conn", never bare "trinity") so a miss can never resolve to a
 * different school's mark.
 */

import { LOGO_ASSETS } from './logoAssets.js';

export const NCAA_LOGO_BASE =
  'https://i.turner.ncaa.com/sites/default/files/images/logos/schools';

/** `bgl` is the light-background mark — the variant confirmed to exist. */
export const LOGO_VARIANT = 'bgl';

export function ncaaLogoUrl(slug, variant = LOGO_VARIANT) {
  if (!slug) return null;
  return `${NCAA_LOGO_BASE}/${variant}/${slug}.svg`;
}

/**
 * teamId -> { slug, verified, alts? }
 *
 * `alts` are additional candidates the resolver script should try if the
 * primary slug 404s. Order matters: most likely first.
 */
export const TEAM_LOGOS = {
  // ---- MIAC ----
  sju: { slug: 'saint-johns-mn', verified: true },
  bethel: { slug: 'bethel-mn', verified: true },
  stolaf: { slug: 'st-olaf', verified: true },
  'concordia-mn': { slug: 'concordia-moorhead', verified: false, alts: ['concordia-mn'] },
  gustavus: { slug: 'gustavus-adolphus', verified: false, alts: ['gustavus'] },
  hamline: { slug: 'hamline', verified: false },
  augsburg: { slug: 'augsburg', verified: false },
  carleton: { slug: 'carleton', verified: false },
  macalester: { slug: 'macalester', verified: false },
  'stmarys-mn': { slug: 'saint-marys-mn', verified: false, alts: ['st-marys-mn'] },

  // ---- WIAC ----
  uww: { slug: 'wis-whitewater', verified: true },
  uwl: { slug: 'wis-la-crosse', verified: false },
  uwp: { slug: 'wis-platteville', verified: false },
  uwo: { slug: 'wis-oshkosh', verified: false },
  uws: { slug: 'wis-stout', verified: false },
  uwrf: { slug: 'wis-river-falls', verified: false },
  uwec: { slug: 'wis-eau-claire', verified: false },

  // ---- OAC ----
  'mount-union': { slug: 'mount-union', verified: true },
  'baldwin-wallace': { slug: 'baldwin-wallace', verified: true },
  'ohio-northern': { slug: 'ohio-northern', verified: true },
  otterbein: { slug: 'otterbein', verified: true },
  'john-carroll': { slug: 'john-carroll', verified: false },
  heidelberg: { slug: 'heidelberg', verified: false },
  marietta: { slug: 'marietta', verified: false },
  muskingum: { slug: 'muskingum', verified: false },
  'wilmington-oh': { slug: 'wilmington-oh', verified: false, alts: ['wilmington-ohio'] },
  capital: { slug: 'capital', verified: false },

  // ---- NJAC ----
  rowan: { slug: 'rowan', verified: false },
  cnu: { slug: 'christopher-newport', verified: false },
  salisbury: { slug: 'salisbury', verified: false },
  montclair: { slug: 'montclair-st', verified: false, alts: ['montclair-state'] },
  tcnj: { slug: 'tcnj', verified: false, alts: ['col-of-new-jersey'] },
  kean: { slug: 'kean', verified: false },
  wpu: { slug: 'william-paterson', verified: false },

  // ---- CCIW ----
  'north-central': { slug: 'north-central-ill', verified: false, alts: ['north-central-il'] },
  wheaton: { slug: 'wheaton-ill', verified: false, alts: ['wheaton-il'] },
  'illinois-wesleyan': { slug: 'illinois-wesleyan', verified: false, alts: ['ill-wesleyan'] },
  millikin: { slug: 'millikin', verified: false },
  'augustana-il': { slug: 'augustana-ill', verified: false, alts: ['augustana-il'] },
  carthage: { slug: 'carthage', verified: false },
  'north-park': { slug: 'north-park', verified: false },
  elmhurst: { slug: 'elmhurst', verified: false },

  // ---- NESCAC ----
  amherst: { slug: 'amherst', verified: false },
  williams: { slug: 'williams', verified: false },
  middlebury: { slug: 'middlebury', verified: false },
  'trinity-ct': { slug: 'trinity-conn', verified: false, alts: ['trinity-ct'] },
  wesleyan: { slug: 'wesleyan-conn', verified: false, alts: ['wesleyan-ct'] },
  tufts: { slug: 'tufts', verified: false },
  bates: { slug: 'bates', verified: false },
  bowdoin: { slug: 'bowdoin', verified: false },
  colby: { slug: 'colby', verified: false },
  hamilton: { slug: 'hamilton', verified: false, alts: ['hamilton-ny'] },

  // ---- NCAC ----
  wabash: { slug: 'wabash', verified: false },
  denison: { slug: 'denison', verified: false },
  depauw: { slug: 'depauw', verified: false },
  wittenberg: { slug: 'wittenberg', verified: false },
  'ohio-wesleyan': { slug: 'ohio-wesleyan', verified: false },
  kenyon: { slug: 'kenyon', verified: false },
  hiram: { slug: 'hiram', verified: false },
  allegheny: { slug: 'allegheny', verified: false },
  oberlin: { slug: 'oberlin', verified: false },

  // ---- ODAC ----
  'randolph-macon': { slug: 'randolph-macon', verified: false },
  'hampden-sydney': { slug: 'hampden-sydney', verified: false },
  'washington-lee': { slug: 'washington-lee', verified: false, alts: ['washington-and-lee'] },
  'bridgewater-va': { slug: 'bridgewater-va', verified: false },
  shenandoah: { slug: 'shenandoah', verified: false },
  ferrum: { slug: 'ferrum', verified: false },
  guilford: { slug: 'guilford', verified: false },
  averett: { slug: 'averett', verified: false },

  // ---- ASC ----
  umhb: { slug: 'mary-hardin-baylor', verified: false },
  'hardin-simmons': { slug: 'hardin-simmons', verified: false },
  etbu: { slug: 'east-texas-baptist', verified: false },
  'howard-payne': { slug: 'howard-payne', verified: false },
  mcmurry: { slug: 'mcmurry', verified: false },
  'sul-ross': { slug: 'sul-ross-st', verified: false, alts: ['sul-ross-state'] },
  'texas-lutheran': { slug: 'texas-lutheran', verified: false },
  belhaven: { slug: 'belhaven', verified: false },

  // ---- MAC ----
  'delaware-valley': { slug: 'delaware-valley', verified: false },
  widener: { slug: 'widener', verified: false },
  lycoming: { slug: 'lycoming', verified: false },
  albright: { slug: 'albright', verified: false },
  stevenson: { slug: 'stevenson', verified: false },
  wilkes: { slug: 'wilkes', verified: false },
  'kings-pa': { slug: 'kings-pa', verified: false },
  misericordia: { slug: 'misericordia', verified: false },
  'fdu-florham': { slug: 'fdu-florham', verified: false },
  alvernia: { slug: 'alvernia', verified: false },

  // ---- Empire 8 ----
  cortland: { slug: 'cortland-st', verified: false, alts: ['suny-cortland'] },
  ithaca: { slug: 'ithaca', verified: false },
  brockport: { slug: 'brockport', verified: false, alts: ['suny-brockport'] },
  alfred: { slug: 'alfred', verified: false },
  fisher: { slug: 'st-john-fisher', verified: false, alts: ['saint-john-fisher'] },
  utica: { slug: 'utica', verified: false },
  hartwick: { slug: 'hartwick', verified: false },

  // ---- SCIAC ----
  redlands: { slug: 'redlands', verified: false },
  chapman: { slug: 'chapman', verified: false },
  'pomona-pitzer': { slug: 'pomona-pitzer', verified: false },
  occidental: { slug: 'occidental', verified: false },
  whittier: { slug: 'whittier', verified: false },
  cms: { slug: 'claremont-mudd-scripps', verified: false, alts: ['claremont-m-s'] },
  'la-verne': { slug: 'la-verne', verified: false },
  'cal-lutheran': { slug: 'cal-lutheran', verified: false },

  // ---- MWC ----
  'monmouth-il': { slug: 'monmouth-ill', verified: false, alts: ['monmouth-il'] },
  'lake-forest': { slug: 'lake-forest', verified: false },
  grinnell: { slug: 'grinnell', verified: false },
  knox: { slug: 'knox', verified: false },
  'illinois-college': { slug: 'illinois-college', verified: false, alts: ['ill-college'] },
  'cornell-ia': { slug: 'cornell-college', verified: false, alts: ['cornell-iowa'] },
  ripon: { slug: 'ripon', verified: false },
  beloit: { slug: 'beloit', verified: false },
};

/** Every candidate slug for a team, primary first — used by the resolver. */
export function logoCandidates(teamId) {
  const entry = TEAM_LOGOS[teamId];
  if (!entry) return [];
  return [entry.slug, ...(entry.alts ?? [])];
}

export function logoFor(teamId) {
  const entry = TEAM_LOGOS[teamId];
  if (!entry) return null;
  // A mirrored copy travels with the bundle and needs no network at all, so it
  // wins over the CDN when one has been generated.
  const local = LOGO_ASSETS[teamId];
  return { ...entry, url: local ?? ncaaLogoUrl(entry.slug), local: !!local };
}

/** True when the marks are bundled and the app needs no network for logos. */
export function hasBundledLogos() {
  return Object.keys(LOGO_ASSETS).length > 0;
}

export function verifiedCount() {
  const all = Object.values(TEAM_LOGOS);
  return { verified: all.filter((l) => l.verified).length, total: all.length };
}
