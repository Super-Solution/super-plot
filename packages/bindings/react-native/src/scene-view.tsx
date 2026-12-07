// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 SUPER SOLUTION LABS INC
import { cloneElement, memo, useId, useMemo, type ReactNode } from 'react'
import Svg, { Circle, ClipPath, Defs, G, Line, LinearGradient, Path, Pattern, Rect, Stop, Text } from 'react-native-svg'
import {
  isSafeColor, PATTERN_OPACITY, PATTERN_SIZE, patternAt, resolveVars, roundedRectPath,
  type Mark, type MarkMatch, type Rect as Bounds, type Scene
} from '@supersolutions/super-plot-core/base'

/** The scene uses CSS tokens. Native paint takes their value and never an external resource. */
export function nativeColor(value: string | undefined, fallback = 'none'): string {
  if (value === undefined) return fallback
  const paint = resolveVars(value)
  return isSafeColor(paint) ? paint : fallback
}

type PathRef = (index: number, path: Path | null) => void
type Paint = { fill?: string; stroke?: string; strokeWidth?: number; opacity?: number }

function shape(mark: Mark, clipPath: string | undefined, paint?: Paint, pathRef?: (path: Path | null) => void) {
  const fill = mark.type === 'line' ? undefined : nativeColor(mark.fill, 'none')
  const stroke = mark.type === 'text' ? undefined : nativeColor(mark.stroke)
  const props = {
    clipPath, fill, stroke, opacity: mark.opacity,
    strokeWidth: mark.type === 'text' ? undefined : mark.strokeWidth,
    ...paint
  }
  switch (mark.type) {
    case 'rect':
      return Array.isArray(mark.r)
        ? <Path d={roundedRectPath(mark.x, mark.y, mark.w, mark.h, mark.r)} {...props} />
        : <Rect x={mark.x} y={mark.y} width={Math.max(0, mark.w)} height={Math.max(0, mark.h)} rx={mark.r} {...props} />
    case 'circle':
      return <Circle cx={mark.cx} cy={mark.cy} r={mark.r} {...props} />
    case 'path':
      return <Path ref={pathRef} d={mark.d} fillRule={mark.rule} strokeDasharray={mark.dash} strokeLinecap="round" strokeLinejoin="round" {...props} />
    case 'line':
      return <Line x1={mark.x1} y1={mark.y1} x2={mark.x2} y2={mark.y2} strokeDasharray={mark.dash} {...props} />
    case 'text': {
      const baseline = mark.baseline === 'middle' ? 0.35 : mark.baseline === 'hanging' ? 0.8 : 0
      return <Text x={mark.x} y={mark.y} dy={baseline * mark.size} fontSize={mark.size} fontWeight={mark.weight}
        textAnchor={mark.anchor} rotation={mark.rotate} originX={mark.x} originY={mark.y} {...props}>
        {mark.text}
      </Text>
    }
  }
}

function clipOf(mark: Mark, prefix: string) {
  return mark.clip === undefined ? undefined : `url(#${prefix}-clip-${mark.clip})`
}

function outline(mark: Mark, background: string, ink: string, prefix: string, key: string) {
  const paint = { fill: 'none', stroke: ink, strokeWidth: 2, opacity: 1 }
  if (mark.type === 'circle') return <Circle key={key} cx={mark.cx} cy={mark.cy} r={mark.r + 2} {...paint} />
  if (mark.type === 'text') return null
  const clip = clipOf(mark, prefix)
  return <G key={key}>
    {shape(mark, clip, { ...paint, stroke: background, strokeWidth: 5 })}
    {shape(mark, clip, paint)}
  </G>
}

type SceneViewProps = {
  scene: Scene
  width: number
  height: number
  label: string
  ink: string
  accent: string
  setPath: PathRef
  selected: Mark | undefined
  match: MarkMatch | undefined
  brush: Bounds | null
}

