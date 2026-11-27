import { useState } from 'react';
import { pageAfter, pageByNumber, repeats } from '../../lib/paging.ts';
import { Stepper } from './Stepper';
import { CheckIcon, ResetIcon, WarnIcon } from './icons';
import './kit.css';

/**
 * Deep dive 3's cursor paging, side by side with page numbers. A small illustration:
 * 4 posts a page instead of 20, and two new posts arriving while the user scrolls.
 */
const SIZE = 4;
const BEFORE = Array.from({ length: 20 }, (_, i) => 20 - i);
const AFTER = [22, 21, ...BEFORE];
const ARRIVED = new Set([22, 21]);
const SHOWN = 10;

const STEPS = [
  'The client loads the first page.',
  'New posts arrive at the top while the user scrolls.',
  'The client asks for the next page. With page numbers, page 2 shifts and repeats posts from page 1. A cursor marks a fixed point in the list, so new posts cannot shift it.',
];

const page1 = pageByNumber(BEFORE, 1, SIZE);
const lastSeen = page1[page1.length - 1];
const byNumber = pageByNumber(AFTER, 2, SIZE);
const byCursor = pageAfter(AFTER, lastSeen, SIZE);

export default function PagingDemo() {
  const [step, setStep] = useState(0);
  const list = step === 0 ? BEFORE : AFTER;
  const asked = step === 2;

  const column = (kind: 'number' | 'cursor') => {
    const page2 = kind === 'number' ? byNumber : byCursor;
    const again = new Set(repeats(page1, page2));
    return (
      <div className="kit-page-col">
        <p className="kit-page-head">{kind === 'number' ? 'Page numbers' : 'Cursor'}</p>
        <p className="kit-page-ask">
          {!asked
            ? kind === 'number'
              ? 'Asks for page 1'
              : 'Asks for the first page'
            : kind === 'number'
              ? `Asks for page 2: posts ${SIZE + 1} to ${SIZE * 2} of the list as it is now`
              : `Asks for the ${SIZE} posts older than p${lastSeen}, sending its time and ID`}
        </p>
        <div className="kit-page-row">
          <span className="kit-page-label">Page 1</span>
          <Chips ids={page1} />
        </div>
        <div className="kit-page-row">
          <span className="kit-page-label">Page 2</span>
          {asked ? <Chips ids={page2} repeated={again} /> : <span className="kit-page-empty">not loaded yet</span>}
        </div>
        {asked && (
          <p className={`kit-page-result ${again.size ? 'is-bad' : 'is-good'}`}>
            {again.size ? <WarnIcon /> : <CheckIcon />}
            {again.size ? `${again.size} posts from page 1 shown again` : 'No post shown twice'}
          </p>
        )}
      </div>
    );
  };

  return (
    <section className="kit-paging card" aria-label="Page numbers and a cursor, side by side">
      <div className="kit-calc-head">
        <span className="eyebrow">Paging while new posts arrive</span>
        <button type="button" className="btn" onClick={() => setStep(0)} disabled={step === 0}>
          <ResetIcon /> Start over
        </button>
      </div>

      <div className="kit-page-server">
        <span className="kit-page-label">The feed list now, newest first</span>
        <div className="kit-chips">
          {list.slice(0, SHOWN).map((id) => (
            <span key={id} className={`kit-chip ${ARRIVED.has(id) ? 'is-new' : ''}`}>
              p{id}
              {ARRIVED.has(id) && <span className="kit-chip-tag">new</span>}
            </span>
          ))}
          <span className="kit-chip kit-chip--more">…</span>
        </div>
      </div>

      <div className="kit-page-cols">
        {column('number')}
        {column('cursor')}
      </div>

      <p className="dg-caption" aria-live="polite">
        {STEPS[step]}
      </p>
      <div className="kit-page-foot">
        <Stepper index={step} count={STEPS.length} onChange={setStep} wrap={false} />
        <p className="kit-calc-note">Illustration: 4 posts a page instead of 20. IDs grow with time, so a bigger number is a newer post.</p>
      </div>
    </section>
  );
}

function Chips({ ids, repeated }: { ids: number[]; repeated?: Set<number> }) {
  return (
    <span className="kit-chips">
      {ids.map((id) => (
        <span key={id} className={`kit-chip ${repeated?.has(id) ? 'is-repeat' : ''}`}>
          p{id}
          {repeated?.has(id) && <span className="kit-chip-tag">again</span>}
        </span>
      ))}
    </span>
  );
}
