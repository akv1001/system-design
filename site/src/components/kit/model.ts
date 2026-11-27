/**
 * The diagram model shared by the site, the README exports and the video.
 * A diagram is plain data; a picture of it is a pure function of
 * (spec, current beat, progress through that beat).
 */

export type Point = [number, number];

export type NodeType =
  | 'client'
  | 'gateway'
  | 'service'
  | 'workers'
  | 'queue'
  | 'database'
  | 'cache'
  | 'storage';

export type FlowId = 'write' | 'read';

export interface NodeSpec {
  id: string;
  type: NodeType;
  x: number;
  y: number;
  w: number;
  h: number;
  /** Use "\n" for a line break. */
  label: string;
  sublabel?: string;
}

export interface EdgeSpec {
  id: string;
  flow: FlowId;
  /** First point on the source's boundary, last point on the target's. */
  points: Point[];
  label?: { text: string; x: number; y: number; anchor?: 'start' | 'middle' | 'end' };
  /** The step number from the write-up, drawn as a small numbered disc. */
  badge?: { n: number; x: number; y: number };
}

export interface BeatMove {
  /** Edge ids travelled in order by one packet. */
  path: string[];
  /** 'roundtrip' goes out and comes back; 'return' travels the path backwards (a response). */
  mode?: 'oneway' | 'roundtrip' | 'return';
  /** Several staggered packets, for one-to-many writes. */
  copies?: number;
}

export interface Beat {
  moves: BeatMove[];
  /** One or two sentences, taken from the write-up. */
  caption: string;
  /** Seconds of movement; a short hold is added after it. */
  duration?: number;
}

export interface FlowScript {
  id: FlowId;
  label: string;
  beats: Beat[];
}

/**
 * The facts behind one part of a diagram. Every line comes from the write-up;
 * anything it does not state is left out, not filled in.
 */
export interface NodeDetails {
  /** What kind of part it is: "Cache · such as Redis". */
  kind: string;
  summary?: string;
  /** Numbered steps, when the write-up gives them. */
  steps?: string[];
  /** Fields of a table, keys of a cache, or calls of an API. Columns listed in `code` are set as code. */
  table?: { columns: string[]; rows: string[][]; code?: number[] };
  tableNote?: string;
  notes?: string[];
  /** The sections of the write-up these facts come from. */
  source: string;
}

export interface DiagramSpec {
  id: string;
  /** The figure's title, from the write-up. */
  title: string;
  /** The write-up's caption for the figure. */
  caption?: string;
  /** What the drawing leaves out, said plainly. */
  note?: string;
  /** Ids of the nodes this version adds; they are tagged "new". */
  added?: string[];
  /** What each part holds or does, shown when the reader selects it. Keyed by node id. */
  details?: Record<string, NodeDetails>;
  width: number;
  height: number;
  nodes: NodeSpec[];
  edges: EdgeSpec[];
  flows: FlowScript[];
}

// ---------- geometry ----------

export type Side = 'left' | 'right' | 'top' | 'bottom';

/** A point on a node's boundary: the middle of a side, or a given x/y along it. */
export function anchor(n: NodeSpec, side: Side, at: { x?: number; y?: number } = {}): Point {
  switch (side) {
    case 'left':
      return [n.x, at.y ?? n.y + n.h / 2];
    case 'right':
      return [n.x + n.w, at.y ?? n.y + n.h / 2];
    case 'top':
      return [at.x ?? n.x + n.w / 2, n.y];
    case 'bottom':
      return [at.x ?? n.x + n.w / 2, n.y + n.h];
  }
}

export function polylineLength(points: Point[]): number {
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    total += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
  }
  return total;
}

/** The point at fraction f (0..1) of the way along a polyline. */
export function pointAt(points: Point[], f: number): Point {
  const target = Math.min(Math.max(f, 0), 1) * polylineLength(points);
  let walked = 0;
  for (let i = 1; i < points.length; i++) {
    const [x0, y0] = points[i - 1];
    const [x1, y1] = points[i];
    const len = Math.hypot(x1 - x0, y1 - y0);
    if (walked + len >= target && len > 0) {
      const t = (target - walked) / len;
      return [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t];
    }
    walked += len;
  }
  return points[points.length - 1];
}

