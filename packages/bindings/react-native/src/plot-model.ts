// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 SUPER SOLUTION LABS INC
import {
  axisSpan, brushFromPixels, compilePlot, is3dType, isMapType, pinchDomain, readRange, reportAxis,
  type AxisInfo, type AxisRange, type Brush, type CompileResult, type Rect, type RenderOptions, type SceneAxes,
  type SeriesInfo, type View, type ZoomRange
} from '@supersolutions/super-plot-core/base'

export interface Point { x: number; y: number }
export interface PlotMotion { axes: SceneAxes; point: Point; view: View }
type AxisInput = { x?: unknown; y?: unknown } | null

export function nativeDimension(value: number | undefined): number | undefined {
  return value !== undefined && Number.isFinite(value) && value > 0 ? Math.min(value, 4000) : undefined
}

export function canToggleSeries(series: SeriesInfo, visibleCount: number): boolean {
  return series.hidden || visibleCount > 1
}

export function compileNativePlot(spec: unknown, options: RenderOptions): CompileResult {
  const type = typeof spec === 'object' && spec !== null && 'type' in spec ? spec.type : undefined
  if (typeof type === 'string' && (isMapType(type) || is3dType(type))) {
    return { ok: false, issues: [{
      severity: 'error', code: 'native_unsupported_type', path: 'type',
      message: 'Maps and three-dimensional charts require a different rendering surface.'
    }] }
  }
  return compilePlot(spec, options)
}

export function viewerRanges(axes: SceneAxes): View {
  const ranges: View = {}
  if (axes.zoom && axes.x.kind !== 'band') ranges.x = axes.x.domain as [number, number]
  if (axes.zoom === 'xy' && axes.y.kind !== 'band') ranges.y = axes.y.domain as [number, number]
  return ranges
}

export function zoomReport(axes: SceneAxes | undefined, view: View | null): ZoomRange | null {
  if (!axes || !view) return null
  const safe = readNativeZoom(axes, view)
  const x = safe?.x && reportAxis(axes.x, safe.x) as AxisRange
  const y = safe?.y && reportAxis(axes.y, safe.y) as AxisRange
  return x || y ? { ...(x && { x }), ...(y && { y }) } : null
}

function readAxisRange(axis: AxisInfo, value: unknown): [number, number] | undefined {
  if (axis.kind === 'band') return undefined
  if (axis.kind !== 'time' && (!Array.isArray(value) || value.some(item => typeof item !== 'number'))) return undefined
  const range = readRange(value)
  if (!range || !range.every(Number.isFinite) || (axis.scale === 'log' && range[0] <= 0)) return undefined
  // TimeClip rejects finite epochs outside the ECMAScript Date range when converting to ISO.
  if (axis.kind === 'time' && range.some(value => !Number.isFinite(new Date(value).getTime()))) return undefined
  return range
}

export function readNativeZoom(axes: SceneAxes | undefined, input: AxisInput): View | null {
  if (!axes?.zoom || !input) return null
  const x = readAxisRange(axes.x, input.x)
  const y = axes.zoom === 'xy' ? readAxisRange(axes.y, input.y) : undefined
  return x || y ? { x, y } : null
}

export function readNativeBrush(axes: SceneAxes | undefined, input: AxisInput): Brush | null {
  if (!axes || !input) return null
  function read(axis: AxisInfo, value: unknown) {
    if (axis.kind !== 'band') return readAxisRange(axis, value)
    if (!Array.isArray(value) || value.some(item => typeof item !== 'string')) return undefined
    const picked = new Set(value)
    const matches = (axis.domain as string[]).filter(item => picked.has(item))
    return matches.length ? matches : undefined
  }
  const x = read(axes.x, input.x)
  const y = read(axes.y, input.y)
  return x || y ? { x, y } : null
}

export const inPlot = (point: Point, plot: Rect) => (
  point.x >= plot.x && point.x <= plot.x + plot.w && point.y >= plot.y && point.y <= plot.y + plot.h
)

export function nativeBrush(axes: SceneAxes, start: Point, end: Point): Brush | null {
  if (!axes.brush || ![start.x, start.y, end.x, end.y].every(Number.isFinite)) return null
  const { plot } = axes
  const cap = (value: number, min: number, size: number) => Math.max(min, Math.min(min + size, value))
  const x0 = cap(start.x, plot.x, plot.w), x1 = cap(end.x, plot.x, plot.w)
  const y0 = cap(start.y, plot.y, plot.h), y1 = cap(end.y, plot.y, plot.h)
  if (x0 === x1 || (axes.brush === 'xy' && y0 === y1)) return null
  return readNativeBrush(axes, brushFromPixels(axes, axes.brush, x0, x1, y0, y1))
}

export function nativePinch(motion: PlotMotion, point: Point, factor: number, pointers: number): View | null {
  if (pointers < 2 || factor <= 0 || ![point.x, point.y, factor].every(Number.isFinite)) return null
  const view: View = {}
  for (const key of ['x', 'y'] as const) {
    const range = motion.view[key]
    if (range) view[key] = pinchDomain(motion.axes[key], range, motion.point[key], point[key], factor)
  }
  return view
}

const toLinear = (axis: AxisInfo, value: number) => axis.scale === 'log' ? Math.log10(value) : value
const fromLinear = (axis: AxisInfo, value: number) => axis.scale === 'log' ? 10 ** value : value

/** Keep each native zoom within the full plot, including log axes and date bounds. */
export function clampView(axes: SceneAxes, candidate: View, last: View | null): View | null {
  const home = viewerRanges(axes)
  const next: View = {}
  for (const key of ['x', 'y'] as const) {
    const bounds = home[key]
    const range = candidate[key]
    const axis = axes[key]
    if (!bounds || !range) continue
    const size = axisSpan(axis, bounds)
    const span = axisSpan(axis, range)
    if (!Number.isFinite(span) || span < size * 1e-6) return last
    if (span >= size * 0.999) continue
    const min = toLinear(axis, bounds[0])
    const max = toLinear(axis, bounds[1])
    const start = Math.max(min, Math.min(max - span, toLinear(axis, range[0])))
    next[key] = [fromLinear(axis, start), fromLinear(axis, start + span)]
  }
  return next.x || next.y ? next : null
}
