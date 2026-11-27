/** Builds a link that works both locally ("/") and on a GitHub project site ("/<repo>/"). */
export function url(path = ''): string {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  return `${base}/${path.replace(/^\//, '')}`;
}
