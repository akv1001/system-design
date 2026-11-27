import { useRef, useState } from 'react';
import type { DiagramSpec } from './model';
import FlowDiagram from './FlowDiagram';
import './kit.css';

interface Version {
  tab: string;
  hint: string;
  spec: DiagramSpec;
}

interface Props {
  versions: Version[];
  /** Unique on the page. */
  id: string;
}

/**
 * One diagram that grows: tabs switch between versions drawn on the same layout,
 * so each part stays in place and the parts a version adds are tagged "new".
 */
export default function VersionedDiagram({ versions, id }: Props) {
  const [index, setIndex] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);

  const select = (next: number) => {
    const i = (next + versions.length) % versions.length;
    setIndex(i);
    tabs.current[i]?.focus();
  };

  return (
    <div className="dg-versions">
      <div
        className="dg-tabs"
        role="tablist"
        aria-label="Versions of the design"
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') select(index + 1);
          if (e.key === 'ArrowLeft') select(index - 1);
        }}
      >
        {versions.map((v, i) => (
          <button
            key={v.spec.id}
            ref={(el) => {
              tabs.current[i] = el;
            }}
            type="button"
            role="tab"
            id={`${id}-tab-${i}`}
            aria-selected={i === index}
            aria-controls={`${id}-panel`}
            tabIndex={i === index ? 0 : -1}
            className="dg-tab"
            onClick={() => setIndex(i)}
          >
            <span className="dg-tab-name">{v.tab}</span>
            <span className="dg-tab-hint">{v.hint}</span>
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`${id}-panel`} aria-labelledby={`${id}-tab-${index}`}>
        <FlowDiagram key={versions[index].spec.id} spec={versions[index].spec} id={`${id}-${index}`} />
      </div>
    </div>
  );
}
