import { describe, expect, it } from 'vitest'
import { chartCatalog, compilePlot, linearTicks, niceDomain, renderToSvg, type Scene } from '../../packages/core/src'

const ok = (spec: unknown, o = {}): Scene => {
  const r = compilePlot(spec, o)
  if (!r.ok) throw new Error(JSON.stringify(r.issues))
  for (const m of r.scene.marks) for (const v of Object.values(m)) if (typeof v === 'number') expect(Number.isFinite(v)).toBe(true)
  return r.scene
}

describe('edge cases never produce NaN or throw', () => {
  const one = [{ k: 'a', v: 5 }]
  it('a single row', () => {
    for (const type of ['bar', 'line', 'area']) ok({ type, x: 'k', y: 'v', data: one })
    ok({ type: 'pie', label: 'k', value: 'v', data: one })
    ok({ type: 'histogram', value: 'v', data: one })
    ok({ type: 'box', y: 'v', data: one })
    ok({ type: 'heatmap', x: 'k', y: 'k', value: 'v', data: one })
    ok({ type: 'scatter', x: 'v', y: 'v', data: one })
  })
  it('all values equal, all zero, all negative', () => {
    const same = Array.from({ length: 10 }, (_, i) => ({ k: `c${i}`, v: 7 }))
    const zero = same.map(r => ({ ...r, v: 0 }))
    const neg = same.map(r => ({ ...r, v: -7 }))
    for (const data of [same, zero, neg]) {
      for (const type of ['bar', 'line', 'area']) ok({ type, x: 'k', y: 'v', data })
      ok({ type: 'histogram', value: 'v', data })
      ok({ type: 'box', y: 'v', data })
      ok({ type: 'heatmap', x: 'k', y: 'v', value: 'v', data })
    }
    ok({ type: 'pie', label: 'k', value: 'v', data: zero })
  })
  it('very large and very small numbers', () => {
    ok({ type: 'bar', x: 'k', y: 'v', data: [{ k: 'a', v: 1e15 }, { k: 'b', v: 3e14 }] })
    ok({ type: 'line', x: 'k', y: 'v', data: [{ k: 1, v: 1e-9 }, { k: 2, v: 3e-9 }] })
  })
  it('missing values in every column', () => {
    ok({ type: 'line', x: 'k', y: 'v', data: [{ k: 1, v: null }, { k: 2, v: 4 }, { k: 3 }, { k: 4, v: 2 }] })
    ok({ type: 'bar', x: 'k', y: ['a', 'b'], data: [{ k: 'x', a: 1 }, { k: 'y', b: 2 }] })
  })
  it('tiny and huge canvases', () => {
    for (const info of chartCatalog()) {
      ok(info.example, { width: 120, height: 100 })
      ok(info.example, { width: 4000, height: 3000 })
    }
  })
  it('CJK labels and a locale', () => {
    const s = ok({ type: 'bar', title: '各區營收', x: 'k', y: 'v', format: 'currency:TWD', data: [{ k: '北區', v: 1200000 }, { k: '南區', v: 900000 }] }, { locale: 'zh-TW' })
    expect(s.description).toMatch(/北區/)
  })
  it('many categories stay legible: labels rotate or thin out instead of overlapping', () => {
    const data = Array.from({ length: 80 }, (_, i) => ({ k: `Category ${i}`, v: i }))
    const s = ok({ type: 'bar', x: 'k', y: 'v', data }, { width: 700 })
    const labels = s.marks.filter(m => m.type === 'text' && m.role === 'axis-label' && (m as { rotate?: number }).rotate)
    expect(labels.length).toBeGreaterThan(0)
    expect(labels.length).toBeLessThan(80)
  })
})

