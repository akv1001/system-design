import { load } from 'js-yaml';
import raw from '../data/glossary.yaml?raw';

export interface GlossaryEntry {
  id: string;
  term: string;
  definition: string;
  problems?: string[];
}

export const glossary: GlossaryEntry[] = load(raw) as GlossaryEntry[];

const byId = new Map(glossary.map((entry) => [entry.id, entry]));

let tipCounter = 0;

/** A unique, build-stable id for a term's tooltip. */
export function nextTipId(id: string): string {
  tipCounter += 1;
  return `term-${id}-${tipCounter}`;
}

export function getTerm(id: string): GlossaryEntry {
  const entry = byId.get(id);
  if (!entry) throw new Error(`Unknown glossary term "${id}". Add it to src/data/glossary.yaml.`);
  return entry;
}
