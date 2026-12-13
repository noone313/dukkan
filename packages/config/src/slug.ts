/** ASCII slug; returns '' when the input has no latin characters (callers add a fallback). */
export function slugify(input: string, maxLength = 60): string {
  return input
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, maxLength)
    .replace(/-+$/g, '');
}

export function uniqueSuffix(len = 5): string {
  return Math.random()
    .toString(36)
    .slice(2, 2 + len);
}

export function makeSlug(input: string, fallbackPrefix = 'item'): string {
  const base = slugify(input);
  return base.length >= 2 ? base : `${fallbackPrefix}-${uniqueSuffix()}`;
}
