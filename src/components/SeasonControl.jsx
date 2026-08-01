import { Play, RotateCcw, Radio } from 'lucide-react';
import { useData } from '../data/DataContext.jsx';

/**
 * Season progress control.
 *
 * The season starts before Week 1 with nothing played, which is the honest
 * starting state for a site that launches ahead of a season. This is what moves
 * it forward: each advance plays a week's games, and every rating, chart and
 * table downstream recomputes from the resulting play-by-play.
 */
export default function SeasonControl({ compact = false }) {
  const { season, setSeason, advancing } = useData();
  const { completedWeeks, totalWeeks, liveEnabled, isPreseason, isComplete } = season;

  const label = isPreseason
    ? 'Preseason'
    : isComplete
      ? 'Season complete'
      : `Through Week ${completedWeeks}`;

  if (compact) {
    return (
      <div className="flex items-center gap-1.5">
        <span className="text-2xs text-ink-2 whitespace-nowrap">{label}</span>
        <button
          type="button"
          onClick={() => setSeason({ completedWeeks: completedWeeks + 1 })}
          disabled={advancing || isComplete}
          title="Play the next week of games"
          className="px-1.5 py-0.5 rounded border border-grid bg-raised text-2xs text-ink-2 hover:border-line disabled:opacity-40 whitespace-nowrap"
        >
          {advancing ? '…' : '+1 week'}
        </button>
      </div>
    );
  }

  return (
    <div className="border-t border-grid p-3 space-y-2">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-2xs uppercase tracking-wide text-ink-3">Season</span>
        <span className="text-2xs tnum text-ink-2">
          {completedWeeks}/{totalWeeks}
        </span>
      </div>

      <div className="text-[13px] font-medium text-ink leading-tight">{label}</div>

      <div className="h-1 rounded-full bg-grid overflow-hidden">
        <div
          className="h-full bg-s1 transition-all duration-300"
          style={{ width: `${(completedWeeks / totalWeeks) * 100}%` }}
        />
      </div>

      <div className="flex gap-1">
        <button
          type="button"
          onClick={() => setSeason({ completedWeeks: completedWeeks + 1 })}
          disabled={advancing || isComplete}
          className="flex-1 flex items-center justify-center gap-1 px-2 py-1.5 rounded bg-s1 text-white text-2xs font-medium hover:bg-s1/85 disabled:opacity-40 transition-colors"
        >
          <Play size={11} strokeWidth={2.5} />
          {advancing ? 'Playing…' : isComplete ? 'Complete' : `Play Week ${completedWeeks + 1}`}
        </button>
        <button
          type="button"
          onClick={() => setSeason({ completedWeeks: 0, liveEnabled: false })}
          disabled={advancing || (completedWeeks === 0 && !liveEnabled)}
          title="Back to preseason"
          className="px-2 py-1.5 rounded border border-grid bg-raised text-ink-3 hover:text-ink-2 hover:border-line disabled:opacity-30 transition-colors"
          aria-label="Reset to preseason"
        >
          <RotateCcw size={12} />
        </button>
      </div>

      <label
        className={`flex items-center gap-2 px-1 ${isComplete ? 'opacity-40' : 'cursor-pointer'}`}
        title="Stream the next week's games play by play, in real time"
      >
        <input
          type="checkbox"
          checked={liveEnabled}
          disabled={advancing || isComplete}
          onChange={(e) => setSeason({ liveEnabled: e.target.checked })}
          className="accent-s1"
        />
        <Radio size={11} className={liveEnabled ? 'text-critical' : 'text-ink-3'} />
        <span className="text-2xs text-ink-2">Play week live</span>
      </label>
    </div>
  );
}
