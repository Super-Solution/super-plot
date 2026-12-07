// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 SUPER SOLUTION LABS INC
import { useEffect, useRef } from 'react'
import { useCompetingGestures, useLongPressGesture, usePanGesture, usePinchGesture, useTapGesture } from 'react-native-gesture-handler'
import { panDomain, pinchDomain, type Brush, type SceneAxes, type View } from '@supersolutions/super-plot-core/base'
import { inPlot, nativeBrush, viewerRanges, type Point } from './plot-model.js'

interface Options {
  axes: SceneAxes | undefined
  interactive: boolean
  brushing: boolean
  toScene: (x: number, y: number) => Point
  inspect: (point: Point, select: boolean) => void
  setView: (view: View, complete: boolean) => void
  setBrush: (brush: Brush | null, complete: boolean) => void
}

type Motion = { axes: SceneAxes; point: Point; view: View }
const axisKeys = ['x', 'y'] as const

export function usePlotGestures(options: Options) {
  const panStart = useRef<Motion | null>(null)
  const pinchStart = useRef<(Motion & { scale: number }) | null>(null)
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

  function updatePinch(x: number, y: number, scale: number, complete: boolean) {
    const motion = pinchStart.current
    if (!motion || scale <= 0) return
    const p = options.toScene(x, y)
    const next: View = {}
    for (const key of axisKeys) {
      if (motion.view[key]) {
        next[key] = pinchDomain(motion.axes[key], motion.view[key], motion.point[key], p[key], scale / motion.scale)
      }
    }
    schedule(() => options.setView(next, complete), complete)
  }

  const pinch = usePinchGesture({
    enabled: options.interactive && !!options.axes?.zoom,
    runOnJS: true,
    onActivate: e => {
      const motion = start(e.focalX, e.focalY)
      pinchStart.current = motion && { ...motion, scale: e.scale > 0 ? e.scale : 1 }
    },
    onUpdate: e => updatePinch(e.focalX, e.focalY, e.scale, false),
    onDeactivate: e => {
      if (e.canceled) cancelFrame()
      else updatePinch(e.focalX, e.focalY, e.scale, true)
      pinchStart.current = null
    }
  })
  return useCompetingGestures(pinch, pan, hold, tap)
}
