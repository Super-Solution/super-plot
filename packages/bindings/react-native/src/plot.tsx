// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 SUPER SOLUTION LABS INC
import { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react'
import { AccessibilityInfo, Pressable, StyleSheet, Text, View, useColorScheme, useWindowDimensions, type StyleProp, type ViewStyle } from 'react-native'
import { GestureDetector } from 'react-native-gesture-handler'
import type { Path } from 'react-native-svg'
import {
  brushRect, createTheme, fillString, invert, matchMarks, plotTable, resolveRef, resolveStrings, resolveTheme,
  selectionOf, zoomDomain, type Brush, type BrushSelection, type CardRef, type CardRefResult, type HitIndex,
  type Issue, type Mark, type RenderOptions, type Scene, type Tip, type UiStrings, type View as AxisView, type ZoomRange
} from '@supersolutions/super-plot-core/base'
import {
  canToggleSeries, clampView, compileNativePlot, nativeDimension, readNativeBrush, readNativeZoom,
  viewerRanges, zoomReport, type Point
} from './plot-model.js'
import { SceneView, nativeColor } from './scene-view.js'
import { usePlotGestures } from './use-plot-gestures.js'

export interface SelectEvent { datum: unknown; series?: string; tip?: Tip }
export interface RenderEvent { renderer: 'svg'; ms: number; scene: Scene }

export interface SuperPlotProps extends Omit<RenderOptions, 'hidden' | 'view' | 'prefersDark'> {
  spec: unknown
  style?: StyleProp<ViewStyle>
  accessibilityLabel?: string
  interactive?: boolean
  tooltip?: boolean
  dataTable?: boolean | 'visible'
  drill?: boolean
  hidden?: readonly string[]
  onSelect?: (event: SelectEvent) => void
  onHover?: (event: SelectEvent | null) => void
  onIssues?: (issues: Issue[]) => void
  onRender?: (event: RenderEvent) => void
  onHiddenChange?: (series: string[]) => void
  onZoom?: (range: ZoomRange | null) => void
  onBrush?: (selection: BrushSelection | null) => void
  onDrill?: (path: string[]) => void
}

export interface SuperPlotHandle {
  getScene(): Scene | null
  getZoom(): ZoomRange | null
  setZoom(view: { x?: unknown; y?: unknown } | null): void
  getBrush(): BrushSelection | null
  setBrush(brush: { x?: unknown; y?: unknown } | null): void
  highlight(ref: CardRef | string | null): CardRefResult
  reveal(ref: CardRef | string): CardRefResult
}

const emptyHidden: readonly string[] = []
const axisKeys = ['x', 'y'] as const
const eventOf = (mark: Mark): SelectEvent => ({ datum: mark.datum, series: mark.series, tip: mark.tip })
const chinese = (locale?: string) => /^zh(?:[-_]|$)/i.test(locale ?? '')

const zhTW: Partial<UiStrings> = {
  other: '其他', total: '合計', noData: '無資料', noPositive: '沒有可顯示的正值',
  legendToggle: '{label}：切換數列', assistantNote: '助理標註',
  count: '筆數', density: '密度', share: '占比', min: '最小值', max: '最大值', mean: '平均值', median: '中位數',
  toolTableName: '圖表資料', toolResetName: '重設縮放', mapZoomIn: '放大', mapZoomOut: '縮小',
  chartUnavailable: '無法顯示這張圖表', tableFirstRows: '{caption}：顯示前 {n} 筆，共 {total} 筆'
}

function labels(locale: string | undefined) {
  return chinese(locale)
    ? { brush: '選取範圍', clear: '清除選取', dismiss: '關閉詳細資料', previous: '上一頁', next: '下一頁', up: '返回上一層',
        unsupported: '手機版目前無法顯示地圖或 3D 圖表。' }
    : { brush: 'Select range', clear: 'Clear selection', dismiss: 'Close details', previous: 'Previous', next: 'Next', up: 'Up one level',
        unsupported: 'Maps and 3D charts are currently unavailable on mobile.' }
}

function Action({ label, color, selected, disabled, onPress, children }: {
  label: string; color: string; selected?: boolean; disabled?: boolean; onPress: () => void; children?: string
}) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected, disabled }} disabled={disabled}
    onPress={onPress} style={({ pressed }) => [styles.action, { opacity: pressed ? 0.55 : 1, borderColor: color },
      selected !== undefined && { borderWidth: selected ? 2 : 1 }]}>
    <Text style={{ color, fontWeight: selected ? '700' : undefined }}>{children ?? label}</Text>
  </Pressable>
}

