import type { KeyboardEvent as ReactKeyboardEvent } from 'react';
import type { Beat, DiagramSpec, EdgeSpec, FlowId, NodeSpec } from './model';
import { packetsFor } from './model';
import { BOLT, cylinderPaths, radiusOf, roundedRectPath } from './shapes';
import './kit.css';

export interface ActiveBeat {
  flow: FlowId;
  beat: Beat;
  progress: number;
}

interface Props {
  spec: DiagramSpec;
  /** Prefix for ids inside the SVG (markers), unique on the page. */
  idPrefix: string;
  /** Flows drawn at full strength; the rest are faded. Defaults to all. */
  visibleFlows?: FlowId[];
  /** The beat being played, if any. Without it the diagram is static. */
  active?: ActiveBeat | null;
  /** Makes the parts that have details selectable. Without it the picture is a plain image. */
  selection?: { selected: string | null; onSelect: (id: string) => void; panelId: string };
}

/**
 * A pure picture of a diagram at one moment. The site drives `active` from a clock and
 * the reader's controls; the video drives it from the frame number.
 */
export function DiagramView({ spec, idPrefix, visibleFlows, active = null, selection }: Props) {
  const shown = visibleFlows ?? spec.flows.map((f) => f.id);
  const activeEdges = new Set(active?.beat.moves.flatMap((m) => m.path) ?? []);
  const packets = active ? packetsFor(spec, active.flow, active.beat, active.progress) : [];
  const added = new Set(spec.added ?? []);
  // A selectable diagram is a group of buttons (one per part); a plain one is a single image.
  const interactive = Boolean(selection && spec.details);
  const decorative = interactive ? { 'aria-hidden': true as const } : {};

  const edgeState = (e: EdgeSpec) =>
    !shown.includes(e.flow) ? 'is-hidden' : active && !activeEdges.has(e.id) ? 'is-dim' : activeEdges.has(e.id) ? 'is-active' : '';

  return (
    <svg
      className={`dg${interactive ? ' dg--selectable' : ''}`}
      viewBox={`0 0 ${spec.width} ${spec.height}`}
      role={interactive ? 'group' : 'img'}
      aria-label={spec.caption ? `${spec.title}. ${spec.caption}` : spec.title}
    >
      <defs>
        {(['write', 'read'] as const).map((flow) => (
          <marker
            key={flow}
            id={`${idPrefix}-arrow-${flow}`}
            viewBox="0 0 10 10"
            refX="9"
            refY="5"
            markerWidth="9"
            markerHeight="9"
            markerUnits="userSpaceOnUse"
            orient="auto-start-reverse"
          >
            <path d="M0,1 L10,5 L0,9 z" className={`dg-arrow dg-arrow--${flow}`} />
          </marker>
        ))}
      </defs>

      <g className="dg-edges" {...decorative}>
        {spec.edges.map((e) => (
          <polyline
            key={e.id}
            className={`dg-edge dg-edge--${e.flow} ${edgeState(e)}`}
            points={e.points.map((p) => p.join(',')).join(' ')}
            markerEnd={`url(#${idPrefix}-arrow-${e.flow})`}
          />
        ))}
      </g>

      <g className="dg-nodes">
        {spec.nodes.map((n) => {
          const selectable = interactive && Boolean(spec.details?.[n.id]);
          const selected = selection?.selected === n.id;
          const label = n.label.replace(/\n/g, ' ');
          const button = selectable
            ? {
                role: 'button',
                tabIndex: 0,
                'aria-label': `${label}: ${selected ? 'hide' : 'show'} what it holds`,
                'aria-expanded': selected,
                'aria-controls': selection!.panelId,
                onClick: () => selection!.onSelect(n.id),
                onKeyDown: (e: ReactKeyboardEvent) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    selection!.onSelect(n.id);
                  }
                },
              }
            : {};
          return (
            <g
              key={n.id}
              data-node={n.id}
              className={`dg-part${selectable ? ' is-selectable' : ''}${selected ? ' is-selected' : ''}`}
              {...button}
            >
              {selectable && <Ring n={n} />}
              <Node n={n} isNew={added.has(n.id)} />
              <NodeText n={n} />
            </g>
          );
        })}
        {spec.nodes
          .filter((n) => added.has(n.id))
          .map((n) => (
            <NewTag key={`${n.id}-new`} n={n} />
          ))}
      </g>

      <g className="dg-annotations" {...decorative}>
        {spec.edges.map((e) => (
          <g key={e.id} className={`dg-annotation ${edgeState(e)}`}>
            {e.label && (
              <text className="dg-edge-label" x={e.label.x} y={e.label.y} textAnchor={e.label.anchor ?? 'middle'}>
                {e.label.text.split('\n').map((line, i) => (
                  <tspan key={i} x={e.label!.x} dy={i === 0 ? 0 : 15}>
                    {line}
                  </tspan>
                ))}
              </text>
            )}
            {e.badge && (
              <g className={`dg-badge dg-badge--${e.flow}`}>
                <circle cx={e.badge.x} cy={e.badge.y} r={9} />
                <text x={e.badge.x} y={e.badge.y + 4} textAnchor="middle">
                  {e.badge.n}
                </text>
              </g>
            )}
          </g>
        ))}
      </g>

      <g className="dg-packets" aria-hidden="true">
        {packets.map((p) => (
          <circle
            key={p.key}
            className={`dg-packet dg-packet--${p.flow} ${p.returning ? 'is-returning' : ''}`}
            cx={p.at[0]}
            cy={p.at[1]}
            r={5.5}
          />
        ))}
      </g>
    </svg>
  );
}

