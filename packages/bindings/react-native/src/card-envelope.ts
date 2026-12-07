// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 SUPER SOLUTION LABS INC

export const PLOT_CARD_KIND = 'super.plot'

export interface PlotCardSpec {
  kind: typeof PLOT_CARD_KIND
  id?: string
  title?: string
  height?: number
  spec: Record<string, unknown>
  alt: string
}

const isObject = (value: unknown): value is Record<string, unknown> => (
  value !== null && typeof value === 'object' && !Array.isArray(value)
)

type Validation = { ok: true } | { ok: false; error: string }

/** Route the wire envelope. The plot binding validates its contents using core. */
export function validatePlotCard(value: unknown): Validation {
  if (!isObject(value) || value.kind !== PLOT_CARD_KIND || !isObject(value.spec)) {
    return { ok: false, error: 'A super.plot card must contain a plot spec object.' }
  }
  const { id, title, height, alt } = value
  if (typeof alt !== 'string' || !alt.trim() || alt.length > 2_048) {
    return { ok: false, error: 'A super.plot card must provide readable alternative text.' }
  }
  if (id !== undefined && (typeof id !== 'string' || !id.trim() || id.length > 128)) {
    return { ok: false, error: 'The super.plot card id is invalid.' }
  }
  if (title !== undefined && typeof title !== 'string') {
    return { ok: false, error: 'The super.plot card title must be text.' }
  }
  if (height !== undefined && (typeof height !== 'number' || !Number.isFinite(height) || height < 160 || height > 1_200)) {
    return { ok: false, error: 'The super.plot card height must be from 160 to 1,200 pixels.' }
  }
  return { ok: true }
}
