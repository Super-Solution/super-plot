// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 SUPER SOLUTION LABS INC
/** Array helpers. Pure, no DOM. */

/**
 * Pushes every item of each list onto `target`. `target.push(...list)` passes each item as a call argument, and the
 * engine's stack holds only about 120,000 of them: a chart that draws one mark per category and series from a few
 * tens of thousands of rows threw `RangeError: Maximum call stack size exceeded` instead of drawing.
 */
export function append<T>(target: T[], ...lists: readonly (readonly T[])[]): void {
  for (const list of lists) for (let i = 0; i < list.length; i++) target.push(list[i] as T)
}