function DataTable({ spec, ink, muted, strings, language }: {
  spec: unknown; ink: string; muted: string; strings: UiStrings; language: ReturnType<typeof labels>
}) {
  const table = useMemo(() => plotTable(spec), [spec])
  const [page, setPage] = useState(0)
  if (!table) return null
  const perPage = 16
  const pages = Math.max(1, Math.ceil(table.rows.length / perPage))
  const current = Math.min(page, pages - 1)
  const rowNumber = current * perPage
  return <View style={styles.section} accessibilityLabel={strings.toolTableName}>
    <Text accessibilityRole="header" style={{ color: ink, fontWeight: '700' }}>
      {table.rows.length < table.total ? fillString(strings.tableFirstRows, { caption: table.caption, n: table.rows.length, total: table.total }) : table.caption}
    </Text>
    {table.rows.slice(rowNumber, rowNumber + perPage).map((row, index) => <View key={index} style={styles.row}>
      <Text style={{ color: muted }}>{rowNumber + index + 1}</Text>
      {table.columns.map(({ key }, column) => <Text key={key} selectable style={{ color: ink }}>{key}: {String(row[column] ?? '—')}</Text>)}
    </View>)}
    {pages > 1 && <View style={styles.controls}>
      {current > 0 && <Action label={language.previous} color={ink} onPress={() => setPage(current - 1)} />}
      <Text accessibilityLiveRegion="polite" style={{ color: muted }}>{current + 1} / {pages}</Text>
      {current + 1 < pages && <Action label={language.next} color={ink} onPress={() => setPage(current + 1)} />}
    </View>}
  </View>
}

type HitFactory = (scene: Scene) => HitIndex

