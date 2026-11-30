import { useState } from 'react';
import { sequentialMs, slowCalls } from '../../lib/estimates.ts';
import { Slider } from './Calculator';
import { CheckIcon, WarnIcon } from './icons';
import './kit.css';

/**
 * Version 1's weakness, counted: one call to the Post Service for each followed account,
 * on every feed load. The write-up's case is 2,000 accounts, at 10 ms a call, with 1 call
 * in 1,000 slower than 500 ms. Other slider positions apply the same arithmetic.
 */
const MAX = 2000;
const COLS = 80;
const ROWS = MAX / COLS;
const PITCH = 8;
const SIZE = 6;
/** "Say each call takes 10 ms: one trip across the network and one database read." */
const MS_PER_CALL = 10;
const TARGET_MS = 500;
/** "Suppose 1 call in 1,000 takes longer than 500 ms." */
const SLOW_ONE_IN = 1000;

const fmt = (v: number) => v.toLocaleString('en-US');
const duration = (ms: number) =>
  ms >= 1000 ? `${(ms / 1000).toLocaleString('en-US', { maximumFractionDigits: 1 })} s` : `${fmt(ms)} ms`;
const about = (x: number) =>
  x >= 1 ? x.toLocaleString('en-US', { maximumFractionDigits: 1 }) : x.toLocaleString('en-US', { maximumSignificantDigits: 1 });

export default function LookupFanout() {
  const [follows, setFollows] = useState(MAX);
  const ms = sequentialMs(follows, MS_PER_CALL);
  const times = ms / TARGET_MS;
  const over = ms > TARGET_MS;

  return (
    <section className="kit-fanout card" aria-label="Calls for one feed load in version 1">
      <span className="eyebrow">Version 1 · one feed load</span>
      <div className="kit-fanout-top">
        <Slider label="Accounts the user follows" value={follows} min={10} max={MAX} scale="log" format={fmt} onChange={setFollows} />
        <div className="kit-fanout-stats">
          <div className="kit-hero">
            <span className="kit-tile-label">Calls to the Post Service</span>
            <span className="kit-hero-value">{fmt(follows)}</span>
          </div>
          <div className="kit-hero">
            <span className="kit-tile-label">One after another, at 10 ms a call</span>
            <span className="kit-hero-value">{duration(ms)}</span>
          </div>
          <div className="kit-hero">
            <span className="kit-tile-label">In parallel: calls slower than 500 ms, at 1 in 1,000</span>
            <span className="kit-hero-value">about {about(slowCalls(follows, SLOW_ONE_IN))}</span>
          </div>
        </div>
      </div>
      <p className={`kit-page-result ${over ? 'is-bad' : 'is-good'}`} aria-live="polite">
        {over ? <WarnIcon /> : <CheckIcon />}
        {over
          ? `One after another, that is ${about(times)} times the 500 ms target.`
          : 'One after another, that is within the 500 ms target.'}
      </p>
      <svg
        className="kit-fanout-grid"
        viewBox={`0 0 ${COLS * PITCH - (PITCH - SIZE)} ${ROWS * PITCH - (PITCH - SIZE)}`}
        role="img"
        aria-label={`${fmt(follows)} calls, one square for each followed account, out of the write-up's case of ${fmt(MAX)}.`}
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
        One filled square is one call to the Post Service. The times use the page’s own figures: 10 ms a call, and 1 call in 1,000
        slower than 500 ms.
      </p>
    </section>
  );
}