describe('performance', () => {
  const time = (f: () => void): number => {
    const t = performance.now()
    f()
    return performance.now() - t
  }
  it('lays out 20k line points and 3k scatter points within a generous budget', () => {
    const line = Array.from({ length: 20000 }, (_, i) => ({ x: i, y: Math.sin(i / 300) * 100 }))
    const dots = Array.from({ length: 3000 }, (_, i) => ({ x: i % 97, y: (i * 31) % 211 }))
    expect(time(() => renderToSvg({ type: 'line', x: 'x', y: 'y', data: line }))).toBeLessThan(1500)
    expect(time(() => renderToSvg({ type: 'scatter', x: 'x', y: 'y', data: dots }))).toBeLessThan(1500)
  })
})

describe('hostile inputs from a host or from data', () => {
  const noBadNumbers = (svg: string): void => {
    const attrs = [...svg.matchAll(/ (?:x|y|x1|x2|y1|y2|cx|cy|r|rx|ry|width|height|d|points|transform|viewBox)="([^"]*)"/g)].map(m => m[1])
    for (const a of attrs) expect(a).not.toMatch(/NaN|Infinity|undefined/)
  }
  it('a locale Intl rejects falls back to en instead of throwing', () => {
    for (const locale of ['', 'not a locale', 'en_US_POSIX', '123']) {
      for (const info of chartCatalog()) expect(() => renderToSvg(info.example, { locale })).not.toThrow()
    }
  })
  it('a width or height of NaN means "not given", never a chart drawn at NaN (and never a hang)', () => {
    for (const info of chartCatalog()) {
      noBadNumbers(renderToSvg(info.example, { width: NaN }))
      noBadNumbers(renderToSvg(info.example, { height: NaN }))
    }
  })
  it('ticks and nice domains survive spans that overflow, tiny spans and non-finite ends', () => {
    expect(linearTicks(-1e308, 1e308, 5)).toEqual([-1e308, -5e307, 0, 5e307, 1e308])
    expect(linearTicks(0, 1e308, 5).every(Number.isFinite)).toBe(true)
    expect(linearTicks(1e-320, 3e-320, 5).length).toBeGreaterThan(1)
    expect(linearTicks(-Infinity, 3, 5)).toEqual([-Infinity, 3])
    expect(niceDomain(-1e308, 1e308, 5).every(Number.isFinite)).toBe(true)
    expect(niceDomain(1.7e308, 1.7e308, 5).every(Number.isFinite)).toBe(true)
    expect(niceDomain(1e-320, 3e-320, 5).every(Number.isFinite)).toBe(true)
  })
  it('values beyond 1e300 count as missing instead of overflowing sums and spans', () => {
    const data = (v: number) => [{ a: 1, b: 2, c: 3 }, { a: 2, b: 3, c: v }, { a: 3, b: 5, c: 4 }, { a: 4, b: 6, c: 7 }]
    for (const v of [1e308, -1e308, 1e301]) {
      noBadNumbers(renderToSvg({ type: 'bar', x: 'a', y: 'c', data: data(v) }))
      noBadNumbers(renderToSvg({ type: 'scatter3d', x: 'a', y: 'b', z: 'c', data: data(v) }))
      noBadNumbers(renderToSvg({ type: 'surface', x: 'a', y: 'b', z: 'c', data: data(v) }))
      noBadNumbers(renderToSvg({ type: 'sankey', from: 'a', to: 'b', value: 'c', data: data(v).map(r => ({ ...r, a: `n${r.a}`, b: `m${r.b}` })) }))
    }
  })
  it('an axis spanning a tiny range needs more decimals than Intl accepts and still renders', () => {
    for (const v of [1e-320, 1e-310, 1e-200, 1e-30]) {
      const data = [{ a: v, b: 1 }, { a: 2 * v, b: 2 }]
      for (const format of ['auto', 'fixed:20', 'percent', 'currency:USD', 'integer']) {
        noBadNumbers(renderToSvg({ type: 'line', x: 'a', y: 'b', format, data }))
      }
    }
  })
  it('a category named after an Object.prototype member does not find a colour, width, curve or label in the spec', () => {
    // Every key below comes from the data; `colors`, `widths`, `curves`, `splits` and `labels` are plain objects.
    for (const name of ['constructor', '__proto__', 'toString', 'hasOwnProperty', 'valueOf']) {
      const rows = [{ a: name, b: 1, c: 3, d: 'z' }, { a: 'other', b: 2, c: 5, d: 'y' }]
      const specs: Record<string, unknown>[] = [
        { type: 'beeswarm', colors: {}, x: 'b', series: 'a', data: rows },
        { type: 'waffle', colors: {}, label: 'a', value: 'b', data: rows },
        { type: 'sankey', colors: {}, from: 'a', to: 'd', value: 'b', data: rows },
        { type: 'violin', colors: {}, x: 'a', y: 'b', data: rows },
        { type: 'box', colors: {}, x: 'a', y: 'b', data: rows },
        { type: 'chord', colors: {}, from: 'a', to: 'd', value: 'b', data: rows },
        { type: 'line', x: 'c', y: ['b'], series: 'a', widths: {}, curves: {}, splits: {}, data: rows },
        { type: 'bar', x: 'a', y: 'b', colors: {}, data: rows },
        { type: 'bullet', value: 'b', target: 'c', x: 'a', colors: {}, data: rows },
      ]
      for (const spec of specs) noBadNumbers(renderToSvg(spec as never))
    }
  })
})

