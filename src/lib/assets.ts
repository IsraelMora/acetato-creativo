const base = import.meta.env.BASE_URL.replace(/\/?$/, '/');

/** Resolve public images both at the site root and on GitHub Pages. */
export function imageUrl(filename: string): string {
  return `${base}images/${filename}`;
}

export function imageSrcset(entries: readonly (readonly [string, number])[]): string {
  return entries.map(([filename, width]) => `${imageUrl(filename)} ${width}w`).join(', ');
}
