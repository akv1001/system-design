import { useState } from 'react';
import { Slider } from './Calculator';
import './kit.css';

/**
 * Version 1's weakness, counted: one lookup of recent posts for each followed account,
 * on every feed load, to return 20 posts. The write-up's case is 2,000 accounts.
 */
const MAX = 2000;
const COLS = 80;
const ROWS = MAX / COLS;
const PITCH = 8;
const SIZE = 6;

const fmt = (v: number) => v.toLocaleString('en-US');

export default function LookupFanout() {
  const [follows, setFollows] = useState(MAX);

  return (
    <section className="kit-fanout card" aria-label="Lookups for one feed load in version 1">
      <span className="eyebrow">Version 1 · one feed load</span>
      <div className="kit-fanout-top">
        <Slider label="Accounts the user follows" value={follows} min={10} max={MAX} scale="log" format={fmt} onChange={setFollows} />
        <div className="kit-fanout-stats">
          <div className="kit-hero">
            <span className="kit-tile-label">Lookups for this feed load</span>
            <span className="kit-hero-value">{fmt(follows)}</span>
          </div>
          <div className="kit-hero">
            <span className="kit-tile-label">Posts it returns</span>
            <span className="kit-hero-value">20</span>
          </div>
        </div>
      </div>
      <svg
        className="kit-fanout-grid"
        viewBox={`0 0 ${COLS * PITCH - (PITCH - SIZE)} ${ROWS * PITCH - (PITCH - SIZE)}`}
        role="img"
        aria-label={`${fmt(follows)} lookups, one square for each followed account, out of the write-up's case of ${fmt(MAX)}.`}
      >
        {Array.from({ length: MAX }, (_, i) => (
          <rect
            key={i}
            x={(i % COLS) * PITCH}
            y={Math.floor(i / COLS) * PITCH}
            width={SIZE}
            height={SIZE}
            rx={1.5}
            className={i < follows ? 'is-on' : undefined}
          />
        ))}
      </svg>
      <p className="kit-calc-note">
        One filled square is one lookup of an account’s recent posts. The Feed Service then merges them by time and returns the newest 20.
      </p>
    </section>
  );
}
