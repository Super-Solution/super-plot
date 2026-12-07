// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 SUPER SOLUTION LABS INC
import { registerCharts, registerTransforms } from '@supersolutions/super-plot-core/base'
import { basicCharts } from '@supersolutions/super-plot-core/charts/basic'
import { businessCharts } from '@supersolutions/super-plot-core/charts/business'
import { hierarchyCharts } from '@supersolutions/super-plot-core/charts/hierarchy'
import { statsCharts } from '@supersolutions/super-plot-core/charts/stats'
import { textCharts } from '@supersolutions/super-plot-core/charts/text'
import { allTransforms } from '@supersolutions/super-plot-core/transforms'

registerCharts([...basicCharts, ...businessCharts, ...statsCharts, ...hierarchyCharts, ...textCharts])
registerTransforms(allTransforms)

export { SuperPlot, type SuperPlotProps, type SuperPlotHandle, type SelectEvent, type RenderEvent } from './plot.js'
export type { AxisPick, AxisRange, BrushSelection, CardRef, CardRefResult, Issue, ZoomRange } from '@supersolutions/super-plot-core/base'
