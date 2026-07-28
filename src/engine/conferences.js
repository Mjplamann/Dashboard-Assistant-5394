/**
 * Conference and member-school reference data.
 *
 * School names and conference affiliations are real NCAA Division III football
 * programs. Everything downstream of this file (ratings, rosters, schedules,
 * play-by-play) is generated — see README_PLATFORM.md.
 *
 * `strength` is a 0-1 prior used only to seed the simulator. It is not a
 * rating shown anywhere in the UI; every displayed number is computed from
 * simulated game results.
 */

export const CONFERENCES = [
  {
    id: 'miac',
    name: 'Minnesota Intercollegiate Athletic Conference',
    short: 'MIAC',
    region: 'West',
    teams: [
      ['sju', 'Saint John\'s (MN)', 'SJU', 0.95],
      ['bethel', 'Bethel (MN)', 'BET', 0.82],
      ['concordia-mn', 'Concordia-Moorhead', 'CCM', 0.7],
      ['gustavus', 'Gustavus Adolphus', 'GAC', 0.62],
      ['hamline', 'Hamline', 'HAM', 0.45],
      ['augsburg', 'Augsburg', 'AUG', 0.42],
      ['carleton', 'Carleton', 'CAR', 0.36],
      ['stolaf', 'St. Olaf', 'STO', 0.4],
      ['macalester', 'Macalester', 'MAC', 0.24],
      ['stmarys-mn', 'Saint Mary\'s (MN)', 'SMU', 0.2],
    ],
  },
  {
    id: 'wiac',
    name: 'Wisconsin Intercollegiate Athletic Conference',
    short: 'WIAC',
    region: 'West',
    teams: [
      ['uww', 'UW-Whitewater', 'UWW', 0.97],
      ['uwl', 'UW-La Crosse', 'UWL', 0.8],
      ['uwp', 'UW-Platteville', 'UWP', 0.6],
      ['uwo', 'UW-Oshkosh', 'UWO', 0.68],
      ['uws', 'UW-Stout', 'UWS', 0.44],
      ['uwrf', 'UW-River Falls', 'UWRF', 0.38],
      ['uwec', 'UW-Eau Claire', 'UWEC', 0.34],
    ],
  },
  {
    id: 'oac',
    name: 'Ohio Athletic Conference',
    short: 'OAC',
    region: 'East',
    teams: [
      ['mount-union', 'Mount Union', 'UMU', 0.99],
      ['john-carroll', 'John Carroll', 'JCU', 0.86],
      ['baldwin-wallace', 'Baldwin Wallace', 'BW', 0.66],
      ['ohio-northern', 'Ohio Northern', 'ONU', 0.6],
      ['heidelberg', 'Heidelberg', 'HDB', 0.52],
      ['marietta', 'Marietta', 'MAR', 0.4],
      ['muskingum', 'Muskingum', 'MUS', 0.36],
      ['otterbein', 'Otterbein', 'OTT', 0.42],
      ['wilmington-oh', 'Wilmington (OH)', 'WIL', 0.3],
      ['capital', 'Capital', 'CAP', 0.33],
    ],
  },
  {
    id: 'njac',
    name: 'New Jersey Athletic Conference',
    short: 'NJAC',
    region: 'East',
    teams: [
      ['rowan', 'Rowan', 'ROW', 0.92],
      ['cnu', 'Christopher Newport', 'CNU', 0.85],
      ['salisbury', 'Salisbury', 'SAL', 0.88],
      ['montclair', 'Montclair State', 'MSU', 0.72],
      ['tcnj', 'TCNJ', 'TCNJ', 0.5],
      ['kean', 'Kean', 'KEAN', 0.4],
      ['wpu', 'William Paterson', 'WPU', 0.3],
    ],
  },
  {
    id: 'cciw',
    name: 'College Conference of Illinois and Wisconsin',
    short: 'CCIW',
    region: 'West',
    teams: [
      ['north-central', 'North Central (IL)', 'NCC', 0.98],
      ['wheaton', 'Wheaton (IL)', 'WHE', 0.83],
      ['illinois-wesleyan', 'Illinois Wesleyan', 'IWU', 0.71],
      ['millikin', 'Millikin', 'MIL', 0.48],
      ['augustana-il', 'Augustana (IL)', 'AUGIE', 0.64],
      ['carthage', 'Carthage', 'CTH', 0.55],
      ['north-park', 'North Park', 'NP', 0.28],
      ['elmhurst', 'Elmhurst', 'ELM', 0.35],
    ],
  },
  {
    id: 'nescac',
    name: 'New England Small College Athletic Conference',
    short: 'NESCAC',
    region: 'East',
    teams: [
      ['amherst', 'Amherst', 'AMH', 0.66],
      ['williams', 'Williams', 'WMS', 0.63],
      ['middlebury', 'Middlebury', 'MID', 0.68],
      ['trinity-ct', 'Trinity (CT)', 'TRIN', 0.72],
      ['wesleyan', 'Wesleyan', 'WES', 0.6],
      ['tufts', 'Tufts', 'TUF', 0.55],
      ['bates', 'Bates', 'BAT', 0.3],
      ['bowdoin', 'Bowdoin', 'BOW', 0.33],
      ['colby', 'Colby', 'COL', 0.36],
      ['hamilton', 'Hamilton', 'HAMI', 0.4],
    ],
  },
  {
    id: 'ncac',
    name: 'North Coast Athletic Conference',
    short: 'NCAC',
    region: 'East',
    teams: [
      ['wabash', 'Wabash', 'WAB', 0.87],
      ['denison', 'Denison', 'DEN', 0.63],
      ['depauw', 'DePauw', 'DPU', 0.58],
      ['wittenberg', 'Wittenberg', 'WIT', 0.74],
      ['ohio-wesleyan', 'Ohio Wesleyan', 'OWU', 0.46],
      ['kenyon', 'Kenyon', 'KEN', 0.26],
      ['hiram', 'Hiram', 'HIR', 0.22],
      ['allegheny', 'Allegheny', 'ALL', 0.42],
      ['oberlin', 'Oberlin', 'OBE', 0.2],
    ],
  },
  {
    id: 'odac',
    name: 'Old Dominion Athletic Conference',
    short: 'ODAC',
    region: 'South',
    teams: [
      ['randolph-macon', 'Randolph-Macon', 'RMC', 0.84],
      ['hampden-sydney', 'Hampden-Sydney', 'HSC', 0.7],
      ['washington-lee', 'Washington and Lee', 'W&L', 0.56],
      ['bridgewater-va', 'Bridgewater (VA)', 'BC', 0.5],
      ['shenandoah', 'Shenandoah', 'SU', 0.54],
      ['ferrum', 'Ferrum', 'FER', 0.34],
      ['guilford', 'Guilford', 'GUI', 0.3],
      ['averett', 'Averett', 'AVE', 0.26],
    ],
  },
  {
    id: 'asc',
    name: 'American Southwest Conference',
    short: 'ASC',
    region: 'South',
    teams: [
      ['umhb', 'Mary Hardin-Baylor', 'UMHB', 0.96],
      ['hardin-simmons', 'Hardin-Simmons', 'HSU', 0.82],
      ['etbu', 'East Texas Baptist', 'ETBU', 0.6],
      ['howard-payne', 'Howard Payne', 'HPU', 0.4],
      ['mcmurry', 'McMurry', 'MCM', 0.44],
      ['sul-ross', 'Sul Ross State', 'SRSU', 0.32],
      ['texas-lutheran', 'Texas Lutheran', 'TLU', 0.5],
      ['belhaven', 'Belhaven', 'BEL', 0.36],
    ],
  },
  {
    id: 'mac',
    name: 'Middle Atlantic Conference',
    short: 'MAC',
    region: 'East',
    teams: [
      ['delaware-valley', 'Delaware Valley', 'DELVAL', 0.8],
      ['widener', 'Widener', 'WID', 0.7],
      ['lycoming', 'Lycoming', 'LYC', 0.66],
      ['albright', 'Albright', 'ALB', 0.58],
      ['stevenson', 'Stevenson', 'STV', 0.52],
      ['wilkes', 'Wilkes', 'WLK', 0.4],
      ['kings-pa', 'King\'s (PA)', 'KPA', 0.36],
      ['misericordia', 'Misericordia', 'MIS', 0.3],
      ['fdu-florham', 'FDU-Florham', 'FDU', 0.24],
      ['alvernia', 'Alvernia', 'ALV', 0.28],
    ],
  },
  {
    id: 'empire8',
    name: 'Empire 8',
    short: 'E8',
    region: 'East',
    teams: [
      ['cortland', 'SUNY Cortland', 'CORT', 0.9],
      ['ithaca', 'Ithaca', 'ITH', 0.78],
      ['brockport', 'SUNY Brockport', 'BROCK', 0.68],
      ['alfred', 'Alfred', 'ALF', 0.5],
      ['fisher', 'St. John Fisher', 'SJF', 0.62],
      ['utica', 'Utica', 'UTI', 0.42],
      ['hartwick', 'Hartwick', 'HAR', 0.22],
    ],
  },
  {
    id: 'sciac',
    name: 'Southern California Intercollegiate Athletic Conference',
    short: 'SCIAC',
    region: 'West',
    teams: [
      ['redlands', 'Redlands', 'RED', 0.6],
      ['chapman', 'Chapman', 'CHA', 0.66],
      ['pomona-pitzer', 'Pomona-Pitzer', 'PP', 0.44],
      ['occidental', 'Occidental', 'OXY', 0.34],
      ['whittier', 'Whittier', 'WHIT', 0.24],
      ['cms', 'Claremont-Mudd-Scripps', 'CMS', 0.56],
      ['la-verne', 'La Verne', 'LV', 0.38],
      ['cal-lutheran', 'Cal Lutheran', 'CLU', 0.5],
    ],
  },
  {
    id: 'mwc',
    name: 'Midwest Conference',
    short: 'MWC',
    region: 'West',
    teams: [
      ['monmouth-il', 'Monmouth (IL)', 'MON', 0.6],
      ['lake-forest', 'Lake Forest', 'LF', 0.5],
      ['grinnell', 'Grinnell', 'GRIN', 0.24],
      ['knox', 'Knox', 'KNOX', 0.3],
      ['illinois-college', 'Illinois College', 'IC', 0.46],
      ['cornell-ia', 'Cornell (IA)', 'CIA', 0.36],
      ['ripon', 'Ripon', 'RIP', 0.42],
      ['beloit', 'Beloit', 'BLT', 0.2],
    ],
  },
];

/**
 * Display palette. These are presentation-layer colors assigned deterministically,
 * not official school colors.
 */
const PALETTE = [
  '#e0533d', '#3d8ee0', '#4fb477', '#d4a13a', '#8b5cf6',
  '#ec4899', '#14b8a6', '#f97316', '#6366f1', '#84cc16',
];

export function buildTeams() {
  const teams = [];
  let idx = 0;
  for (const conf of CONFERENCES) {
    for (const [id, name, abbr, strength] of conf.teams) {
      teams.push({
        id,
        name,
        abbr,
        conferenceId: conf.id,
        conference: conf.short,
        conferenceName: conf.name,
        region: conf.region,
        strength,
        color: PALETTE[idx % PALETTE.length],
      });
      idx++;
    }
  }
  return teams;
}

export const CONFERENCE_BY_ID = Object.fromEntries(CONFERENCES.map((c) => [c.id, c]));
