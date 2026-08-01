# Gridiron D3 — Division III Football Analytics Platform

An analytics platform for NCAA Division III football: interactive conference
dashboards, player profiles, a live game hub with win probability, an
NPI-driven playoff sandbox, and a transfer portal tracker.

```bash
npm install
npm run dev            # http://localhost:5173
npm run verify         # 18 engine checks over the full corpus
npm run build
npm run preview

npm run build:single   # -> dist-single/gridiron-d3.html, one self-contained file
```

`build:single` inlines the CSS and JS into a single HTML file with no external
references at all. Open it straight from the filesystem, email it, or drop it on
any static host — including ones that forbid third-party requests. Team logos are
the only thing that needs the network, and they fall back to monograms without
it. Add `-- --body-only` for hosts that supply their own document skeleton.

---

## The season starts empty

The app opens in the **2026 preseason**: no games played, no scores, no
statistics, and every team on an identical rating. That is the honest state of a
site standing up ahead of a season.

The sidebar control moves it forward. Each **Play Week** ingests that week's
play-by-play and everything downstream recomputes — EPA, success rate, win
probability, NPI, the playoff field. **Play week live** streams the next week
instead of completing it instantly. Reset returns to the preseason.

Play-by-play is ingested lazily, a week at a time, so the preseason builds in
~30 ms and advancing a week costs only that week's games.

**Early-season ratings are deliberately conservative.** An iterative résumé
rating is unstable when little has been played — the schedule graph is barely
connected and ratings amplify one another, which produced a spread of ~290 after
three weeks before this was fixed. Each team now carries two notional contests
against an average opponent, so spread grows with evidence (0 → 13 → 36 → 40
across weeks 0, 1, 3 and 11) instead of exploding.

---

## Read this first: what the data is

School names, conference affiliations and regional groupings are **real** NCAA
Division III football programs. **Everything else is generated** — every roster,
game, score, statistic and play comes from the simulator in
`src/engine/sim.js`. No result here describes a real game and no player named
here is a real person.

That is a deliberate, disclosed limitation, not an oversight. No commercial
provider carries D3 at the play level, so the ingestion layer has to be pointed
at NCAA and SID sources directly — a licensing and terms-of-service decision,
not an engineering one. The platform is built so that decision is the only thing
standing between it and live data.

The in-app **Methodology** page states all of this to the user, alongside the
assumptions behind every model.

---

## The architectural commitment

**Nothing in this codebase reads a box score.**

The simulator's only public output is play-by-play *text* in the format Sports
Information Directors publish. Every statistic, rating and chart is re-derived
by parsing that text.

```
sim.js        ──▶  raw PBP text lines      ← the scraper's seam
pbp.js        ──▶  structured play rows    (down, distance, spot, actors, outcome)
epa.js        ──▶  EPA on every play
stats.js      ──▶  team + player aggregates
npi.js        ──▶  iterative résumé ratings
bracket.js    ──▶  field selection + bracket
warehouse.js  ──▶  the query surface the UI consumes
```

Replacing `sim.js` with a scraper that yields the same line format leaves the
parser, the metrics, the ratings, the bracket and every page unchanged. That is
the whole point of the seam.

A sample of what flows through it:

```
UWW drive start at 11:26 (1st) at UWW28.
1-10 UWW28 Anderson, Xavier rush for 3 yards to the UWW31 (Ingram, Bryce).
2-7 UWW31 Ivey, Malik pass complete to Meyer, Oscar for 19 yards to the UWW50 (Xiong, Finn), 1ST DOWN UWW.
4-9 UWW40 Brennan, Garrett punt 46 yards to the UWEC14, Lindgren, Drew return 14 yards to the UWEC28.
UWW drive end: 8 plays, 15 yards, 03:22. PUNT.
```

Every game page has a **Raw feed** tab showing the exact text that page was
built from.

---

## Team logos

Logos are the **real school marks**, served from the NCAA's own image CDN — the
same source ncaa.com uses:

```
https://i.turner.ncaa.com/sites/default/files/images/logos/schools/bgl/{slug}.svg
```

They are the trademarks of the respective institutions, referenced to identify
the team whose statistics are shown. **Nothing is copied into this repo** — the
marks are hotlinked from the rights holder's CDN rather than redistributed. If
you would rather serve them yourself, `npm run logos:resolve -- --mirror`
downloads them into `public/logos/`, but that does mean redistributing
trademarked assets from your own origin.

### Slugs need resolving before they're all correct

NCAA slugs are irregular and **cannot be derived from a school name**:

| School | Slug |
|---|---|
| St. John's (Minn.) | `saint-johns-mn` |
| St. Olaf | `st-olaf` |
| UW-Whitewater | `wis-whitewater` |

So each one has to be confirmed against the CDN. The environment this was built
in blocks ncaa.com, so **8 of 110 slugs are confirmed** (verified via ncaa.com
search results); the rest are convention-based candidates marked
`verified: false` in `src/engine/logos.js`.

Run this on a machine with open network access to settle the remainder:

```bash
npm run logos:resolve     # check every candidate, report what resolves
npm run logos:write       # same, and record confirmed slugs in logos.js
```

The resolver tries each hand-written candidate plus derived variants
(`Saint`/`St.`, `UW-` → `Wis.-`, `State` → `St.`), verifies the response is
actually an SVG, and reports anything it can't resolve. It distinguishes a
genuine 404 from an unreachable host, and exits without changing files if the
CDN can't be reached at all.

**An unresolved slug is harmless.** The request 404s and the UI falls back to
the team's colored monogram — a broken-image icon is never shown. Candidates
deliberately keep every state disambiguator (`trinity-conn`, never bare
`trinity`), so a miss can never resolve to a *different* school's mark.

