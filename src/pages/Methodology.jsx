import { Link } from 'react-router-dom';
import { AlertTriangle } from 'lucide-react';
import { useData } from '../data/DataContext.jsx';
import { Card } from '../components/ui.jsx';
import { verifiedCount } from '../engine/logos.js';

export default function Methodology() {
  const { W } = useData();
  const db = W.getDb();
  // The feed is ingested lazily, so in the preseason there is nothing to show.
  const sampleGame = db.games.find((g) => db.feed.has(g.id));
  const sampleLines = (db.feed.get(sampleGame?.id) ?? []).slice(2, 10);
  const logoStats = verifiedCount();

  return (
    <div className="p-4 md:p-5 space-y-4 max-w-[1000px]">
      <div>
        <h1 className="text-lg font-semibold tracking-tight">Methodology &amp; data provenance</h1>
        <p className="text-xs text-ink-3 mt-0.5">
          What every number on this site is, where it comes from, and what it is not.
        </p>
      </div>

      <div className="bg-warn/10 border border-warn/35 rounded-card p-4 flex gap-3">
        <AlertTriangle size={18} className="text-warn shrink-0 mt-0.5" />
        <div className="text-xs text-ink-2 leading-relaxed space-y-2">
          <p className="text-ink font-medium text-[13px]">This build runs on generated data, not live NCAA results.</p>
          <p>
            School names, conference affiliations and regional groupings are real Division III
            football programs. <strong className="text-ink">Everything else — every roster, game,
            score, statistic and play — is generated</strong> by the simulator in{' '}
            <code className="text-2xs bg-overlay px-1 py-0.5 rounded">src/engine/sim.js</code>. No
            result on this site describes a real game, and no player named here is a real person.
          </p>
          <p>
            The reason is the one the blueprint identifies: no commercial provider carries D3 at the
            play level, so the ingestion layer has to be built and pointed at NCAA/SID sources
            directly — which is a licensing and terms-of-service decision, not an engineering one.
            The platform is built so that decision is the only thing standing between this and live
            data.
          </p>
        </div>
      </div>

      <Card title="The pipeline" subtitle="Ingest → parse → aggregate → serve">
        <div className="space-y-4 text-xs text-ink-2 leading-relaxed">
          <p>
            The architectural commitment of this codebase is that{' '}
            <strong className="text-ink">nothing reads a box score</strong>. The simulator&apos;s only
            output is play-by-play text in the format Sports Information Directors publish. Every
            statistic, rating and chart is re-derived by parsing that text.
          </p>
          <pre className="bg-plane border border-grid rounded p-3 text-[11px] font-mono text-ink-3 overflow-x-auto">
{`sim.js  ──▶ raw PBP text lines        (replaceable: this is the scraper's seam)
pbp.js  ──▶ structured play rows      (down, distance, spot, actors, outcome)
epa.js  ──▶ EPA on every play
stats.js──▶ team + player aggregates
npi.js  ──▶ iterative résumé ratings
warehouse.js ──▶ query surface the UI consumes`}
          </pre>
          <p>
            Swapping in real data means replacing one module. If a scraper produces the same line
            format, the parser, the metrics, the ratings, the bracket and every page in this app work
            unchanged.
          </p>
          <div>
            <div className="text-2xs uppercase tracking-wide text-ink-3 mb-1.5">
              Sample of the ingested feed
            </div>
            {sampleLines.length ? (
              <>
                <pre className="bg-plane border border-grid rounded p-3 text-[11px] font-mono text-ink-2 overflow-x-auto whitespace-pre-wrap">
                  {sampleLines.join('\n')}
                </pre>
                <p className="mt-1.5 text-2xs text-ink-3">
                  Open any game and choose <em>Raw feed</em> to see the full text a page was built from.
                </p>
              </>
            ) : (
              <p className="bg-plane border border-grid rounded p-3 text-2xs text-ink-3">
                Nothing has been ingested yet — the season is still in the preseason. Play a week from
                the sidebar and the feed appears here and under every game&apos;s <em>Raw feed</em> tab.
              </p>
            )}
          </div>
        </div>
      </Card>

      <Card title="Team logos">
        <div className="space-y-2.5 text-xs text-ink-2 leading-relaxed">
          <p>
            Logos are the real school marks, served from the NCAA&apos;s own image CDN — the same
            source ncaa.com uses. They are the trademarks of the respective institutions, shown to
            identify the team whose statistics are being displayed. Nothing is copied into this
            project; the marks are referenced from the rights holder&apos;s CDN rather than
            redistributed.
          </p>
          <p>
            NCAA slugs are irregular and cannot be derived from a school name — St. John&apos;s
            (Minn.) is <code className="text-2xs bg-overlay px-1 py-0.5 rounded">saint-johns-mn</code>
            {' '}while St. Olaf is <code className="text-2xs bg-overlay px-1 py-0.5 rounded">st-olaf</code>
            {' '}— so each has to be confirmed individually. {logoStats.verified} of {logoStats.total}
            {' '}are confirmed; the rest are convention-based candidates. Running{' '}
            <code className="text-2xs bg-overlay px-1 py-0.5 rounded">npm run logos:resolve</code>{' '}
            checks every candidate against the CDN and settles the remainder.
          </p>
          <p>
            Where a mark is unavailable — an unresolved slug, an offline viewer, a CDN outage — the
            team&apos;s colored monogram is shown instead. A broken image is never displayed, and
            candidate slugs always keep their state disambiguator so a miss can never render a
            different school&apos;s logo.
          </p>
        </div>
      </Card>

      <Card title="Expected Points Added (EPA)">
        <div className="space-y-2.5 text-xs text-ink-2 leading-relaxed">
          <p>
            Every game state carries an expected next-scoring value based on down, distance and field
            position. A play&apos;s EPA is the change in that value; when possession flips, the new
            state&apos;s value is negated because it now belongs to the opponent.
          </p>
          <p>
            The surface is <strong className="text-ink">fitted on the ingested corpus</strong>, not
            borrowed from FBS: every one of roughly 58,000 plays is labelled with the value of the
            next scoring event in the same half, signed from the offense&apos;s perspective, then
            averaged within down/distance/field-position buckets. Two corrections are applied to the
            raw bucket means — adjacent buckets that invert on sampling noise are smoothed, and the
            red-zone tail is extrapolated toward the touchdown value because first-and-ten does not
            exist inside the ten.
          </p>
          <p>
            <strong className="text-ink">Residual worth stating plainly:</strong> league-wide EPA per
            scrimmage play settles slightly above zero rather than exactly on it. Punts and field
            goals carry the offsetting negative EPA but are excluded from offensive per-play
            aggregates, so a small positive residual on run and pass plays is expected — production
            EPA models show the same thing. It is a level shift shared by every team and does not
            affect the comparisons this app is built on. Refitting against a new corpus means
            re-running the fit and replacing one table in{' '}
            <code className="text-2xs bg-overlay px-1 py-0.5 rounded">src/engine/epa.js</code>.
          </p>
        </div>
      </Card>

      <Card title="Success rate, explosive rate, third down">
        <ul className="space-y-1.5 text-xs text-ink-2 leading-relaxed list-disc pl-4">
          <li>
            <strong className="text-ink">Success rate</strong> uses the standard definition: 40% of the
            distance to go on first down, 60% on second, 100% on third and fourth.
          </li>
          <li>
            <strong className="text-ink">Explosive plays</strong> are runs of 12+ yards and completions
            of 16+ yards.
          </li>
          <li>
            <strong className="text-ink">Third-down conversion</strong> counts a third-down snap as
            converted when it produced a first down or a touchdown. Penalties are excluded from the
            denominator.
          </li>
          <li>
            <strong className="text-ink">Red-zone trips</strong> are charged once per drive, the first
            time the drive reaches the opponent 20.
          </li>
        </ul>
      </Card>

      <Card title="Yards Per Route Run — an estimate, and labelled as one">
        <div className="space-y-2.5 text-xs text-ink-2 leading-relaxed">
          <p>
            D3 feeds carry no participation or snap data, so routes cannot be counted. Rather than
            print a number that looks measured, this app estimates routes and labels the metric
            <strong className="text-ink"> YPRR (est.)</strong> everywhere it appears.
          </p>
          <pre className="bg-plane border border-grid rounded p-3 text-[11px] font-mono text-ink-3 overflow-x-auto">
{`participation = clamp(0.34 + 1.7 × targetShare, 0.28, 0.95)
routesEst     = teamDropbacks(games played) × participation
YPRR (est.)   = receivingYards / routesEst`}
          </pre>
          <p>
            The premise is that heavily targeted receivers are on the field for more dropbacks. It is
            a reasonable ordering signal and a poor absolute measure. Treat it as a ranking, not a
            measurement.
          </p>
        </div>
      </Card>

      <Card title="Win probability">
        <p className="text-xs text-ink-2 leading-relaxed">
          A closed-form model rather than a fitted one. The margin a team must overcome — score
          difference plus the expected points of the current drive state — is compared against the
          standard deviation of remaining scoring, which shrinks as the clock runs down. A pregame
          team-quality prior derived from NPI is blended in and decays as the game supplies real
          evidence. Ties inside the final minute converge toward 50% rather than being decided by
          field position, because the game is heading to overtime.
        </p>
      </Card>

      <Card title="NPI and playoff selection">
        <div className="space-y-2.5 text-xs text-ink-2 leading-relaxed">
          <p>
            The NCAA Power Index is an iterative résumé rating: each contest is worth the
            opponent&apos;s rating adjusted for the result, a team&apos;s rating is the average of its
            contests, and the system is solved by repeated passes until it converges. Beating good
            teams earns a quality-win bonus; margin of victory is ignored entirely.
          </p>
          <p>
            <strong className="text-ink">This is a reimplementation of that structure, not of the
            committee&apos;s exact published constants.</strong> Win value, road adjustment,
            quality-win threshold and the drop-bad-results rule are all exposed as sliders in the{' '}
            <Link to="/playoffs" className="text-s1 hover:underline">Playoff Sandbox</Link> precisely
            because they are model choices. Ratings are labelled &quot;NPI (model)&quot; throughout for
            that reason. Ratings are re-centred each pass to hold the league mean at 50, which is what
            keeps them on a readable scale and makes them converge.
          </p>
          <p>
            Selection follows the real structure: one automatic bid per conference to its champion
            (Pool A), remaining slots to the highest-rated teams left (Pool C), sub-.500 teams
            excluded from at-large consideration. The bracket reduces the field to a power of two with
            a first round among the lowest seeds.
          </p>
        </div>
      </Card>

      <Card title="How the season advances, and what &quot;live&quot; means">
        <div className="space-y-2.5 text-xs text-ink-2 leading-relaxed">
          <p>
            The {W.SEASON_YEAR} season starts at zero — no games played, no scores, no ratings. That
            is the honest state of a site standing up before a season, and it is what a first visit
            shows. Advancing a week from the sidebar plays that week&apos;s games: play-by-play is
            generated, ingested, parsed, and everything downstream recomputes from it.
          </p>
          <p>
            With &quot;play week live&quot; enabled the next week streams rather than completing
            instantly, on a repeating {W.LIVE_CYCLE_MIN}-minute cycle with each game taking{' '}
            {W.LIVE_GAME_MIN} minutes. That path is not a mock: the feed is truncated to the current
            moment and re-parsed on every tick, so win probability, drive charts and box scores are
            computed from partial data exactly as they would be against a real feed arriving play by
            play.
          </p>
          <p>
            <strong className="text-ink">Early-season ratings are deliberately conservative.</strong>{' '}
            An iterative résumé rating is unstable when little has been played — the schedule graph is
            barely connected and ratings amplify one another. Each team is credited with two notional
            contests against an average opponent, which pulls a three-game team hard toward the middle
            and barely moves an eleven-game team. Spread grows with evidence instead of arriving fully
            formed in September.
          </p>
        </div>
      </Card>
      <Card title="Reproducibility">
        <p className="text-xs text-ink-2 leading-relaxed">
          Everything derives from one seed through a deterministic PRNG. The same game id always
          produces the same play-by-play on every machine and every reload, so a link to a game or a
          player is stable. The warehouse for {db.teams.length} teams,{' '}
          {db.players.length.toLocaleString()} players and {db.games.length} games builds in well
          under a second in the browser.
        </p>
      </Card>
    </div>
  );
}
