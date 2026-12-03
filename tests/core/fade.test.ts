import { describe, expect, it } from 'vitest'
import { compilePlot, renderSvg, validatePlot, type Mark, type Scene } from '../../packages/core/src'
import { drawScene, withAlpha, type Canvas2D } from '../../packages/core/src/canvas'

type R = Record<string, unknown>
const rows: R[] = [
  { d: '2026-01-01', a: 410, b: 300 }, { d: '2026-02-01', a: 440, b: 310 },
  { d: '2026-03-01', a: 425, b: 330 }, { d: '2026-04-01', a: 470, b: 340 }
]
const spec = (extra: R = {}): R => ({ type: 'line', x: 'd', y: ['a', 'b'], data: rows, ...extra })
const scene = (s: unknown): Scene => {
  const r = compilePlot(s, { width: 640, height: 400 })
  if (!r.ok) throw new Error(JSON.stringify(r.issues))
  return r.scene
}
const washes = (s: Scene): Extract<Mark, { type: 'path' }>[] => s.marks.filter((m): m is Extract<Mark, { type: 'path' }> => m.type === 'path' && m.role === 'data' && !!m.fade)

describe('fade: a wash that is strongest at the line and gone at the foot', () => {
  it('is off by default: no wash under a line', () => {
    expect(washes(scene(spec()))).toHaveLength(0)
  })

  it('draws one wash per series under a line, from its highest point to the bottom of the plot, ahead of the line', () => {
    const s = scene(spec({ fade: true }))
    const w = washes(s)
    expect(w.map(m => m.series)).toEqual(['a', 'b'])
    const plotBottom = Math.max(...w.map(m => m.fade!.y1))
    for (const m of w) {
      expect(m.fade!.y1).toBe(plotBottom)
      expect(m.fade!.y0).toBeLessThan(m.fade!.y1)
      expect(m.stroke).toBeUndefined()
      const line = s.marks.findIndex(x => x.type === 'path' && x.series === m.series && !!x.stroke)
      expect(s.marks.indexOf(m)).toBeLessThan(line)
    }
  })

  it('does not fill to zero: a line far from zero keeps its value axis', () => {
    const plain = scene(spec())
    const faded = scene(spec({ fade: true }))
    expect(JSON.stringify(faded.axes)).toBe(JSON.stringify(plain.axes))
  })

  it('on an area chart replaces the flat tint with the wash, down to the baseline', () => {
    const flat = scene({ type: 'area', x: 'd', y: ['a'], data: rows })
    const faded = scene({ type: 'area', x: 'd', y: ['a'], fade: true, data: rows })
    expect(washes(flat)).toHaveLength(0)
    const [m] = washes(faded)
    expect(m.opacity).toBeGreaterThan(0.16)
    expect(m.fade!.y0).toBeLessThan(m.fade!.y1)
  })

  it('is ignored, with a warning, on a stacked area', () => {
    const stacked = { type: 'area', x: 'd', y: ['a', 'b'], stack: 'stack', fade: true, data: rows }
    expect(validatePlot(stacked).issues.map(i => i.code)).toContain('fade_ignored_stacked')
    expect(washes(scene(stacked))).toHaveLength(0)
  })

  it('refuses a non-boolean', () => {
    expect(validatePlot(spec({ fade: 'soft' })).ok).toBe(false)
  })

  it('SVG: a gradient per look, user-space, from the colour at its opacity to nothing; the wash fills with it and has no flat opacity', () => {
    const svg = renderSvg(scene(spec({ fade: true })), { idPrefix: 'f' })
    const stops = svg.match(/<linearGradient id="f-f\d"[^>]*gradientUnits="userSpaceOnUse"[^>]*>/g) ?? []
    expect(stops).toHaveLength(2)
    expect(svg).toContain('stop-opacity="0.3"')
    expect(svg).toContain('stop-opacity="0"')
    expect(svg).toMatch(/<path d="[^"]*" fill="url\(#f-f0\)"\/>/)
  })

  it('SVG: resolveVars leaves the gradient reference and resolves the colour in its stops', () => {
    const svg = renderSvg(scene(spec({ fade: true })), { idPrefix: 'f', resolveVars: true })
    expect(svg).not.toContain('var(')
    expect(svg).toContain('fill="url(#f-f0)"')
  })

  it('canvas: fills the wash with a gradient from rgba(colour, opacity) to rgba(colour, 0), and restores the mark opacity', () => {
    const calls: string[] = []
    const grad = { addColorStop: (o: number, c: string) => calls.push(`stop ${o} ${c}`) }
    const fills: unknown[] = []
    const alphas: number[] = []
    const ctx = new Proxy({ globalAlpha: 1, fillStyle: '' } as Record<string, unknown>, {
      get: (t, k: string) => (k in t ? t[k] : k === 'createLinearGradient' ? () => { calls.push('gradient'); return grad } : k === 'fill' ? () => { fills.push(t.fillStyle); alphas.push(t.globalAlpha as number) } : () => {}),
      set: (t, k: string, v) => { t[k] = v; return true }
    }) as unknown as Canvas2D
    drawScene(ctx, scene(spec({ fade: true })), { Path2D: class { constructor(public d?: string) {} } as never })
    expect(calls).toContain('gradient')
    expect(calls.some(c => /^stop 0 rgba\(\d+, \d+, \d+, 0\.3\)$/.test(c))).toBe(true)
    expect(calls.some(c => /^stop 1 rgba\(\d+, \d+, \d+, 0\)$/.test(c))).toBe(true)
    expect(fills).toContain(grad)
    expect(alphas[fills.indexOf(grad)]).toBe(1)
  })

  it('withAlpha reads hex and rgb colours and refuses the rest', () => {
    expect(withAlpha('#6C4AF2', 0.5)).toBe('rgba(108, 74, 242, 0.5)')
    expect(withAlpha('#fff', 0)).toBe('rgba(255, 255, 255, 0)')
    expect(withAlpha('rgb(1, 2, 3)', 0.3)).toBe('rgba(1, 2, 3, 0.3)')
    expect(withAlpha('hsl(10 20% 30%)', 0.3)).toBeUndefined()
  })
})
