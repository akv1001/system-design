import { useId, useState } from 'react';
import { CheckIcon, CrossIcon } from './icons';
import './kit.css';

export interface CheckpointOption {
  id: string;
  label: string;
  /** What happens if you pick this, in the write-up's words. */
  outcome: string;
}

interface Props {
  prompt: string;
  /** Only the options the write-up itself weighs. */
  options: CheckpointOption[];
  answer: string;
  /** The write-up's reasoning, shown once the reader has chosen (or skipped). Leave it out when the next paragraph says it. */
  reveal?: string;
}

/** "Pause and predict": the reader commits to an option before the fix is shown. */
export default function Checkpoint({ prompt, options, answer, reveal }: Props) {
  const [picked, setPicked] = useState<string | null>(null);
  const [skipped, setSkipped] = useState(false);
  const promptId = useId();
  const chosen = options.find((o) => o.id === picked);
  const done = picked !== null || skipped;

  return (
    <section className="kit-checkpoint card" aria-labelledby={promptId}>
      <span className="eyebrow">Pause and predict</span>
      <p className="kit-checkpoint-prompt" id={promptId}>
        {prompt}
      </p>
      <div className="kit-checkpoint-options">
        {options.map((o) => {
          const state = picked === o.id ? (o.id === answer ? 'is-right' : 'is-wrong') : '';
          return (
            <button
              key={o.id}
              type="button"
              className={`kit-option ${state}`}
              aria-pressed={picked === o.id}
              onClick={() => setPicked(o.id)}
            >
              {o.label}
            </button>
          );
        })}
      </div>

      <div className="kit-checkpoint-result" aria-live="polite">
        {chosen && (
          <p className={`kit-verdict ${chosen.id === answer ? 'is-right' : 'is-wrong'}`}>
            {chosen.id === answer ? <CheckIcon /> : <CrossIcon />}
            <span>
              <strong>{chosen.id === answer ? 'Yes. ' : 'Not quite. '}</strong>
              {chosen.outcome}
            </span>
          </p>
        )}
        {skipped && !chosen && (
          <p className="kit-verdict is-right">
            <CheckIcon />
            <span>
              <strong>Answer: </strong>
              {options.find((o) => o.id === answer)?.label}
            </span>
          </p>
        )}
        {done && reveal && (
          <p className="kit-checkpoint-reveal">
            <strong>Why: </strong>
            {reveal}
          </p>
        )}
      </div>

      {!done && (
        <button type="button" className="kit-link-button" onClick={() => setSkipped(true)}>
          Skip and show the answer
        </button>
      )}
    </section>
  );
}
