import type { ReactNode } from 'react';
import { RATING_TIERS, tierLabel } from '../lib/rating-tiers';
import { ratingColor } from '../lib/rating-colors';

/**
 * Under the rating badge on a profile: a thin bar as wide as the badge, for the progress
 * through the current rating bracket, and the grey line under it with how far is left
 * ("+12 today · 212 to 3★"). children is the start of that line (the day's change), so the
 * two read as one line. The bar is in the player's rating colors, like their line in the graph.
 * Brackets come from lib/rating-tiers.ts, so every star medal counts as its own step. In the
 * top bracket there's no bar, just children.
 */

const css = `
  .ntb-track { width: 128px; height: 4px; margin-top: 2px; border-radius: 2px; background: var(--border-light); overflow: hidden; }
  .ntb-fill { height: 100%; border-radius: 2px; }
  .ntb-goal { white-space: nowrap; }
  @media (max-width: 600px) {
    .ntb-track { width: 104px; }
  }
`;

export default function NextTierBar({ rating, children }: { rating: number; children: ReactNode }) {
  // RATING_TIERS is highest first
  const next = [...RATING_TIERS].reverse().find((t) => t.min > rating);
  if (!next) return <span className="ov-sub">{children}</span>; // top bracket

  const current = RATING_TIERS.find((t) => t.min <= rating);
  const from = current?.min ?? 0;
  const pct = Math.max(0, Math.min(100, ((rating - from) / (next.min - from)) * 100));
  const need = next.min - rating;
  const { colors } = ratingColor(rating);
  // the gradient spans the whole track, so the fill shows how far along the colors they are
  const fill = colors.length > 1 ? `linear-gradient(90deg, ${colors.join(', ')})` : colors[0];
  // within the same badge just the stars ("3★"), into a new one its name ("Rainbow 1★")
  const goal = current && next.stars && current.name === next.name ? `${next.stars}★` : tierLabel(next);
  const detail = `${need.toLocaleString('en-US')} to go to ${tierLabel(next)} (${next.min.toLocaleString('en-US')})`;

  return (
    <>
      <style>{css}</style>
      <div className="ntb-track" role="progressbar" aria-label={`progress to ${tierLabel(next)}`}
        aria-valuemin={from} aria-valuemax={next.min} aria-valuenow={rating} title={detail}>
        <div className="ntb-fill" style={{ width: `${pct}%`, background: fill, backgroundSize: `${(100 / Math.max(pct, 1)) * 100}% 100%` }} />
      </div>
      <span className="ov-sub">
        {children} · <span className="ntb-goal" title={detail}>{need.toLocaleString('en-US')} to {goal}</span>
      </span>
    </>
  );
}
