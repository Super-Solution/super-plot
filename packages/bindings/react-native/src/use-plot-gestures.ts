// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 SUPER SOLUTION LABS INC
import { useEffect, useRef } from 'react'
import { useCompetingGestures, useLongPressGesture, usePanGesture, usePinchGesture, useTapGesture } from 'react-native-gesture-handler'
import { panDomain, type Brush, type SceneAxes, type View } from '@supersolutions/super-plot-core/base'
import { inPlot, nativeBrush, nativePinch, viewerRanges, type PlotMotion, type Point } from './plot-model.js'

interface Options {
  axes: SceneAxes | undefined
  interactive: boolean
  brushing: boolean
  toScene: (x: number, y: number) => Point
  inspect: (point: Point, select: boolean) => void
  setView: (view: View, complete: boolean) => void
  setBrush: (brush: Brush | null, complete: boolean) => void
}

const axisKeys = ['x', 'y'] as const

export function usePlotGestures(options: Options) {
  const panStart = useRef<PlotMotion | null>(null)
  const pinchStart = useRef<(PlotMotion & { scale: number; lastView: View | null }) | null>(null)
  const holding = useRef(false)
  const pendingFrame = useRef<number | null>(null)
  const cancelFrame = () => {
    if (pendingFrame.current !== null) cancelAnimationFrame(pendingFrame.current)
    pendingFrame.current = null
  }
  useEffect(() => () => {
    if (pendingFrame.current !== null) cancelAnimationFrame(pendingFrame.current)
  }, [])
  const schedule = (apply: () => void, complete: boolean) => {
    cancelFrame()
    if (complete) apply()
    else pendingFrame.current = requestAnimationFrame(() => {
      pendingFrame.current = null
      apply()
    })
  }

  function start(x: number, y: number) {
    const { axes, toScene } = options
    const point = toScene(x, y)
    return axes && inPlot(point, axes.plot) ? { axes, point, view: viewerRanges(axes) } : null
  }

  const tap = useTapGesture({
    enabled: options.interactive,
    runOnJS: true,
    maxDuration: 300,
    onActivate: e => options.inspect(options.toScene(e.x, e.y), true)
  })
  const hold = useLongPressGesture({
    enabled: options.interactive,
    runOnJS: true,
    minDuration: 350,
    maxDistance: 16,
    onActivate: e => {
      holding.current = true
      options.inspect(options.toScene(e.x, e.y), false)
    },
    onTouchesMove: event => {
      const touch = event.allTouches[0]
      if (holding.current && touch) options.inspect(options.toScene(touch.x, touch.y), false)
    },
    onFinalize: () => { holding.current = false }
  })

  function updatePan(x: number, y: number, complete: boolean) {
    const motion = panStart.current
    if (!motion) return
    const p = options.toScene(x, y)
    const { axes, point, view } = motion
    if (options.brushing) {
      schedule(() => options.setBrush(nativeBrush(axes, point, p), complete), complete)
      return
    }
    const next: View = {}
    for (const key of axisKeys) if (view[key]) next[key] = panDomain(axes[key], view[key], p[key] - point[key])
    schedule(() => options.setView(next, complete), complete)
  }

  const pan = usePanGesture({
    enabled: options.interactive && !!(options.brushing ? options.axes?.brush : options.axes?.zoom),
    runOnJS: true,
    maxPointers: 1,
    activeOffsetX: [-8, 8],
    failOffsetY: options.brushing ? undefined : [-9, 9],
    onActivate: e => { panStart.current = start(e.x - e.translationX, e.y - e.translationY) },
    onUpdate: e => updatePan(e.x, e.y, false),
    onDeactivate: e => {
      if (e.canceled) cancelFrame()
      else updatePan(e.x, e.y, true)
      panStart.current = null
    }
  })

  function updatePinch(x: number, y: number, scale: number, pointers: number) {
    const motion = pinchStart.current
    if (!motion) return
    const next = nativePinch(motion, options.toScene(x, y), scale / motion.scale, pointers)
    if (!next) return
    motion.lastView = next
    schedule(() => options.setView(next, false), false)
  }

  const pinch = usePinchGesture({
    enabled: options.interactive && !!options.axes?.zoom,
    runOnJS: true,
    onActivate: e => {
      const motion = start(e.focalX, e.focalY)
      pinchStart.current = motion && { ...motion, scale: e.scale > 0 ? e.scale : 1, lastView: null }
    },
    onUpdate: e => updatePinch(e.focalX, e.focalY, e.scale, e.numberOfPointers),
    onDeactivate: e => {
      // Android reports the remaining finger as the focal point when the other finger leaves.
      const lastView = pinchStart.current?.lastView
      pinchStart.current = null
      cancelFrame()
      if (!e.canceled && lastView) options.setView(lastView, true)
    }
  })
  return useCompetingGestures(pinch, pan, hold, tap)
}
