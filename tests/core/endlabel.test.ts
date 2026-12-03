import { describe, expect, it } from 'vitest'
import { compilePlot, validatePlot, type Mark, type Scene } from '../../packages/core/src'

type R = Record<string, unknown>
const rows: R[] = [
  { d: '2026-01-01', a: 410, b: 300 }, { d: '2026-02-01', a: 440, b: 310 },
  { d: '2026-03-01', a: 425, b: 330 }, { d: '2026-04-01', a: 470, b: 340 }
]
const spec = (extra: R = {}): R => ({ type: 'line', x: 'd', y: ['a', 'b'], data: rows, ...extra })
const compile = (s: unknown, width = 640) => {
  const r = compilePlot(s, { width, height: 400 })
  if (!r.ok) throw new Error(JSON.stringify(r.issues))
  return r.scene as Scene
}
const tags = (s: Scene): Extract<Mark, { type: 'rect' }>[] => s.marks.filter((m): m is Extract<Mark, { type: 'rect' }> => m.type === 'rect' && m.role === 'annotation' && !!m.series)
const plotRight = (s: Scene): number => s.axes!.plot.x + s.axes!.plot.w

describe('endLabel: the last value in a tag at the end of each line', () => {
  it('is off by default', () => {
    expect(tags(compile(spec()))).toHaveLength(0)
  })

  it('draws one tag per line, right of the plot, with the last value in it and the line colour behind it', () => {
    const s = compile(spec({ endLabel: true }))
    const t = tags(s)
    expect(t.map(m => m.series).sort()).toEqual(['a', 'b'])
    const texts = s.marks.filter((m): m is Extract<Mark, { type: 'text' }> => m.type === 'text' && m.role === 'annotation' && !!m.series)
    expect(texts.find(m => m.series === 'a')!.text).toMatch(/470/)
    expect(texts.find(m => m.series === 'b')!.text).toMatch(/340/)
    for (const m of t) {
      expect(m.x).toBeGreaterThanOrEqual(plotRight(s))
      expect(m.x + m.w).toBeLessThanOrEqual(640)
    }
  })

  it('keeps room for the tag: the plot is narrower than without it, and the tags stay inside the chart', () => {
    const without = compile(spec())
    const withTag = compile(spec({ endLabel: true }))
    expect(withTag.axes!.plot.w).toBeLessThan(without.axes!.plot.w)
    for (const m of tags(withTag)) expect(m.y).toBeGreaterThanOrEqual(withTag.axes!.plot.y - 1)
  })

  it('moves the tags of lines that end at nearly the same value apart', () => {
    const close = rows.map(r => ({ ...r, b: (r.a as number) - 1 }))
    const t = tags(compile(spec({ endLabel: true, data: close }))).sort((p, q) => p.y - q.y)
    expect(t).toHaveLength(2)
    expect(t[1].y).toBeGreaterThanOrEqual(t[0].y + t[0].h)
  })

  it('is ignored with a warning when there is a right axis', () => {
    const v = validatePlot(spec({ endLabel: true, y: ['a'], yRight: ['b'] }))
    expect(v.issues.some(i => i.code === 'endlabel_ignored')).toBe(true)
    expect(tags(compile(spec({ endLabel: true, y: ['a'], yRight: ['b'] })))).toHaveLength(0)
  })

  it('does nothing on a bare chart', () => {
    expect(tags(compile(spec({ endLabel: true, bare: true })))).toHaveLength(0)
  })
})