describe('a chart at the row limit draws instead of overflowing the stack or stalling', () => {
  const ROWS = 50_000
  const rows = (make: (i: number) => Record<string, unknown>): Record<string, unknown>[] => Array.from({ length: ROWS }, (_, i) => make(i))
  const draws = (spec: unknown): Scene => {
    const r = compilePlot(spec, { width: 640, height: 400 })
    if (!r.ok) throw new Error(JSON.stringify(r.issues))
    return r.scene
  }
  it('pushes marks without spreading them as call arguments (150,000 bars used to throw RangeError)', () => {
    const data = rows(i => ({ k: `c${i}`, a: i % 97, b: i % 89, c: i % 83 }))
    for (const type of ['bar', 'box', 'bullet']) {
      const spec = type === 'bar' ? { type, x: 'k', y: ['a', 'b', 'c'], data } : type === 'box' ? { type, x: 'k', y: 'a', data } : { type, x: 'k', value: 'a', target: 'b', data }
      expect(draws(spec).marks.length, type).toBeGreaterThan(0)
    }
    // It asserts that 150,000 marks draw at all, not how fast: on a loaded machine they take longer than the default 5 s.
  }, 60_000)
  it('keeps a series, group or x per row linear (these took 17 to 44 s at 50,000 rows)', () => {
    const t0 = performance.now()
    draws({ type: 'scatter', x: 'x', y: 'y', series: 'id', trend: 'linear', data: rows(i => ({ x: i % 101, y: i % 53, id: `s${i}` })) })
    draws({ type: 'bump', x: 'x', y: 'y', series: 'id', data: rows(i => ({ x: `x${i}`, y: i % 53, id: `s${i}` })) })
    draws({ type: 'treemap', label: 'l', value: 'v', group: 'g', data: rows(i => ({ l: `l${i}`, v: 1 + (i % 7), g: `g${i}` })) })
    // The maps, scatter3d and beeswarm gave every point its own series colour the same way (10 s, 6 s and 3 s).
    for (const type of ['bubble-map', 'column-map', 'scatter3d', 'beeswarm']) {
      const example = chartCatalog().find(c => c.type === type)!.example as { data: Record<string, unknown>[] }
      const data = rows(i => Object.fromEntries(Object.entries(example.data[i % example.data.length]).map(([k, v]) => [k, typeof v === 'string' ? `${v}-${i}` : v])))
      draws({ ...example, data })
    }
    // Quadratic code took half a minute here; linear code takes about a second. The bound is loose for a slow runner.
    expect(performance.now() - t0).toBeLessThan(20_000)
  }, 60_000)
})