### Hosts that block third-party requests

Hotlinking needs the network. Where that is unavailable — an offline build, or a
host with a content-security policy that forbids third-party requests — the
marks have to travel inside the bundle:

```bash
npm run logos:resolve -- --mirror   # downloads marks AND writes src/engine/logoAssets.js
npm run build:single                # the marks are now inlined as data URIs
```

`logoAssets.js` ships empty, so nothing trademarked is committed by default and
the app hotlinks instead. When it is populated, bundled marks take precedence
over the CDN and no network request is made for logos at all.

## Models

| Model | File | Notes |
|---|---|---|
| Expected Points / EPA | `engine/epa.js` | **Fitted** on the corpus by the next-score method over ~58k plays |
| Success / explosive rate | `engine/epa.js` | Standard definitions (40/60/100% of distance; 12-yard runs, 16-yard completions) |
| Win probability | `engine/winprob.js` | Closed-form: margin vs. the standard deviation of remaining scoring |
| NPI | `engine/npi.js` | Iterative résumé rating, re-centred each pass; every constant tunable in the UI |
| Field & bracket | `engine/bracket.js` | Pool A auto-bids + Pool C at-large, reduced to a power of two |
| YPRR (est.) | `engine/stats.js` | Routes are **modelled, not counted** — labelled "est." everywhere |

Known limitations are documented at the point of use, in the module header, and
on the Methodology page. Three worth repeating:

- **EPA carries a small positive residual** (~+0.01 per scrimmage play) rather
  than centring exactly on zero, because punts and field goals hold the
  offsetting negative EPA but sit outside offensive per-play aggregates. It is a
  level shift shared by every team. `npm run verify` holds it inside ±0.15.
- **NPI reimplements the NCAA's published structure, not its exact constants.**
  Ratings are labelled "NPI (model)" and the parameters are exposed as sliders
  in the Playoff Sandbox because they are model choices.
- **YPRR is an estimate.** D3 feeds carry no participation data, so routes are
  inferred from team dropbacks and target share.

---

## What "live" means

Week 9 runs on a repeating 3-hour cycle so games are always in progress whenever
the app is opened, each taking 60 minutes of real time. The live path is not a
mock: the feed is **truncated to the current moment and re-parsed on every
tick**, so win probability, drive charts, box scores and NPI all recompute from
partial data exactly as they would against a real feed arriving play by play.
Completed games from the live week feed straight into the ratings.

---

## Layout

```
src/
  engine/        pure, framework-free analytics — no React, no DOM
    rng.js         seeded PRNG (determinism guarantee)
    conferences.js real conference + school reference data
    roster.js      player generation
    schedule.js    round-robin + non-conference scheduling
    sim.js         ← REPLACE THIS WITH A SCRAPER
    pbp.js         SID text → structured plays
    epa.js         expected points, EPA, success, explosive
    winprob.js     win probability
    stats.js       team + player aggregation
    npi.js         résumé ratings
    bracket.js     selection + bracket
  data/
    warehouse.js   ingest → parse → aggregate; the query surface
    views.js       joins the UI consumes
    DataContext.jsx  builds once, ticks one shared clock
  components/    ui.jsx, charts.jsx, Layout.jsx
  pages/         Overview, LiveHub, GameCenter, Conferences, TeamPage,
                 PlayerPage, Explorer, Playoffs, Portal, Teams, Methodology
```

The `engine/` directory has no React dependency and runs under plain Node, which
is how the models were calibrated and verified.

---

## Determinism

Everything derives from one seed through a mulberry32 PRNG. The same game id
always produces the same play-by-play on every machine and every reload, so a
link to a game or a player is stable. The warehouse — 110 teams, 5,170 players,
605 games, ~58,000 parsed plays — builds in well under a second in the browser.

---

## Design notes

- Charts follow one system: recessive grid and axes, thin marks, a hover layer
  on every plot, a legend whenever more than one series is present.
- The categorical palette was validated for colour-vision deficiency against the
  app's own dark surface; scatter plots stay within the three slots that clear
  the all-pairs gate.
- **Team colours are decorative identity chips only** — never a data encoding.
  Charts use the validated series slots so hue always means the same thing.
- Numerals are tabular throughout so columns align.

---

## Verification

```bash
npm run verify
```

Runs the analytics engine against the full corpus (605 games, ~70,000 plays) and
asserts the properties that actually matter. Exits non-zero on failure, so it
drops straight into CI.

| Group | What it asserts |
|---|---|
| Parser integrity | every play classifies; every actor name joins to a real roster player; scores are monotonic and reconcile against the feed's own FINAL line |
| Clock sanity | the game clock never runs backwards within a half |
| Live truncation | a partially-ingested feed stays self-consistent as more of it arrives |
| Calibration | league rates sit inside real Division III ranges |
| Ratings | NPI converges, its spread is plausible, the top team has a winning record |

When you swap the simulator for a real scraper, the first three groups are
properties of the **parser** and must stay green on any feed. The calibration
group describes the data *source* and would be re-baselined against real
results.

This harness earns its keep. On its first run it caught two bugs that reading the
code had not:

- **Failed fourth-down attempts never turned the ball over.** The offense kept
  snapping on a fifth, sixth and seventh down. The parser's single-digit down
  pattern then silently dropped those lines, losing their points — five games
  finished with a score that disagreed with their own play log.
- **Drives spanning a quarter boundary mis-assigned the clock**, because the
  drive's end time was clamped to 0:00 rather than wrapping into the next
  quarter.

Fixing the first also tightened league EPA per play from +0.060 to **+0.012**,
since a turnover on downs now correctly charges its negative EPA.
