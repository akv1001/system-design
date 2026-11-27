import type { NodeSpec } from './model';

/** SVG path data for each node type. */

export const CYLINDER_RY = 8;

export function roundedRectPath(x: number, y: number, w: number, h: number, r: number): string {
  const k = Math.min(r, w / 2, h / 2);
  return [
    `M${x + k},${y}`,
    `H${x + w - k}`,
    `A${k},${k} 0 0 1 ${x + w},${y + k}`,
    `V${y + h - k}`,
    `A${k},${k} 0 0 1 ${x + w - k},${y + h}`,
    `H${x + k}`,
    `A${k},${k} 0 0 1 ${x},${y + h - k}`,
    `V${y + k}`,
    `A${k},${k} 0 0 1 ${x + k},${y}`,
    'Z',
  ].join(' ');
}

/** The cylinder's whole silhouette (for the fill) and its front rim (drawn on top). */
export function cylinderPaths(x: number, y: number, w: number, h: number) {
  const ry = CYLINDER_RY;
  const rx = w / 2;
  const body = `M${x},${y + ry} V${y + h - ry} A${rx},${ry} 0 0 0 ${x + w},${y + h - ry} V${y + ry} A${rx},${ry} 0 0 0 ${x},${y + ry} Z`;
  const rim = `M${x},${y + ry} A${rx},${ry} 0 0 0 ${x + w},${y + ry}`;
  return { body, rim };
}

export const BOLT = 'M6,0 L0,9 L5,9 L4,16 L11,6 L6,6 L7,0 Z';

export function radiusOf(n: NodeSpec): number {
  if (n.type === 'client') return n.h / 2;
  if (n.type === 'gateway') return 6;
  return 8;
}