export const SuperPlot = forwardRef<SuperPlotHandle, SuperPlotProps>(function SuperPlot({
  spec, width, height, theme, locale, timeZone, strings, measure, plugins, style, accessibilityLabel,
  interactive = true, tooltip = true, dataTable = false, drill, hidden: initiallyHidden = emptyHidden,
  onSelect, onHover, onIssues, onRender, onHiddenChange, onZoom, onBrush, onDrill
}, ref) {
  const system = useColorScheme()
  const { fontScale } = useWindowDimensions()
  const [measured, setMeasured] = useState(0)
  const [view, setView] = useState<AxisView | null>(null)
  const [brushInput, setBrush] = useState<Parameters<SuperPlotHandle['setBrush']>[0]>(null)
  const [brushing, setBrushing] = useState(false)
  const [tableOpen, setTableOpen] = useState(false)
  const [focus, setFocus] = useState<string[] | undefined>()
  const [picked, setPicked] = useState<{ scene: Scene; mark: Mark } | null>(null)
  const [reference, setReference] = useState<CardRef | string | null>(null)
  const [viewerHidden, setViewerHidden] = useState<ReadonlySet<string> | null>(null)
  const hidden = viewerHidden ?? initiallyHidden
  const paths = useRef(new Map<number, Path>())
  const hitFactory = useRef<HitFactory | undefined>(undefined)
  const cachedHit = useRef<{ scene: Scene; index: HitIndex } | undefined>(undefined)
  const latest = useRef({ onIssues, onRender })
  latest.current = { onIssues, onRender }

  const nativeTheme = useMemo(() => {
    const base = resolveTheme(theme, system === 'dark')
    return fontScale === 1 ? base : createTheme(base, { fontSize: base.fontSize * fontScale, titleSize: base.titleSize * fontScale })
  }, [fontScale, system, theme])
  const words = useMemo(() => ({ ...(chinese(locale) ? zhTW : undefined), ...strings }), [locale, strings])
  const ui = useMemo(() => resolveStrings(words, []), [words])
  const language = labels(locale)
  const explicitWidth = nativeDimension(width)
  const rawWidth = explicitWidth ?? nativeDimension(measured)
  const explicitHeight = nativeDimension(height)
  const ink = nativeColor(nativeTheme.colors.text, '#111113')
  const muted = nativeColor(nativeTheme.colors['text-muted'], ink)
  const accent = nativeColor(nativeTheme.colors.accent, ink)
  const activeSpec = useMemo(() => focus && spec !== null && typeof spec === 'object' && !Array.isArray(spec)
    ? { ...spec, focus } : spec, [focus, spec])
  const compileOptions = useMemo<RenderOptions>(() => ({
    width: rawWidth, height: explicitHeight, theme: nativeTheme, locale, timeZone, strings: words, measure, hidden, plugins
  }), [explicitHeight, hidden, locale, measure, nativeTheme, plugins, rawWidth, timeZone, words])
  const original = useMemo(() => {
    if (rawWidth === undefined) return null
    const at = performance.now()
    return { result: compileNativePlot(activeSpec, compileOptions), at }
  }, [activeSpec, compileOptions, rawWidth])
  const fullAxes = original?.result.ok ? original.result.scene.axes : undefined
  const activeView = useMemo(() => {
    const candidate = readNativeZoom(fullAxes, view)
    return fullAxes && candidate ? clampView(fullAxes, candidate, null) : null
  }, [fullAxes, view])
  const draw = useMemo(() => {
    if (!activeView) return original
    const at = performance.now()
    return { result: compileNativePlot(activeSpec, { ...compileOptions, view: activeView }), at }
  }, [activeSpec, activeView, compileOptions, original])
  const rendered = draw?.result
  const scene = rendered?.ok ? rendered.scene : undefined
  const axes = scene?.axes
  const brush = useMemo(() => readNativeBrush(axes, brushInput), [axes, brushInput])
  const visibleSeries = scene?.series.filter(series => !series.hidden).length ?? 0
  const sel = picked?.scene === scene ? picked?.mark : undefined

  useEffect(() => {
    if (!draw) return
    latest.current.onIssues?.(draw.result.issues)
    if (draw.result.ok) latest.current.onRender?.({ renderer: 'svg', ms: performance.now() - draw.at, scene: draw.result.scene })
  }, [draw])
  useEffect(() => {
    if (!interactive) return
    let cancelled = false
    void import('@supersolutions/super-plot-core/canvas').then(({ buildHitIndex }) => {
      if (!cancelled) hitFactory.current = buildHitIndex
    })
    return () => { cancelled = true }
  }, [interactive])

  const setPath = useCallback((index: number, path: Path | null) => {
    if (path) paths.current.set(index, path)
    else paths.current.delete(index)
  }, [])

  function updateView(candidate: AxisView | null, complete: boolean) {
    const next = fullAxes && candidate ? clampView(fullAxes, candidate, activeView) : null
    setView(next)
    setPicked(null)
    if (complete) onZoom?.(zoomReport(fullAxes, next))
  }
  function updateBrush(next: Brush | null, complete: boolean) {
    setBrush(next)
    setPicked(null)
    if (complete) onBrush?.(next && axes ? selectionOf(axes, next) : null)
  }
  function toggleSeries(key: string) {
    const series = scene?.series.find(item => item.key === key)
    if (!series || !canToggleSeries(series, visibleSeries)) return
    const next = new Set(hidden)
    if (next.has(key)) next.delete(key)
    else next.add(key)
    setViewerHidden(next)
    setPicked(null)
    onHiddenChange?.([...next])
  }
  function updateDrill(path: string[]) {
    setFocus(path)
    setPicked(null)
    onDrill?.(path)
  }
  function clearTip() {
    setPicked(null)
    onHover?.(null)
  }

  function inspect(point: Point, select: boolean) {
    if (!scene || !interactive || !hitFactory.current) return
    if (cachedHit.current?.scene !== scene) cachedHit.current = { scene, index: hitFactory.current(scene) }
    const index = cachedHit.current.index.at(point.x, point.y, (i, x, y) => {
      const path = paths.current.get(i)
      return path?.isPointInFill({ x, y }) === true || path?.isPointInStroke({ x, y }) === true
    })
    const mark = scene.marks[index]
    if (!mark) {
      clearTip()
      return
    }
    if (select && mark.legendKey !== undefined) {
      toggleSeries(mark.legendKey)
      return
    }
    if (select && drill !== false && mark.drill !== undefined) updateDrill(mark.drill)
    else setPicked({ scene, mark })
    const event = eventOf(mark)
    onHover?.(event)
    if (select && (mark.role === 'data' || mark.role === 'hit') && mark.datum !== undefined) onSelect?.(event)
  }

  function zoom(factor: number) {
    if (!axes) return
    const ranges = viewerRanges(axes)
    const next: AxisView = {}
    for (const key of axisKeys) {
      const range = ranges[key]
      const axis = axes[key]
      if (range) next[key] = zoomDomain(range, invert(axis, (axis.range[0] + axis.range[1]) / 2), factor, axis)
    }
    updateView(next, true)
  }

  function activateRef(value: CardRef | string | null, reveal: boolean): CardRefResult {
    if (value === null) {
      setReference(null)
      return { ok: true }
    }
    const resolved = resolveRef(spec, value, reveal ? undefined : { hidden })
    if (!resolved.ok) {
      if (!reveal) setReference(null)
      return { ok: false, code: resolved.code, reason: resolved.reason }
    }
    setReference(value)
    if (reveal) {
      const nextHidden = new Set(hidden)
      const changed = resolved.series.map(key => nextHidden.delete(key)).some(Boolean)
      if (changed) {
        setViewerHidden(nextHidden)
        onHiddenChange?.([...nextHidden])
      }
      if (activeView) updateView(null, true)
      if (focus?.length) updateDrill([])
      AccessibilityInfo.announceForAccessibility(resolved.label)
    }
    return { ok: true, label: resolved.label }
  }

  useImperativeHandle(ref, (): SuperPlotHandle => ({
    getScene: () => scene ?? null,
    getZoom: () => zoomReport(axes, activeView),
    setZoom: range => updateView(readNativeZoom(fullAxes, range), false),
    getBrush: () => axes && brush ? selectionOf(axes, brush) : null,
    setBrush: range => {
      setBrush(axes ? readNativeBrush(axes, range) : range)
      setPicked(null)
    },
    highlight: value => activateRef(value, false),
    reveal: value => activateRef(value, true)
  }))

  const match = useMemo(() => {
    if (!scene || reference === null) return undefined
    const resolved = resolveRef(spec, reference, { hidden })
    return resolved.ok ? matchMarks(scene, resolved) : undefined
  }, [hidden, reference, scene, spec])
  const guide = axes && brush ? brushRect(axes, brush) : null
  const gesture = usePlotGestures({
    axes, brushing, interactive: interactive && !!scene,
    toScene: (x, y) => scene && rawWidth !== undefined ? { x: x * scene.width / rawWidth, y } : { x, y },
    inspect, setView: updateView, setBrush: updateBrush
  })
  const tip = tooltip && rendered?.ok && rendered.spec.tooltip !== false ? sel?.tip ?? (match && match.tip >= 0 ? scene?.marks[match.tip]?.tip : undefined) : undefined
  const legend = rendered?.ok && rendered.spec.legend !== 'none' && scene?.marks.some(mark => mark.legendKey !== undefined)
  const isUnsupported = rendered?.issues.some(issue => issue.code === 'native_unsupported_type')

  return <View style={[styles.root, explicitWidth !== undefined && { width: explicitWidth }, style]} onLayout={event => {
    const next = event.nativeEvent.layout.width
    if (next > 0) setMeasured(previous => Math.abs(next - previous) >= 0.5 ? next : previous)
  }}>
    {scene && rawWidth !== undefined ? <>
      <GestureDetector gesture={gesture}>
        <View collapsable={false}>
          <SceneView scene={scene} width={rawWidth} height={scene.height} label={accessibilityLabel ?? `${scene.title}. ${scene.description}`}
            ink={ink} accent={accent} setPath={setPath} selected={sel} match={match} brush={guide} />
        </View>
      </GestureDetector>
      {tip && <View accessibilityLiveRegion="polite" style={[styles.section, { backgroundColor: nativeColor(nativeTheme.colors.surface, 'transparent') }]}>
        {tip.title ? <Text style={{ color: ink, fontWeight: '700' }}>{tip.title}</Text> : null}
        {tip.rows.map((row, index) => <Text key={index} style={{ color: ink }}>
          {row.label ? `${row.label}: ` : ''}{row.value}
        </Text>)}
        <Action label={language.dismiss} color={accent} onPress={() => { clearTip(); setReference(null) }} />
      </View>}
      <View style={styles.controls}>
        {interactive && axes?.zoom ? <>
          <Action label={ui.mapZoomIn} color={accent} onPress={() => zoom(1.6)}>+</Action>
          {activeView && <>
            <Action label={ui.mapZoomOut} color={accent} onPress={() => zoom(1 / 1.6)}>−</Action>
            <Action label={ui.toolResetName} color={accent} onPress={() => updateView(null, true)} />
          </>}
        </> : null}
        {interactive && axes?.brush && <Action label={language.brush} color={accent} selected={brushing} onPress={() => setBrushing(b => !b)} />}
        {interactive && brush && <Action label={language.clear} color={accent} onPress={() => updateBrush(null, true)} />}
        {interactive && !!focus?.length && <Action label={language.up} color={accent} onPress={() => updateDrill(focus.slice(0, -1))} />}
        {dataTable && dataTable !== 'visible' && <Action label={ui.toolTableName} color={accent} selected={tableOpen} onPress={() => setTableOpen(open => !open)} />}
      </View>
      {interactive && legend && <View style={styles.controls}>
        {scene.series.map(series => <Action key={series.key} label={fillString(ui.legendToggle, { label: series.label })}
          color={series.hidden ? muted : ink} selected={!series.hidden} disabled={!canToggleSeries(series, visibleSeries)}
          onPress={() => toggleSeries(series.key)}>
          {series.label}
        </Action>)}
      </View>}
      {dataTable && (tableOpen || dataTable === 'visible') && <DataTable spec={activeSpec} ink={ink} muted={muted} strings={ui} language={language} />}
    </> : rendered ? <View accessibilityRole="alert" style={styles.section}>
      <Text style={{ color: ink }}>{isUnsupported ? language.unsupported : ui.chartUnavailable}</Text>
      {accessibilityLabel && <Text style={{ color: muted }}>{accessibilityLabel}</Text>}
    </View> : null}
  </View>
})

const styles = StyleSheet.create({
  root: { width: '100%', gap: 4 },
  section: { padding: 8, gap: 6 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  controls: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 },
  action: { minWidth: 48, minHeight: 48, paddingHorizontal: 9, justifyContent: 'center', alignItems: 'center', borderRadius: 8 }
})
