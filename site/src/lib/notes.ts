import { load } from 'js-yaml';

/**
 * Margin notes: the author's own words, kept apart from the essay text in
 * src/data/notes/<problem>.yaml so that nothing else is ever mixed into them.
 */
export interface NoteSlot {
  /** Where the note sits, for the author. */
  where: string;
  note?: string;
  /** true leaves this spot without a note. */
  skip?: boolean;
}

const files = import.meta.glob('../data/notes/*.yaml', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

const byProblem = new Map<string, Record<string, NoteSlot>>(
  Object.entries(files).map(([path, raw]) => [path.replace(/^.*\/|\.yaml$/g, ''), (load(raw) ?? {}) as Record<string, NoteSlot>]),
);

export function getNote(problem: string, id: string): NoteSlot {
  const slot = byProblem.get(problem)?.[id];
  if (!slot) throw new Error(`No margin note "${id}" in src/data/notes/${problem}.yaml.`);
  return slot;
}

/** The slots that still need the author's words. */
export function emptyNotes(problem: string): string[] {
  return Object.entries(byProblem.get(problem) ?? {})
    .filter(([, slot]) => !slot.skip && !(slot.note ?? '').trim())
    .map(([id]) => id);
}
