import { useEffect, useRef, useState } from 'react';
import { DOC_DEFAULTS, copySeconds, estimateFeed, ordinaryPostsEquivalent, roundSig } from '../../lib/estimates.ts';
import { StatTile, formatCount } from './Calculator';
import { useInView, usePrefersReducedMotion } from './hooks';
import { PauseIcon, PlayIcon, ResetIcon, WarnIcon } from './icons';
import './kit.css';

/**
 * Version 2's weakness, played out: one post from an account with 100 million followers
 * uses the whole system's copy capacity for about 83 seconds, past the one-minute target.
 * All numbers are the write-up's; the queued posts are drawn only to show that they wait.
 */
const FOLLOWERS = 100e6;
const AVG_FOLLOWERS = DOC_DEFAULTS.avgFollowers;
/** 1.2 million copies a second: the write-up rounds the rate before dividing by it. */
const RATE = roundSig(estimateFeed(DOC_DEFAULTS).copiesPerSecond, 2);
const TOTAL = copySeconds(FOLLOWERS, RATE);
const TARGET = 60;
const AXIS = 90;
const SPEED = 10;
const QUEUED = 30;

type Mode = 'idle' | 'playing' | 'paused' | 'done';

export default function TrafficJam() {
  const [elapsed, setElapsed] = useState(0);
  const [mode, setMode] = useState<Mode>('idle');
  const clock = useRef(0);
  const root = useRef<HTMLElement>(null);
  const inView = useInView(root);
  const reducedMotion = usePrefersReducedMotion();

  // Play once on first sight. With reduced motion, show the end state instead.
  useEffect(() => {
    if (mode !== 'idle' || !inView) return;
    if (reducedMotion) {
      clock.current = TOTAL;
      setElapsed(TOTAL);
      setMode('done');
    } else {
      setMode('playing');
    }
  }, [mode, inView, reducedMotion]);

  useEffect(() => {
    if (mode !== 'playing' || !inView) return;
    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      clock.current = Math.min(TOTAL, clock.current + Math.min(0.1, (now - last) / 1000) * SPEED);
      last = now;
      setElapsed(clock.current);
      if (clock.current >= TOTAL) {
        setMode('done');
        return;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [mode, inView]);

  const replay = () => {
    clock.current = 0;
    setElapsed(0);
    setMode('playing');
  };
  const toggle = () => {
    if (mode === 'playing') setMode('paused');
    else if (mode === 'done') replay();
    else setMode('playing');
  };

  const copies = Math.min(FOLLOWERS, elapsed * RATE);
  const late = elapsed > TARGET;
  const queued = Math.round((Math.min(elapsed, TOTAL) / TOTAL) * QUEUED);
  const pct = (s: number) => `${(s / AXIS) * 100}%`;
  const playing = mode === 'playing';

  return (
    <section ref={root} className="kit-jam card" aria-label="One post from an account with 100 million followers, in version 2">
      <div className="kit-calc-head">
        <span className="eyebrow">Version 2 · one post, 100 million followers</span>
        <div className="kit-jam-controls">
          <button type="button" className="btn dg-play" onClick={toggle}>
            {playing ? <PauseIcon /> : <PlayIcon />}
            <span>{playing ? 'Pause' : mode === 'done' ? 'Play again' : 'Play'}</span>
          </button>
          <button type="button" className="btn btn--icon" onClick={replay} aria-label="Start over">
            <ResetIcon />
          </button>
        </div>
      </div>

      <div className="kit-tiles kit-tiles--3">
        <StatTile label="Copies for one post" value="100 million" detail="one for each follower" />
        <StatTile
          label="Same copy work as"
          value={`${formatCount(ordinaryPostsEquivalent(FOLLOWERS, AVG_FOLLOWERS))} posts`}
          detail="ordinary ones (100 million ÷ 200)"
        />
        <StatTile label="Average copy rate" value={`${formatCount(RATE)} / s`} detail="the whole system" />
      </div>

      <div className="kit-jam-chart">
        <div className="kit-jam-track" aria-hidden="true">
          <div className="kit-jam-fill" style={{ width: pct(Math.min(elapsed, TARGET)) }} />
          {late && <div className="kit-jam-over" style={{ left: pct(TARGET), width: pct(elapsed - TARGET) }} />}
          <div className="kit-jam-target" style={{ left: pct(TARGET) }}>
            <span>One-minute target</span>
          </div>
        </div>
        <div className="kit-jam-axis" aria-hidden="true">
          {[0, 30, 60, 90].map((s) => (
            <span key={s} style={{ left: pct(s) }}>
              {s} s
            </span>
          ))}
        </div>
      </div>

      <p className="kit-jam-readout">
        <strong>{Math.floor(elapsed)} s</strong>
        <span> · {formatCount(copies)} of 100 million copies written</span>
      </p>

      <p className={`kit-jam-status ${late ? 'is-late' : ''}`} aria-live="polite">
        {mode === 'done' ? (
          <>
            <WarnIcon />
            <span>
              This single post took about {Math.round(TOTAL)} seconds of the whole system’s capacity. Every post queued behind it
              waited, and the one-minute target broke.
            </span>
          </>
        ) : late ? (
          <>
            <WarnIcon />
            <span>Past the one-minute target. Every post queued behind it waits.</span>
          </>
        ) : (
          <span className="kit-jam-quiet">Copying into every follower’s feed list…</span>
        )}
      </p>

      <div className="kit-jam-queue">
        <span className="kit-tile-label">Posts queued behind it</span>
        <div className="kit-jam-slots" aria-hidden="true">
          {Array.from({ length: QUEUED }, (_, i) => (
            <span key={i} className={i < queued ? 'is-waiting' : undefined} />
          ))}
        </div>
      </div>

      <p className="kit-calc-note">
        Time runs 10 times faster than real time. The queued posts only show that they wait; how many there are is not part of the
        estimate.
      </p>
    </section>
  );
}
