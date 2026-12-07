// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 SUPER SOLUTION LABS INC
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { compilePlot, registerCharts, selectionOf, type SceneAxes } from '@supersolutions/super-plot-core/base'
import { basicCharts } from '@supersolutions/super-plot-core/charts/basic'
import { businessCharts } from '@supersolutions/super-plot-core/charts/business'
import { hierarchyCharts } from '@supersolutions/super-plot-core/charts/hierarchy'
import { statsCharts } from '@supersolutions/super-plot-core/charts/stats'
import { textCharts } from '@supersolutions/super-plot-core/charts/text'
import {
  canToggleSeries, clampView, compileNativePlot, nativeBrush, nativeDimension, nativePinch,
  readNativeBrush, readNativeZoom, viewerRanges, zoomReport
} from '../../packages/bindings/react-native/src/plot-model.js'
import { validatePlotCard } from '../../packages/bindings/react-native/src/card-envelope.js'

const nativeCharts = [...basicCharts, ...businessCharts, ...statsCharts, ...hierarchyCharts, ...textCharts]
registerCharts(nativeCharts)

const timeStart = Date.parse('2026-12-01T00:00:00Z')
const timeEnd = Date.parse('2026-12-11T00:00:00Z')
const axes: SceneAxes = {
  plot: { x: 0, y: 0, w: 100, h: 100 },
  x: { kind: 'time', field: 'date', domain: [timeStart, timeEnd], range: [0, 100] },
  y: { kind: 'linear', scale: 'log', field: 'value', domain: [1, 1000], range: [100, 0] },
  zoom: 'xy',
  brush: 'xy'
}