function Node({ n, isNew }: { n: NodeSpec; isNew: boolean }) {
  const cls = `dg-node dg-node--${n.type}${isNew ? ' is-new' : ''}`;
  if (n.type === 'database') {
    const { body, rim } = cylinderPaths(n.x, n.y, n.w, n.h);
    return (
      <g>
        <path className={cls} d={body} />
        <path className="dg-node-line" d={rim} />
      </g>
    );
  }
  const box = <path className={cls} d={roundedRectPath(n.x, n.y, n.w, n.h, radiusOf(n))} />;
  if (n.type === 'workers') {
    return (
      <g>
        <path className={cls} d={roundedRectPath(n.x + 6, n.y - 6, n.w, n.h, 8)} />
        {box}
      </g>
    );
  }
  if (n.type === 'queue') {
    return (
      <g>
        {box}
        {[28, 20, 12].map((dx) => (
          <line key={dx} className="dg-node-detail" x1={n.x + n.w - dx} y1={n.y + 12} x2={n.x + n.w - dx} y2={n.y + n.h - 12} />
        ))}
      </g>
    );
  }
  if (n.type === 'cache') {
    return (
      <g>
        {box}
        <path className="dg-node-glyph" d={BOLT} transform={`translate(${n.x + n.w - 19} ${n.y + 8})`} />
      </g>
    );
  }
  return box;
}

/** The outline shown around a part on hover, focus and selection. It is also the click target. */
function Ring({ n }: { n: NodeSpec }) {
  const pad = 5;
  const back = n.type === 'workers' ? 6 : 0;
  return (
    <path
      className="dg-ring"
      d={roundedRectPath(n.x - pad, n.y - pad - back, n.w + pad * 2 + back, n.h + pad * 2 + back, radiusOf(n) + pad)}
    />
  );
}

/** A small "new" tag on the top edge of a node this version adds. */
function NewTag({ n }: { n: NodeSpec }) {
  const x = n.x + 10;
  const y = n.y - 8;
  return (
    <g className="dg-new" aria-hidden="true">
      <rect x={x} y={y} width={34} height={16} rx={8} />
      <text x={x + 17} y={y + 11.5} textAnchor="middle">
        new
      </text>
    </g>
  );
}

function NodeText({ n }: { n: NodeSpec }) {
  const lines = n.label.split('\n');
  // Leave room for the queue's slots and the cache's glyph.
  const shift = n.type === 'queue' ? -12 : n.type === 'cache' ? -6 : 0;
  const cx = n.x + n.w / 2 + shift;
  const top = n.type === 'database' ? n.y + 8 : n.y;
  const cy = top + (n.y + n.h - top) / 2;
  const lineHeight = 17;
  const blockHeight = lines.length * lineHeight + (n.sublabel ? 15 : 0);
  const firstBaseline = cy - blockHeight / 2 + 13;
  return (
    <g className="dg-node-text">
      {lines.map((line, i) => (
        <text key={i} className="dg-label" x={cx} y={firstBaseline + i * lineHeight} textAnchor="middle">
          {line}
        </text>
      ))}
      {n.sublabel && (
        <text className="dg-sublabel" x={cx} y={firstBaseline + lines.length * lineHeight - 1} textAnchor="middle">
          {n.sublabel}
        </text>
      )}
    </g>
  );
}
