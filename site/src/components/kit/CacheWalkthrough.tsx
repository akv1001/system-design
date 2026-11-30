import { useState } from 'react';
import { Stepper } from './Stepper';
import { CheckIcon } from './icons';
import './kit.css';

/**
 * "One page of Alice's feed takes four steps", with each cache key lighting up as it is read.
 * Keys and example values are the write-up's data model. The Feed Service reads its own cache;
 * it reads the post cache through the Post Service, which owns it.
 */
interface Row {
  key: string;
  value: string;
  step: number;
}

const FEED_CACHE: Row[] = [
  { key: 'feed:alice', value: '[p881, p870, p866, …]', step: 0 },
  { key: 'popular:alice', value: '{star1, star2}', step: 0 },
];

const POST_CACHE: Row[] = [
  { key: 'recent:star1', value: '[p903, p877, …]', step: 1 },
  { key: 'recent:star2', value: '[…]', step: 1 },
  { key: 'post:p903', value: '{authorId: star1, content, mediaUrl, createdAt}', step: 3 },
  { key: 'post:p881, post:p870, …', value: '{…}', step: 3 },
];

const STEPS = [
  { text: 'Get Alice’s feed list and popular list from the feed cache, in one request.', tag: 'one request' },
  {
    text: 'Ask the Post Service for the recent-posts list of each popular account that she follows. It runs these reads in parallel.',
    tag: 'in parallel',
  },
  { text: 'Merge all the lists by time, remove duplicates, and keep the newest 20 IDs that are older than the cursor.', tag: '' },
  {
    text: 'Ask the Post Service for those 20 posts, in one batch. It reads them from the post cache, and reads the Posts table only on a cache miss.',
    tag: 'one batch',
  },
];

const MERGED = ['p903', 'p881', 'p877', 'p870', 'p866'];

export default function CacheWalkthrough() {
  const [step, setStep] = useState(0);

  const panel = (title: string, rows: Row[]) => (
    <div className="kit-cache-panel">
      <p className="kit-cache-title">{title}</p>
      <ul className="kit-cache-rows">
        {rows.map((r) => {
          const state = r.step === step ? 'is-active' : r.step < step ? 'is-done' : '';
          return (
            <li key={r.key} className={`kit-cache-row ${state}`}>
              <code className="kit-cache-key">{r.key}</code>
              <span className="kit-cache-value">{r.value}</span>
              {state === 'is-active' && (
                <span className="kit-cache-tag">
                  Step {step + 1}
                  {STEPS[step].tag && ` · ${STEPS[step].tag}`}
                </span>
              )}
              {state === 'is-done' && (
                <span className="kit-cache-read">
                  <CheckIcon /> read in step {r.step + 1}
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );

  return (
    <section className="kit-cache card" aria-label="One page of Alice's feed, step by step">
      <span className="eyebrow">One page of Alice’s feed</span>
      <div className="kit-cache-panels">
        {panel('Feed cache (Feed Service)', FEED_CACHE)}
        {panel('Post cache (Post Service)', POST_CACHE)}
      </div>

      <div className={`kit-cache-merge ${step === 2 ? 'is-active' : step > 2 ? 'is-done' : ''}`}>
        <span className="kit-cache-title">In the Feed Service</span>
        {step < 2 ? (
          <span className="kit-page-empty">The lists are merged in step 3.</span>
        ) : (
          <span className="kit-chips">
            <span className="kit-page-label">Merged by ID, newest first:</span>
            {MERGED.map((id) => (
              <span key={id} className="kit-chip">
                {id}
              </span>
            ))}
            <span className="kit-chip kit-chip--more">…</span>
          </span>
        )}
      </div>

      <p className="dg-caption" aria-live="polite">
        <span className="dg-caption-flow dg-caption-flow--read">Step {step + 1}</span>
        {STEPS[step].text}
      </p>
      <div className="kit-page-foot">
        <Stepper index={step} count={STEPS.length} onChange={setStep} wrap={false} />
        <p className="kit-calc-note">Only the example IDs from the table are shown. IDs grow with time, so sorting by ID is sorting by time.</p>
      </div>
    </section>
  );
}