describe('native plot core interop', () => {
  it.each(nativeCharts)('compiles the same $name scene as core', chart => {
    const settings = { width: 390, height: 230, theme: 'dark' as const }
    const native = compileNativePlot(chart.example, settings)
    expect(native.ok).toBe(true)
    expect(native).toEqual(compilePlot(chart.example, settings))
  })

  it.each(['choropleth', 'bubble-map', 'column-map', 'flow-map', 'scatter3d', 'surface'])('exposes a useful issue for %s', type => {
    expect(compileNativePlot({ type }, {})).toMatchObject({
      ok: false, issues: [{ severity: 'error', path: 'type', code: 'native_unsupported_type' }]
    })
  })

  it('preserves a core validation issue for malformed 2D input', () => {
    const invalid = { type: 'bar', data: [] }
    expect(compileNativePlot(invalid, {})).toEqual(compilePlot(invalid))
    expect(compileNativePlot(invalid, {}).ok).toBe(false)
  })

  it('bounds dimensions passed to the native layout', () => {
    for (const invalid of [undefined, NaN, Infinity, -Infinity, 0, -20]) {
      expect(nativeDimension(invalid)).toBeUndefined()
    }
    expect(nativeDimension(391.5)).toBe(391.5)
    expect(nativeDimension(16_000)).toBe(4000)
  })

  it('clamps brush points and emits interoperable filters on time and log axes', () => {
    const brushed = nativeBrush(axes, { x: -40, y: 220 }, { x: 50, y: 0 })
    expect(brushed?.x).toEqual([timeStart, Date.parse('2026-12-06T00:00:00Z')])
    expect(brushed?.y).toEqual([1, 1000])
    expect(selectionOf(axes, brushed!)).toEqual({
      x: { field: 'date', range: ['2026-12-01T00:00:00.000Z', '2026-12-06T00:00:00.000Z'] },
      y: { field: 'value', range: [1, 1000] },
      filters: [
        { field: 'date', range: ['2026-12-01T00:00:00.000Z', '2026-12-06T00:00:00.000Z'] },
        { field: 'value', range: [1, 1000] }
      ]
    })
  })

  it('keeps logarithmic pan ranges positive and drops a range at full zoom', () => {
    const clamped = clampView(axes, { x: [timeStart, timeEnd], y: [1000, 10_000] }, null)
    expect(clamped?.x).toBeUndefined()
    expect(clamped?.y?.[0]).toBeCloseTo(100)
    expect(clamped?.y?.[1]).toBeCloseTo(1000)
    expect(zoomReport(axes, clamped)?.y?.field).toBe('value')
    expect(clampView(axes, { x: [timeStart, timeEnd], y: [1, 1000] }, clamped)).toBeNull()
  })

  it('uses two-finger pinch coordinates and ignores the remaining finger on release', () => {
    const motion = { axes, point: { x: 25, y: 50 }, view: viewerRanges(axes) }
    const view = nativePinch(motion, { x: 50, y: 50 }, 2, 2)
    expect(view?.x).toEqual([timeStart, timeStart + (timeEnd - timeStart) / 2])
    expect(view?.y?.[0]).toBeCloseTo(10 ** 0.75)
    expect(view?.y?.[1]).toBeCloseTo(10 ** 2.25)
    expect(nativePinch(motion, { x: 90, y: 55 }, 2, 1)).toBeNull()
  })

  it('ignores invalid epochs and non-positive log ranges from the public handle', () => {
    const badRange = { x: [1e20, 2e20], y: [0, 10] }
    expect(readNativeBrush(axes, badRange)).toBeNull()
    expect(readNativeZoom(axes, badRange)).toBeNull()
    const incomplete = new Array<number>(2)
    incomplete[1] = 10
    expect(readNativeBrush(axes, { y: incomplete })).toBeNull()
    expect(zoomReport(axes, { x: [1e20, 2e20], y: [2, 10] })).toEqual({
      y: { field: 'value', range: [2, 10] }
    })
    const brush = readNativeBrush(axes, { x: ['2026-12-11', '2026-12-01'], y: [0, 10] })
    expect(brush?.x).toEqual([timeStart, timeEnd])
    expect(selectionOf(axes, brush!).filters).toEqual([{
      field: 'date', range: ['2026-12-01T00:00:00.000Z', '2026-12-11T00:00:00.000Z']
    }])
  })

  it('accepts only current categories and clears empty drag selections', () => {
    const categoryAxes: SceneAxes = { ...axes, x: { kind: 'band', field: 'label', domain: ['A', 'B'], range: [0, 100] } }
    expect(readNativeBrush(categoryAxes, { x: ['B', 'missing', 'A', 'B'] })?.x).toEqual(['A', 'B'])
    expect(readNativeBrush(categoryAxes, { x: [0, 100] })).toBeNull()
    expect(readNativeBrush(categoryAxes, { x: ['missing'] })).toBeNull()
    expect(nativeBrush(axes, { x: 20, y: 25 }, { x: NaN, y: 75 })).toBeNull()
    expect(nativeBrush(axes, { x: 20, y: 25 }, { x: 40, y: 25 })).toBeNull()
  })

  it('keeps a visible series when toggling the native legend', () => {
    const visible = { key: 'sales', label: 'Sales', color: '#442266', hidden: false }
    expect(canToggleSeries(visible, 2)).toBe(true)
    expect(canToggleSeries(visible, 1)).toBe(false)
    expect(canToggleSeries({ ...visible, hidden: true }, 1)).toBe(true)
  })
})

describe('native plot card envelope', () => {
  it('accepts and refuses the same envelopes as the Protocol fixtures', () => {
    const { plot_card } = JSON.parse(readFileSync(new URL('../plugin/plot-card.cases.json', import.meta.url), 'utf8')) as {
      plot_card: { value: unknown; expect: { ok: boolean } }[]
    }
    for (const fixture of plot_card) expect(validatePlotCard(fixture.value).ok).toBe(fixture.expect.ok)
  })

  it('keeps chart validation with the renderer', () => {
    expect(validatePlotCard({ kind: 'super.plot', alt: 'Annual sales', spec: { type: 'unknown' } })).toEqual({ ok: true })
  })

  it.each([
    { kind: 'super.plot', spec: {} },
    { kind: 'super.plot', spec: {}, alt: ' ', title: 'Annual sales' },
    { kind: 'super.plot', spec: [], alt: 'Annual sales' },
    { kind: 'super.plot', spec: {}, alt: 'Annual sales', height: Infinity },
    { kind: 'super.plot', spec: {}, alt: 'Annual sales', id: 'a'.repeat(129) }
  ])('refuses an invalid wire envelope', value => {
    expect(validatePlotCard(value).ok).toBe(false)
  })
})
