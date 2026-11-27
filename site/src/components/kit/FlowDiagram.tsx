import { useEffect, useMemo, useRef, useState } from 'react';
import type { DiagramSpec, FlowId } from './model';
import { buildTimeline, stateAt } from './model';
import { DiagramView } from './DiagramView';
import { Stepper } from './Stepper';
import { usePrefersReducedMotion, useInView } from './hooks';
import { CrossIcon, PauseIcon, PlayIcon } from './icons';

interface Props {
  spec: DiagramSpec;
  /** Unique on the page; prefixes the SVG's internal ids. */
  id: string;
  autoplay?: boolean;
}

type Mode = 'idle' | 'playing' | 'stepping' | 'paused';

/**
 * An architecture diagram whose requests move. It plays the write path and the read path
 * in a loop, or one step at a time. Reduced motion: nothing moves until the reader asks.
 */
export default function FlowDiagram({ spec, id, autoplay = true }: Props) {
  const [flows, setFlows] = useState<FlowId[]>(spec.flows.map((f) => f.id));
  const timeline = useMemo(() => buildTimeline(spec, flows), [spec, flows]);
  const [mode, setMode] = useState<Mode>('idle');
  const [t, setT] = useState(0);
  const time = useRef(0);
  const stopAt = useRef(Infinity);
  const figure = useRef<HTMLElement>(null);
  const inView = useInView(figure);
  const reducedMotion = usePrefersReducedMotion();

  // Start playing on first sight, unless the reader prefers reduced motion.
  useEffect(() => {
    if (mode === 'idle' && inView && autoplay && !reducedMotion) setMode('playing');
  }, [inView, autoplay, reducedMotion, mode]);

  // The clock. Stepping plays one beat, then stops at its end.
  useEffect(() => {
    if (!(mode === 'playing' || mode === 'stepping') || !inView) return;
    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      time.current += Math.min(0.1, (now - last) / 1000);
      last = now;
      if (mode === 'stepping' && time.current >= stopAt.current) {
        time.current = stopAt.current;
        setT(time.current);
        setMode('paused');
        return;
      }
      setT(time.current);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [mode, inView, timeline]);

  const state = mode === 'idle' ? null : stateAt(timeline, t);
  const entry = state ? timeline.entries[state.index] : null;
  const flowLabel = (f: FlowId) => spec.flows.find((s) => s.id === f)?.label ?? f;

  const goTo = (index: number) => {
    const target = timeline.entries[index];
    stopAt.current = target.start + target.travel;
    time.current = reducedMotion ? stopAt.current : target.start;
    setT(time.current);
    setMode(reducedMotion ? 'paused' : 'stepping');
  };

  const toggleFlow = (flow: FlowId) => {
    const next = flows.includes(flow) ? flows.filter((f) => f !== flow) : [...flows, flow];
    if (next.length === 0) return;
    setFlows(spec.flows.map((f) => f.id).filter((f) => next.includes(f)));
    time.current = 0;
    setT(0);
    if (mode !== 'idle') setMode(mode === 'playing' ? 'playing' : 'paused');
  };

  const playing = mode === 'playing';

  // Selecting a part opens what it holds below the diagram, and pauses the animation so it can be read.
  const [selected, setSelected] = useState<string | null>(null);
  const panel = useRef<HTMLElement>(null);
  const panelId = `${id}-details`;
  const details = selected ? spec.details?.[selected] : undefined;
  const selectedNode = spec.nodes.find((n) => n.id === selected);

  const select = (nodeId: string) => {
    setSelected((current) => (current === nodeId ? null : nodeId));
    if (mode === 'playing') setMode('paused');
  };
  const close = () => {
    const nodeId = selected;
    setSelected(null);
    figure.current?.querySelector<SVGGElement>(`[data-node="${nodeId}"]`)?.focus();
  };

  useEffect(() => {
    if (!selected || !panel.current) return;
    panel.current.focus({ preventScroll: true });
    panel.current.scrollIntoView({ block: 'nearest', behavior: reducedMotion ? 'auto' : 'smooth' });
  }, [selected, reducedMotion]);

  return (
    <figure
      className="dg-figure"
      ref={figure}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && selected) close();
      }}
    >
      <p className="dg-hint" aria-hidden="true">
        {spec.details && <span>Click or tap a part to see what it holds.</span>}
        <span className="dg-scroll-hint">Scroll sideways to see the whole diagram →</span>
      </p>
      <div className="dg-canvas">
        <DiagramView
          spec={spec}
          idPrefix={id}
          visibleFlows={flows}
          active={entry && state ? { flow: entry.flow, beat: entry.beat, progress: state.progress } : null}
          selection={{ selected, onSelect: select, panelId }}
        />
      </div>

      {details && selectedNode && (
        <section className="dg-panel" id={panelId} ref={panel} tabIndex={-1} aria-labelledby={`${panelId}-title`}>
          <div className="dg-panel-head">
            <div>
              <span className="eyebrow">{details.kind}</span>
              <p className="dg-panel-title" id={`${panelId}-title`}>
                {selectedNode.label.replace(/\n/g, ' ')}
              </p>
            </div>
            <button type="button" className="btn btn--icon" onClick={close} aria-label="Close">
              <CrossIcon />
            </button>
          </div>
          {details.summary && <p>{details.summary}</p>}
          {details.steps && (
            <ol className="dg-panel-list">
              {details.steps.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ol>
          )}
          {details.table && (
            <div className="dg-panel-table">
              <table>
                <thead>
                  <tr>
                    {details.table.columns.map((c) => (
                      <th key={c}>{c}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {details.table.rows.map((row) => (
                    <tr key={row[0]}>
                      {row.map((cell, i) => (
                        <td key={i}>{details.table!.code?.includes(i) ? <code>{cell}</code> : cell}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
              {details.tableNote && <p className="dg-panel-note">{details.tableNote}</p>}
            </div>
          )}
          {details.notes && (
            <ul className="dg-panel-list">
              {details.notes.map((n) => (
                <li key={n}>{n}</li>
              ))}
            </ul>
          )}
          <p className="dg-panel-source">From the write-up: {details.source}</p>
        </section>
      )}

      <div className="dg-controls">
        <div className="dg-legend" role="group" aria-label="Paths to show">
          {spec.flows.map((f) => (
            <button
              key={f.id}
              type="button"
              className="btn dg-legend-item"
              aria-pressed={flows.includes(f.id)}
              onClick={() => toggleFlow(f.id)}
            >
              <span className={`dg-key dg-key--${f.id}`} aria-hidden="true" />
              {f.label}
            </button>
          ))}
        </div>
        <Stepper index={state?.index ?? 0} count={timeline.entries.length} onChange={goTo}>
          <button
            type="button"
            className="btn dg-play"
            onClick={() => setMode(playing ? 'paused' : 'playing')}
            aria-label={playing ? 'Pause' : 'Play'}
          >
            {playing ? <PauseIcon /> : <PlayIcon />}
            <span>{playing ? 'Pause' : 'Play'}</span>
          </button>
        </Stepper>
      </div>

      <p className="dg-caption" aria-live={playing ? 'off' : 'polite'}>
        {entry ? (
          <>
            <span className={`dg-caption-flow dg-caption-flow--${entry.flow}`}>{flowLabel(entry.flow)}</span>
            {entry.beat.caption}
          </>
        ) : (
          <span className="dg-caption-hint">Press play, or step through the requests one hop at a time.</span>
        )}
      </p>

      <figcaption>
        <strong className="dg-title">{spec.title}</strong>
        {spec.caption && <> {spec.caption}</>}
        {spec.note && <span className="dg-note"> {spec.note}</span>}
      </figcaption>

      <details className="dg-words">
        <summary>The steps in words</summary>
        {spec.flows.map((f) => (
          <div key={f.id}>
            <p className="dg-words-flow">{f.label}</p>
            <ol>
              {f.beats.map((b, i) => (
                <li key={i}>{b.caption}</li>
              ))}
            </ol>
          </div>
        ))}
      </details>
    </figure>
  );
}
