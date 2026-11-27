import { useState } from 'react';
import './kit.css';

interface Props {
  question: string;
  answer: string;
  /** Label on the front. */
  kicker?: string;
}

/** A follow-up question on the front, the short answer on the back. */
export default function FlipCard({ question, answer, kicker = 'Interviewer asks' }: Props) {
  const [flipped, setFlipped] = useState(false);
  return (
    <div className={`kit-flip ${flipped ? 'is-flipped' : ''}`}>
      <button type="button" className="kit-flip-inner" aria-expanded={flipped} onClick={() => setFlipped(!flipped)}>
        <span className="kit-flip-face kit-flip-front" aria-hidden={flipped}>
          <span className="eyebrow">{kicker}</span>
          <span className="kit-flip-text">{question}</span>
          <span className="kit-flip-hint">Show the short answer</span>
        </span>
        <span className="kit-flip-face kit-flip-back" aria-hidden={!flipped}>
          <span className="eyebrow">Short answer</span>
          <span className="kit-flip-text">{answer}</span>
          <span className="kit-flip-hint">Back to the question</span>
        </span>
      </button>
    </div>
  );
}
