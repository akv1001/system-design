/**
 * Deep dive 3's paging comparison, as pure functions over a feed list.
 * A list holds post IDs, newest first. IDs grow with time, so a bigger ID is newer.
 */

/** "Page n": skip the first (n - 1) pages' worth of posts, whatever the list holds now. */
export function pageByNumber(list: number[], page: number, size: number): number[] {
  return list.slice((page - 1) * size, page * size);
}

/** A cursor: the posts older than the last one the client saw. New posts at the top cannot shift it. */
export function pageAfter(list: number[], lastSeen: number | null, size: number): number[] {
  const start = lastSeen === null ? 0 : list.findIndex((id) => id < lastSeen);
  return start === -1 ? [] : list.slice(start, start + size);
}

/** The posts in `page` that the client has already been shown. */
export function repeats(seen: number[], page: number[]): number[] {
  const shown = new Set(seen);
  return page.filter((id) => shown.has(id));
}
