// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 SUPER SOLUTION LABS INC
// What a framework component needs: hand it the current props and it applies only what changed.
import { SuperPlot, type SuperPlotOptions } from './plot.js'

/** The spec and every `SuperPlot` option, as one object. */
export interface MountPlotProps extends SuperPlotOptions {
  spec: unknown
}

export interface PlotMount {
  /** The chart itself: `toSvg()`, `toPng()`, `toCsv()`, `highlight()`, `reveal()`. */
  readonly plot: SuperPlot
  /** The props as they are now. A new `spec` object redraws; changed options are applied; callbacks are read when they fire. */
  update(props: MountPlotProps): void
  destroy(): void
}

const OPTIONS = [
  'theme', 'locale', 'width', 'height', 'animate', 'transition', 'tooltip', 'renderer', 'canvasAbove', 'webglAbove', 'interactive',
  'dataTable', 'sync', 'toolbar', 'navigator', 'drill', 'announce', 'printLight', 'timeZone', 'strings', 'refTarget'
] as const
/** Left alone while unset, so what the viewer did (legend, camera) is not reset. */
const WHEN_SET = ['plugins', 'hidden', 'camera'] as const
/** Written inline they are a new object every time: compared by value. */
const BY_VALUE: ReadonlySet<string> = new Set(['sync', 'toolbar', 'strings', 'transition', 'hidden'])

const signature = (props: MountPlotProps): unknown[] =>
  [...OPTIONS, ...WHEN_SET].map(key => BY_VALUE.has(key) ? JSON.stringify(props[key] ?? null) : props[key])

function patch (props: MountPlotProps): Partial<SuperPlotOptions> {
  const out: Record<string, unknown> = {}
  for (const key of OPTIONS) out[key] = props[key]
  for (const key of WHEN_SET) if (props[key]) out[key] = props[key]
  return out as Partial<SuperPlotOptions>
}

/** Mounts a `SuperPlot` that follows a component's props. The Vue, Svelte and Solid bindings are this and nothing else. */
export function mountPlot (host: HTMLElement, initial: MountPlotProps): PlotMount {
  let latest = { ...initial }
  const { spec, ...options } = latest
  const plot = new SuperPlot(host, spec, {
    ...options,
    onSelect: e => latest.onSelect?.(e),
    onIssues: i => latest.onIssues?.(i),
    onHiddenChange: h => latest.onHiddenChange?.(h),
    onCameraChange: c => latest.onCameraChange?.(c),
    onHover: e => latest.onHover?.(e),
    onRender: e => latest.onRender?.(e),
    onZoom: z => latest.onZoom?.(z),
    onBrush: b => latest.onBrush?.(b),
    onDrill: path => latest.onDrill?.(path),
    onRefChange: r => latest.onRefChange?.(r),
    tooltipFormat: (tip, e) => latest.tooltipFormat?.(tip, e) ?? null
  })
  let applied = latest.spec
  let seen = signature(latest)
  return {
    plot,
    update (props) {
      latest = { ...props }
      if (latest.spec !== applied) {
        applied = latest.spec
        plot.setSpec(applied)
      }
      const next = signature(latest)
      if (next.some((value, i) => !Object.is(value, seen[i]))) {
        seen = next
        plot.setOptions(patch(latest))
      }
    },
    destroy: () => plot.dispose()
  }
}
