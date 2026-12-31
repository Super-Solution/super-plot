// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 SUPER SOLUTION LABS INC
import { createEffect, onCleanup } from 'solid-js'
import { mountPlot, type MountPlotProps, type PlotMount, type SuperPlot as Plot } from '@supersolutions/super-plot-web/base'

export type { BrushSelection, DrawTarget, MountPlotProps, RenderEvent, SelectEvent, SonifyController, SonifyOptions, SuperPlotOptions, SyncOptions, TipContent, ToolbarItem, TransitionOptions, ZoomRange } from '@supersolutions/super-plot-web/base'

export type SuperPlotProps = MountPlotProps & {
  class?: string
  /** CSS text, or properties by their CSS names: `{ height: '320px' }`. */
  style?: string | Record<string, string>
  /** Called with the chart once it is mounted, and with `null` when it goes. */
  ref?: (plot: Plot | null) => void
}

/**
 * `<SuperPlot spec={spec()} />`: a thin binding over the web mount. A new `spec` object redraws (pass
 * `snapshot(store)` for a store). It draws in the browser only.
 */
export function SuperPlot (props: SuperPlotProps): HTMLElement | null {
  if (typeof document === 'undefined') return null
  const host = document.createElement('div')
  let handle: PlotMount | undefined
  let given: SuperPlotProps['ref']
  let styled: string[] = []

  createEffect(
    // Every prop is read here, so a change to any of them is seen.
    () => ({ ...props }),
    ({ ref, class: name, style, ...rest }) => {
      host.className = name ?? ''
      for (const key of styled) host.style.removeProperty(key)
      styled = []
      if (typeof style === 'string') host.style.cssText = style
      else for (const [key, value] of Object.entries(style ?? {})) { host.style.setProperty(key, value); styled.push(key) }
      given = ref
      if (handle !== undefined) handle.update(rest)
      else { handle = mountPlot(host, rest); ref?.(handle.plot) }
    }
  )
  onCleanup(() => {
    handle?.destroy()
    given?.(null)
  })
  return host
}
