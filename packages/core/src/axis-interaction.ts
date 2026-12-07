// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 SUPER SOLUTION LABS INC
import type { AxisInfo, Rect, SceneAxes } from './scene.js'
import type { FilterStep } from './transform.js'

/** A continuous range on one axis. Time axes report ISO strings, number axes numbers. */
export interface AxisRange {
  /** The data column the axis shows (absent when the axis shows several, e.g. `y: ["a", "b"]`). */
  field?: string
  range: [number, number] | [string, string]
}
/** The categories a brush covers on a category axis. */
export interface AxisPick {
  field?: string
  oneOf: string[]
}
/**
 * What the viewer brushed. `filters` are ready-made transform steps for the axes that name a column, so a
 * linked chart can show the same rows with `transform: sel.filters.map(filter => ({ filter }))`.
 */
export interface BrushSelection {
  x?: AxisRange | AxisPick
  y?: AxisRange | AxisPick
  filters: FilterStep[]
}
/** The visible range of each zoomed axis. */
export interface ZoomRange {
  x?: AxisRange
  y?: AxisRange
}
/** Data units (epoch ms for time) per zoomed axis: what the core takes as `view`. */
export type View = { x?: [number, number]; y?: [number, number] }
/** A brush in data units, so it survives a resize or a redraw. */
export type Brush = { x?: [number, number] | string[]; y?: [number, number] | string[] }

// ---- pure helpers (tested directly) -------------------------------------------------------------

const lo = (r: [number, number]): number => Math.min(r[0], r[1])
const hi = (r: [number, number]): number => Math.max(r[0], r[1])

/** Data value to the axis's linear space: log10 on a log axis, the value itself otherwise. */
const fwd = (a: AxisInfo, v: number): number => (a.scale === 'log' ? Math.log10(v) : v)
/** Back from the axis's linear space to data units. */
const back = (a: AxisInfo, t: number): number => (a.scale === 'log' ? 10 ** t : t)

/** Pixel to data value on a continuous axis (log axes invert in log space). */
export function invert(a: AxisInfo, px: number): number {
  const [d0, d1] = (a.domain as [number, number]).map(v => fwd(a, v))
  const [r0, r1] = a.range
  return back(a, r1 === r0 ? d0 : d0 + ((px - r0) / (r1 - r0)) * (d1 - d0))
}

/** Data value to pixel; for a category axis, the middle of its band. */
export function pixelOf(a: AxisInfo, v: number | string): number {
  const [r0, r1] = a.range
  if (a.kind === 'band') {
    const cats = a.domain as string[]
    const i = cats.indexOf(String(v))
    const step = (r1 - r0) / Math.max(1, cats.length)
    return r0 + step * (Math.max(0, i) + 0.5)
  }
  const [d0, d1] = (a.domain as [number, number]).map(x => fwd(a, x))
  return d1 === d0 ? r0 : r0 + ((fwd(a, Number(v)) - d0) / (d1 - d0)) * (r1 - r0)
}

/** The categories whose band the span between two pixels touches. */
export function bandsBetween(a: AxisInfo, p0: number, p1: number): string[] {
  const a0 = Math.min(p0, p1), a1 = Math.max(p0, p1)
  const cats = a.domain as string[]
  const step = Math.abs(a.range[1] - a.range[0]) / Math.max(1, cats.length)
  return cats.filter(c => {
    const p = pixelOf(a, c)
    return p + step / 2 > a0 && p - step / 2 < a1
  })
}

/**
 * Zoom a domain by `factor` (> 1 is closer) around data value `at`. Pass the axis to zoom a log axis in log
 * space (the domain stays positive and the point under the pointer stays put).
 */
export function zoomDomain(d: [number, number], at: number, factor: number, a?: AxisInfo): [number, number] {
  if (a?.scale !== 'log') return [at - (at - d[0]) / factor, at + (d[1] - at) / factor]
  const l = Math.log10(at)
  return [10 ** (l - (l - Math.log10(d[0])) / factor), 10 ** (l + (Math.log10(d[1]) - l) / factor)]
}

/** Shift a domain so that what was under the pointer follows a drag of `dpx` pixels (in log space on a log axis). */
export function panDomain(a: AxisInfo, d: [number, number], dpx: number): [number, number] {
  const [r0, r1] = a.range
  if (r1 === r0) return d
  const [t0, t1] = d.map(v => fwd(a, v))
  const shift = (dpx * (t1 - t0)) / (r1 - r0)
  return [back(a, t0 - shift), back(a, t1 - shift)]
}

/**
 * Two fingers: the domain a pinch shows. The data value under the fingers' starting midpoint (`from`, in
 * pixels, on axis `a` as it was when the pinch began, domain `d`) moves to their current midpoint (`to`) and
 * the span shrinks by `factor` (> 1 is closer), so spreading the fingers zooms and moving them together pans.
 * Works in log space on a log axis.
 */