const SceneMarks = memo(function SceneMarks({ scene, prefix, setPath }: { scene: Scene; prefix: string; setPath: PathRef }) {
  const patterns = new Set<number>()
  const gradients: ReactNode[] = []
  const background = nativeColor(scene.background, 'transparent')
  const children: ReactNode[] = []
  scene.marks.forEach((mark, index) => {
    if (mark.role === 'hit') return
    const clipPath = clipOf(mark, prefix)
    let paint: Paint | undefined
    if (mark.type === 'path' && mark.fade && mark.fill) {
      const id = `${prefix}-fade-${index}`
      const fill = nativeColor(mark.fill)
      gradients.push(<LinearGradient key={id} id={id} gradientUnits="userSpaceOnUse" x1={0} y1={mark.fade.y0} x2={0} y2={mark.fade.y1}>
        <Stop offset={0} stopColor={fill} stopOpacity={mark.opacity ?? 1} />
        <Stop offset={1} stopColor={fill} stopOpacity={0} />
      </LinearGradient>)
      paint = { fill: `url(#${id})`, opacity: 1 }
    }
    const interactivePath = mark.type === 'path' && (mark.tip !== undefined || mark.drill !== undefined)
    children.push(cloneElement(shape(mark, clipPath, paint, interactivePath ? path => setPath(index, path) : undefined), { key: index }))
    if (mark.pattern !== undefined && (mark.type === 'rect' || mark.type === 'path')) {
      patterns.add(mark.pattern)
      children.push(cloneElement(shape(mark, clipPath, {
        fill: `url(#${prefix}-pattern-${mark.pattern})`, stroke: 'none', opacity: (mark.opacity ?? 1) * PATTERN_OPACITY
      }), { key: `pattern-${index}` }))
    }
  })
  return <>
    <Defs>
      {Object.entries(scene.clips ?? {}).map(([key, d]) => <ClipPath key={key} id={`${prefix}-clip-${key}`}><Path d={d} /></ClipPath>)}
      {[...patterns].map(index => {
        const id = `${prefix}-pattern-${index}`
        const tile = patternAt(index)
        return <Pattern key={id} id={id} width={PATTERN_SIZE} height={PATTERN_SIZE} patternUnits="userSpaceOnUse">
          {tile.lines && <Path d={tile.lines} stroke={background} strokeWidth={tile.width ?? 1} fill="none" />}
          {(tile.dots ?? []).map(([cx, cy], dot) => <Circle key={dot} cx={cx} cy={cy} r={tile.r ?? 1} fill={background} />)}
        </Pattern>
      })}
      {gradients}
    </Defs>
    <Rect x={0} y={0} width={scene.width} height={scene.height} fill={background} />
    {children}
  </>
})

export function SceneView({ scene, width, height, label, ink, accent, selected, match, brush, setPath }: SceneViewProps) {
  const id = useId()
  const prefix = id.replace(/[^\w-]/g, '_')
  const background = nativeColor(scene.background, 'transparent')
  const references = useMemo(() => match?.marks.slice(0, 2_000).map(i =>
    outline(scene.marks[i], background, accent, prefix, `ref-${i}`)
  ), [accent, background, match, prefix, scene])
  return <Svg width={width} height={height} viewBox={`0 0 ${scene.width} ${scene.height}`} preserveAspectRatio="none"
    pointerEvents="none" accessible color={ink} accessibilityRole="image" accessibilityLabel={label}>
    <SceneMarks scene={scene} prefix={prefix} setPath={setPath} />
    {brush && <Rect x={brush.x} y={brush.y} width={brush.w} height={brush.h} fill={accent} fillOpacity={0.14}
      stroke={accent} strokeWidth={1} strokeDasharray="4 3" />}
    {references}
    {match?.rings.slice(0, 2_000).map((point, i) => <Circle key={i} cx={point.x} cy={point.y} r={6} stroke={accent} strokeWidth={2} fill="none" />)}
    {selected?.guide ? <G>
      <Line {...selected.guide} stroke={ink} strokeWidth={1} strokeDasharray="4 3" />
      {selected.focus?.map((point, i) => <Circle key={i} cx={point.x} cy={point.y} r={5} fill={nativeColor(point.color, ink)}
        stroke={background} strokeWidth={2} />)}
    </G> : selected && outline(selected, background, ink, prefix, 'selected')}
  </Svg>
}
