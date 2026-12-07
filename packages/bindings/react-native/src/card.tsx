// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 SUPER SOLUTION LABS INC
import { useEffect, useMemo, useRef } from 'react'
import { Text, View } from 'react-native'
import { createTheme, isSafeColor, type CardRef, type CardRefEvent, type CardRefResult, type Issue } from '@supersolutions/super-plot-core/base'
import { SuperPlot, type SuperPlotHandle } from './index.js'
import { PLOT_CARD_KIND, validatePlotCard, type PlotCardSpec } from './card-envelope.js'
import { nativeColor } from './scene-view.js'

export { PLOT_CARD_KIND, validatePlotCard, type PlotCardSpec } from './card-envelope.js'

export interface PlotCardRefHandle {
  ref(reference: CardRef | null, event: CardRefEvent): CardRefResult
}

/** Structurally compatible with Super Protocol's NativeCardProps while the new entry is in review. */
export interface PlotCardProps {
  spec: unknown
  context: {
    theme: 'light' | 'dark'
    placement?: 'inline' | 'panel' | 'document'
    locale?: string
    partial?: boolean
    hostTheme?: { mode: 'light' | 'dark'; tokens: Partial<Record<string, string>> }
  }
  registerRef?: (handle: PlotCardRefHandle | null) => void
  onIssues?: (issues: Issue[]) => void
}

export function SuperPlotCard({ spec, context, registerRef, onIssues }: PlotCardProps) {
  const ref = useRef<SuperPlotHandle>(null)
  const revealed = useRef(false)
  const hostTokens = context.hostTheme?.tokens
  const theme = useMemo(() => {
    const colors: Record<string, string> = {}
    for (const key of ['background', 'surface', 'border', 'text', 'text-muted', 'accent', 'positive', 'negative', 'warning', 'info']) {
      const value = hostTokens?.[key]
      if (value && isSafeColor(value) && !value.startsWith('var(')) colors[key] = value
    }
    return createTheme(context.theme, { colors })
  }, [context.theme, hostTokens])
  const accepted = validatePlotCard(spec).ok
  useEffect(() => {
    if (!accepted || !registerRef || context.partial) return
    registerRef({
      ref(value, event) {
        const plot = ref.current
        if (!plot?.getScene()) return { ok: false, code: 'card_not_ready', reason: 'The plot is not on screen yet.' }
        if (value === null || event === 'leave') {
          if (value !== null && revealed.current) return { ok: true }
          revealed.current = false
          return plot.highlight(null)
        }
        const result = event === 'activate' ? plot.reveal(value) : plot.highlight(value)
        revealed.current = event === 'activate' && result.ok
        return result
      },
    })
    return () => {
      revealed.current = false
      registerRef(null)
    }
  }, [accepted, context.partial, registerRef])

  const ink = nativeColor(theme.colors.text, '#111113')
  const zh = /^zh(?:[-_]|$)/i.test(context.locale ?? '')
  if (!accepted) {
    const alt = typeof spec === 'object' && spec !== null && 'alt' in spec && typeof spec.alt === 'string' ? spec.alt : undefined
    return <View accessibilityRole="alert" style={{ gap: 4 }}>
      <Text style={{ color: ink }}>{zh ? '無法顯示這張圖表' : "This chart can't be shown here."}</Text>
      {alt && <Text style={{ color: ink }}>{alt}</Text>}
    </View>
  }
  const card = spec as PlotCardSpec
  const compact = (context.placement ?? 'inline') === 'inline'
  const height = compact ? Math.min(240, card.height ?? 210) : card.height
  return <View style={{ gap: 4 }}>
    {card.title && <Text accessibilityRole="header" style={{ color: ink, fontWeight: '700' }}>{card.title}</Text>}
    <SuperPlot ref={ref} spec={card.spec} theme={theme} locale={context.locale} accessibilityLabel={card.alt}
      height={height} interactive={!context.partial} dataTable={!compact} onIssues={onIssues} />
  </View>
}

export const plotCardRenderer = {
  kind: PLOT_CARD_KIND,
  validate: validatePlotCard,
  interactive: false,
  Component: SuperPlotCard,
}