export function pinchDomain(a: AxisInfo, d: [number, number], from: number, to: number, factor: number): [number, number] {
  const [r0, r1] = a.range
  if (r1 === r0 || !(factor > 0)) return d
  const [t0, t1] = d.map(v => fwd(a, v))
  const anchor = t0 + ((from - r0) / (r1 - r0)) * (t1 - t0)
  const span = (t1 - t0) / factor
  const n0 = anchor - ((to - r0) / (r1 - r0)) * span
  return [back(a, n0), back(a, n0 + span)]
}

/** How much of the axis a domain spans, in the axis's linear space (log10 units on a log axis). */
export const axisSpan = (a: AxisInfo | undefined, d: [number, number]): number => (a?.scale === 'log' ? Math.log10(d[1]) - Math.log10(d[0]) : d[1] - d[0])

const out = (a: AxisInfo, v: number): number | string => (a.kind === 'time' ? new Date(v).toISOString() : v)

/** A data range or category list on one axis, as reported to the host. */
export function reportAxis(a: AxisInfo, v: [number, number] | string[]): AxisRange | AxisPick {
  const f = a.field !== undefined ? { field: a.field } : {}
  if (a.kind === 'band') return { ...f, oneOf: [...(v as string[])] }
  const r = v as [number, number]
  return { ...f, range: [out(a, lo(r)), out(a, hi(r))] as [number, number] | [string, string] }
}

/** The selection for a brush. */
export function selectionOf(axes: SceneAxes, b: Brush): BrushSelection {
  const sel: BrushSelection = { filters: [] }
  for (const k of ['x', 'y'] as const) {
    const v = b[k]
    if (!v) continue
    const r = reportAxis(axes[k], v)
    sel[k] = r
    if (r.field === undefined) continue
    sel.filters.push('oneOf' in r ? { field: r.field, oneOf: r.oneOf } : { field: r.field, range: r.range })
  }
  return sel
}

/** A brush from a rectangle of pixels (clamped to the plot). Null when it covers nothing. */
export function brushFromPixels(axes: SceneAxes, mode: 'x' | 'xy', x0: number, x1: number, y0: number, y1: number): Brush | null {
  const b: Brush = {}
  const axis = (a: AxisInfo, p0: number, p1: number): [number, number] | string[] | null => {
    if (a.kind === 'band') {
      const c = bandsBetween(a, p0, p1)
      return c.length ? c : null
    }
    const v0 = invert(a, p0), v1 = invert(a, p1)
    return [Math.min(v0, v1), Math.max(v0, v1)]
  }
  const x = axis(axes.x, x0, x1)
  if (!x) return null
  b.x = x
  if (mode === 'xy') {
    const y = axis(axes.y, y0, y1)
    if (!y) return null
    b.y = y
  }
  return b
}

/** Where a brush sits on screen now (scene pixels), or null if the axes no longer show it. */
export function brushRect(axes: SceneAxes, b: Brush): Rect | null {
  const p = axes.plot
  const span = (a: AxisInfo, v: [number, number] | string[] | undefined, full: [number, number]): [number, number] | null => {
    if (!v) return full
    if (a.kind === 'band') {
      const cats = a.domain as string[]
      const idx = (v as string[]).map(c => cats.indexOf(c)).filter(i => i >= 0)
      if (!idx.length) return null
      const step = (a.range[1] - a.range[0]) / Math.max(1, cats.length)
      const s0 = a.range[0] + step * Math.min(...idx), s1 = a.range[0] + step * (Math.max(...idx) + 1)
      return [Math.min(s0, s1), Math.max(s0, s1)]
    }
    if (Array.isArray(v) && typeof v[0] === 'string') return null
    const r = v as [number, number]
    const a0 = pixelOf(a, r[0]), a1 = pixelOf(a, r[1])
    return [Math.min(a0, a1), Math.max(a0, a1)]
  }
  const sx = span(axes.x, b.x, [p.x, p.x + p.w])
  const sy = span(axes.y, b.y, [p.y, p.y + p.h])
  if (!sx || !sy) return null
  const x0 = Math.max(p.x, sx[0]), x1 = Math.min(p.x + p.w, sx[1])
  const y0 = Math.max(p.y, sy[0]), y1 = Math.min(p.y + p.h, sy[1])
  if (x1 <= x0 || y1 <= y0) return { x: Math.min(Math.max(sx[0], p.x), p.x + p.w), y: y0, w: 0, h: Math.max(0, y1 - y0) }
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }
}

/** `[a, b]` of numbers or ISO date strings to numbers (null when unreadable). */
export function readRange(v: unknown): [number, number] | null {
  if (!Array.isArray(v) || v.length !== 2) return null
  const n = v.map(x => (typeof x === 'number' ? x : typeof x === 'string' ? Date.parse(x) : NaN))
  return n.every(Number.isFinite) && n[0] !== n[1] ? [Math.min(n[0], n[1]), Math.max(n[0], n[1])] : null
}