/** Joins the point lists of consecutive edges into one route for a packet. */
export function routeOf(spec: DiagramSpec, edgeIds: string[]): Point[] {
  const route: Point[] = [];
  for (const id of edgeIds) {
    const edge = spec.edges.find((e) => e.id === id);
    if (!edge) throw new Error(`Diagram "${spec.id}" has no edge "${id}"`);
    route.push(...edge.points);
  }
  return route;
}

// ---------- timing ----------

/** How long a caption stays up after its packets arrive: about long enough to read it. */
export function holdSeconds(beat: Beat): number {
  const words = beat.caption.trim().split(/\s+/).length;
  return Math.min(5, Math.max(0.8, words * 0.2));
}

export function beatSeconds(beat: Beat): number {
  if (beat.duration) return beat.duration;
  if (beat.moves.length === 0) return 1;
  const roundtrip = beat.moves.some((m) => m.mode === 'roundtrip');
  const copies = beat.moves.some((m) => (m.copies ?? 1) > 1);
  return roundtrip ? 2.2 : copies ? 2.4 : 1.5;
}

export interface TimelineEntry {
  flow: FlowId;
  beat: Beat;
  start: number;
  travel: number;
  end: number;
}

/** The beats of the chosen flows, laid end to end. */
export function buildTimeline(spec: DiagramSpec, flows: FlowId[]): { entries: TimelineEntry[]; total: number } {
  const entries: TimelineEntry[] = [];
  let t = 0;
  for (const script of spec.flows) {
    if (!flows.includes(script.id)) continue;
    for (const beat of script.beats) {
      const travel = beatSeconds(beat);
      const hold = holdSeconds(beat);
      entries.push({ flow: script.id, beat, start: t, travel, end: t + travel + hold });
      t += travel + hold;
    }
  }
  return { entries, total: t };
}

/** Which beat is playing at time t (looping), and how far its packets have travelled (0..1). */
export function stateAt(timeline: { entries: TimelineEntry[]; total: number }, t: number) {
  if (timeline.entries.length === 0) return { index: -1, progress: 0 };
  const local = ((t % timeline.total) + timeline.total) % timeline.total;
  const index = timeline.entries.findIndex((e) => local < e.end);
  const entry = timeline.entries[index === -1 ? timeline.entries.length - 1 : index];
  return {
    index: index === -1 ? timeline.entries.length - 1 : index,
    progress: Math.min(1, (local - entry.start) / entry.travel),
  };
}

export function easeInOut(x: number): number {
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

export interface PacketPosition {
  key: string;
  flow: FlowId;
  at: Point;
  returning: boolean;
}

const COPY_STAGGER = 0.14;

/** Where every packet of a beat is drawn at a given progress. */
export function packetsFor(spec: DiagramSpec, flow: FlowId, beat: Beat, progress: number): PacketPosition[] {
  const packets: PacketPosition[] = [];
  beat.moves.forEach((move, m) => {
    const route = routeOf(spec, move.path);
    const copies = move.copies ?? 1;
    const span = 1 - (copies - 1) * COPY_STAGGER;
    for (let c = 0; c < copies; c++) {
      const p = Math.min(1, Math.max(0, (progress - c * COPY_STAGGER) / span));
      if (progress < c * COPY_STAGGER) continue;
      if (move.mode === 'roundtrip') {
        const returning = p >= 0.5;
        const f = easeInOut(returning ? (1 - p) * 2 : p * 2);
        packets.push({ key: `${m}-${c}`, flow, at: pointAt(route, f), returning });
      } else if (move.mode === 'return') {
        packets.push({ key: `${m}-${c}`, flow, at: pointAt(route, 1 - easeInOut(p)), returning: true });
      } else {
        packets.push({ key: `${m}-${c}`, flow, at: pointAt(route, easeInOut(p)), returning: false });
      }
    }
  });
  return packets;
}
