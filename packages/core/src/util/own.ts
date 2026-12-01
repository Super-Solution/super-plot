/**
 * `o[key]` for a key that comes from the data: only what `o` itself holds. A category called `constructor` or
 * `__proto__` must not find a member of `Object.prototype` in a colour, label or dash map.
 */
export function own<T>(o: Readonly<Record<string, T>> | undefined | null, key: string): T | undefined {
  return o !== undefined && o !== null && Object.hasOwn(o, key) ? o[key] : undefined
}
