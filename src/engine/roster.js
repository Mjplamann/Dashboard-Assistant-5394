/**
 * Roster generation. Produces the player dimension table: enough depth per team
 * to run a realistic offense/defense, with per-player ability that drives the
 * simulator and hometown/class metadata for profile pages.
 */

import { makeRng, pick, clamp, normal } from './rng.js';

const FIRST = [
  'Jack', 'Tyler', 'Marcus', 'Cole', 'Owen', 'Ethan', 'Logan', 'Brady', 'Devin', 'Isaiah',
  'Caleb', 'Nolan', 'Trey', 'Gavin', 'Jalen', 'Mason', 'Connor', 'Hunter', 'Xavier', 'Elijah',
  'Dominic', 'Grant', 'Blake', 'Andre', 'Simon', 'Peyton', 'Reese', 'Malik', 'Drew', 'Kobe',
  'Anthony', 'Bryce', 'Carter', 'Dalton', 'Emmett', 'Finn', 'Garrett', 'Holden', 'Ivan', 'Jaxon',
  'Keegan', 'Landon', 'Miles', 'Nash', 'Oscar', 'Preston', 'Quinn', 'Rylan', 'Sawyer', 'Tobias',
  'DeShawn', 'Amari', 'Jamari', 'Trevon', 'Zion', 'Silas', 'Beau', 'Rocco', 'Vince', 'Wyatt',
];

const LAST = [
  'Anderson', 'Bauer', 'Carlson', 'Doyle', 'Ellis', 'Fischer', 'Gallagher', 'Hoffman', 'Ingram',
  'Jansen', 'Kowalski', 'Lindgren', 'Meyer', 'Novak', 'Olson', 'Petersen', 'Quinlan', 'Rivera',
  'Schmidt', 'Thompson', 'Ulrich', 'Vasquez', 'Whitaker', 'Yates', 'Zimmerman', 'Brennan',
  'Castillo', 'Delaney', 'Erickson', 'Foster', 'Grady', 'Hayes', 'Iverson', 'Jennings', 'Keller',
  'Lombardi', 'Mercer', 'Nguyen', 'O\'Brien', 'Prentice', 'Ramsey', 'Sandoval', 'Tanner',
  'Underwood', 'Vogel', 'Walsh', 'Xiong', 'Youngblood', 'Zeller', 'Adeyemi', 'Boateng', 'Cruz',
  'Dahlberg', 'Escobar', 'Fitzgerald', 'Garrity', 'Hargrove', 'Ivey', 'Johansson', 'Kirby',
];

const HOMETOWNS = [
  'Eden Prairie, MN', 'Waukesha, WI', 'Naperville, IL', 'Massillon, OH', 'Cherry Hill, NJ',
  'Cedar Rapids, IA', 'Round Rock, TX', 'Roanoke, VA', 'Bethlehem, PA', 'Rochester, NY',
  'Pasadena, CA', 'Ann Arbor, MI', 'Overland Park, KS', 'Lakeville, MN', 'Green Bay, WI',
  'Canton, OH', 'Toms River, NJ', 'Fort Worth, TX', 'Lynchburg, VA', 'Scranton, PA',
  'Bloomington, IN', 'Sioux Falls, SD', 'Peoria, IL', 'Dayton, OH', 'Syracuse, NY',
  'Fresno, CA', 'Duluth, MN', 'Appleton, WI', 'Springfield, MO', 'Charlotte, NC',
];

/** Depth requirements per team. Enough to be realistic, small enough to stay fast. */
const DEPTH = [
  ['QB', 2], ['RB', 4], ['WR', 7], ['TE', 3], ['OL', 8],
  ['DL', 7], ['LB', 6], ['DB', 8], ['K', 1], ['P', 1],
];

const CLASSES = ['Fr.', 'So.', 'Jr.', 'Sr.'];

const HEIGHT_BY_POS = {
  QB: [72, 76], RB: [68, 72], WR: [69, 76], TE: [73, 78], OL: [73, 79],
  DL: [72, 78], LB: [70, 75], DB: [68, 74], K: [69, 74], P: [70, 75],
};
const WEIGHT_BY_POS = {
  QB: [185, 225], RB: [175, 220], WR: [160, 205], TE: [215, 255], OL: [255, 315],
  DL: [235, 300], LB: [205, 245], DB: [165, 200], K: [165, 200], P: [175, 215],
};

function makeName(rng, used) {
  for (let i = 0; i < 40; i++) {
    const first = pick(rng, FIRST);
    const last = pick(rng, LAST);
    const key = `${last}, ${first}`;
    if (!used.has(key)) {
      used.add(key);
      return { first, last, display: `${first} ${last}`, sid: key };
    }
  }
  const first = pick(rng, FIRST);
  const last = `${pick(rng, LAST)}-${pick(rng, LAST)}`;
  const key = `${last}, ${first}`;
  used.add(key);
  return { first, last, display: `${first} ${last}`, sid: key };
}

/**
 * @param {object} team
 * @param {number} seasonYear
 * @returns {Array} player rows
 */
export function buildRoster(team, seasonYear) {
  const rng = makeRng(`roster:${team.id}:${seasonYear}`);
  const used = new Set();
  const players = [];
  const numbersUsed = new Set();

  const nextNumber = (lo, hi) => {
    for (let i = 0; i < 60; i++) {
      const n = lo + Math.floor(rng() * (hi - lo + 1));
      if (!numbersUsed.has(n)) {
        numbersUsed.add(n);
        return n;
      }
    }
    let n = 1;
    while (numbersUsed.has(n)) n++;
    numbersUsed.add(n);
    return n;
  };

  const numberRange = {
    QB: [1, 19], RB: [20, 39], WR: [1, 19], TE: [40, 49], OL: [50, 79],
    DL: [90, 99], LB: [40, 59], DB: [20, 39], K: [30, 49], P: [30, 49],
  };

  for (const [pos, count] of DEPTH) {
    for (let d = 0; d < count; d++) {
      const name = makeName(rng, used);
      // Starters are better; depth falls off. Team strength shifts the whole curve.
      const depthPenalty = d * (pos === 'OL' || pos === 'DL' || pos === 'DB' ? 3 : 7);
      const base = 45 + team.strength * 32 + normal(rng, 0, 7) - depthPenalty;
      const [hLo, hHi] = HEIGHT_BY_POS[pos];
      const [wLo, wHi] = WEIGHT_BY_POS[pos];
      const cls = CLASSES[Math.floor(rng() * 4)];
      players.push({
        id: `${team.id}-${pos}${d + 1}`,
        teamId: team.id,
        name: name.display,
        sidName: name.sid,
        first: name.first,
        last: name.last,
        pos,
        depth: d + 1,
        number: nextNumber(numberRange[pos][0], numberRange[pos][1]),
        class: cls,
        eligibilityYear: CLASSES.indexOf(cls) + 1,
        heightIn: Math.round(hLo + rng() * (hHi - hLo)),
        weight: Math.round(wLo + rng() * (wHi - wLo)),
        hometown: pick(rng, HOMETOWNS),
        rating: clamp(Math.round(base), 20, 99),
      });
    }
  }
  return players;
}

export function formatHeight(inches) {
  return `${Math.floor(inches / 12)}-${inches % 12}`;
}
