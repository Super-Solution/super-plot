// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 SUPER SOLUTION LABS INC
import type { Component } from 'svelte'
import type { MountPlotProps, SuperPlot as Plot } from '@supersolutions/super-plot-web/base'

export type SuperPlotProps = MountPlotProps & {
  class?: string
  style?: string
  /** `bind:plot` gives you the chart itself (`toSvg()`, `toPng()`, `highlight()`); `null` until mounted. */
  plot?: Plot | null
}

declare const SuperPlot: Component<SuperPlotProps, {}, 'plot'>
export default SuperPlot
