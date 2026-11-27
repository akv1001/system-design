import type { ReactNode } from 'react';
import { NextIcon, PrevIcon } from './icons';

interface Props {
  index: number;
  count: number;
  onChange: (index: number) => void;
  /** Names the thing being stepped through, for screen readers ("step", "version"). */
  noun?: string;
  /** Extra controls drawn between the arrows (a play button, for example). */
  children?: ReactNode;
  wrap?: boolean;
}

/** Previous / next controls with an "n of m" counter. Arrow keys work while it has focus. */
export function Stepper({ index, count, onChange, noun = 'step', children, wrap = true }: Props) {
  const go = (delta: number) => {
    const next = index + delta;
    if (wrap) onChange((next + count) % count);
    else onChange(Math.min(count - 1, Math.max(0, next)));
  };
  return (
    <div
      className="kit-stepper"
      role="group"
      aria-label={`${noun}s`}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') go(-1);
        if (e.key === 'ArrowRight') go(1);
      }}
    >
      <button type="button" className="btn btn--icon" aria-label={`Previous ${noun}`} onClick={() => go(-1)} disabled={!wrap && index === 0}>
        <PrevIcon />
      </button>
      {children}
      <button type="button" className="btn btn--icon" aria-label={`Next ${noun}`} onClick={() => go(1)} disabled={!wrap && index === count - 1}>
        <NextIcon />
      </button>
      <span className="kit-stepper-count">
        {noun.charAt(0).toUpperCase() + noun.slice(1)} {index + 1} of {count}
      </span>
    </div>
  );
}
