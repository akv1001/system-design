import { useEffect, useId, useState } from 'react';
import './kit.css';

/** Building blocks for estimate calculators: a slider and a stat tile. */

interface SliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  /** 'log' spreads wide ranges (millions to billions) evenly along the track. */
  scale?: 'linear' | 'log';
  step?: number;
  format: (value: number) => string;
  onChange: (value: number) => void;
}

/** A log slider has this many positions: each arrow-key press moves a few percent. */
const LOG_STEPS = 200;

export function Slider({ label, value, min, max, scale = 'linear', step, format, onChange }: SliderProps) {
  const id = useId();
  const toPosition = (v: number) =>
    scale === 'log' ? Math.round((Math.log(v / min) / Math.log(max / min)) * LOG_STEPS) : v;
  const fromPosition = (p: number) => (scale === 'log' ? niceRound(min * Math.pow(max / min, p / LOG_STEPS)) : p);

  // The thumb keeps its own position, so rounding the value never pulls it back a step.
  const [position, setPosition] = useState(() => toPosition(value));
  useEffect(() => {
    if (fromPosition(position) !== value) setPosition(toPosition(value));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  return (
    <div className="kit-slider">
      <label htmlFor={id}>
        <span>{label}</span>
        <output htmlFor={id}>{format(value)}</output>
      </label>
      <input
        id={id}
        type="range"
        min={scale === 'log' ? 0 : min}
        max={scale === 'log' ? LOG_STEPS : max}
        step={scale === 'log' ? 1 : (step ?? 1)}
        value={position}
        aria-valuetext={format(value)}
        onChange={(e) => {
          let p = Number(e.target.value);
          // On a log scale, a step near the low end can round back to the same value.
          // Keep going in the same direction, so every key press changes the number.
          const direction = Math.sign(p - position);
          while (scale === 'log' && direction !== 0 && fromPosition(p) === value && p > 0 && p < LOG_STEPS) p += direction;
          setPosition(p);
          onChange(fromPosition(p));
        }}
      />
    </div>
  );
}

/** Three significant figures, so a log slider lands on readable values (1.05 billion, 211). */
function niceRound(x: number): number {
  const p = Math.pow(10, Math.floor(Math.log10(x)) - 2);
  return Math.round(Math.round(x / p) * p);
}

interface TileProps {
  label: string;
  value: string;
  detail?: string;
}

export function StatTile({ label, value, detail }: TileProps) {
  return (
    <div className="kit-tile">
      <span className="kit-tile-label">{label}</span>
      <span className="kit-tile-value">{value}</span>
      {detail && <span className="kit-tile-detail">{detail}</span>}
    </div>
  );
}

// ---------- number formats ----------

/** 3 significant figures, in words above a million: 5,790 · 116,000 · 1.16 million. */
export function formatCount(x: number): string {
  const words: [number, string][] = [
    [1e12, 'trillion'],
    [1e9, 'billion'],
    [1e6, 'million'],
  ];
  for (const [size, word] of words) {
    if (Math.abs(x) >= size) return `${trim(sig(x / size, 3))} ${word}`;
  }
  return Math.round(sig(x, 3)).toLocaleString('en-US');
}

/** Decimal storage units, as the write-up uses them: 4 TB, 80 GB. */
export function formatBytes(bytes: number): string {
  const units: [number, string][] = [
    [1e15, 'PB'],
    [1e12, 'TB'],
    [1e9, 'GB'],
    [1e6, 'MB'],
  ];
  for (const [size, unit] of units) {
    if (bytes >= size) return `${trim(sig(bytes / size, 3))} ${unit}`;
  }
  return `${Math.round(bytes).toLocaleString('en-US')} bytes`;
}

function sig(x: number, n: number): number {
  if (x === 0) return 0;
  const p = Math.pow(10, n - Math.ceil(Math.log10(Math.abs(x))));
  return Math.round(x * p) / p;
}

function trim(x: number): string {
  return x.toLocaleString('en-US', { maximumFractionDigits: 2 });
}
