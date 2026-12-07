// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 SUPER SOLUTION LABS INC
import {
  axisSpan, brushFromPixels, compilePlot, is3dType, isMapType, reportAxis,
  type AxisInfo, type AxisRange, type Brush, type CompileResult, type Rect, type RenderOptions, type SceneAxes,
  type View, type ZoomRange
} from '@supersolutions/super-plot-core/base'

export interface Point { x: number; y: number }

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
  const x = view.x && reportAxis(axes.x, view.x) as AxisRange | undefined
  const y = view.y && reportAxis(axes.y, view.y) as AxisRange | undefined
  return x || y ? { ...(x && { x }), ...(y && { y }) } : null
}

export const inPlot = (point: Point, plot: Rect) => (
  point.x >= plot.x && point.x <= plot.x + plot.w && point.y >= plot.y && point.y <= plot.y + plot.h
)

export function nativeBrush(axes: SceneAxes, start: Point, end: Point): Brush | null {
  if (!axes.brush) return null
  const { plot } = axes
  const cap = (value: number, min: number, size: number) => Math.max(min, Math.min(min + size, value))
  return brushFromPixels(axes, axes.brush, cap(start.x, plot.x, plot.w), cap(end.x, plot.x, plot.w),
    cap(start.y, plot.y, plot.h), cap(end.y, plot.y, plot.h))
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
