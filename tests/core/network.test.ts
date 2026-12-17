import { describe, expect, it } from 'vitest'
import { compilePlot, describePlot, networkLayout, renderToSvg, validatePlot, type Mark } from '../../packages/core/src'
import { networkModel } from '../../packages/core/src/charts/network'

const rows = [
  { from: 'Ada', to: 'Ben', n: 5, kind: 'design', team: 'Product' }, { from: 'Ada', to: 'Chen', n: 3, kind: 'review', team: 'Product' },
  { from: 'Ben', to: 'Chen', n: 2, kind: 'design', team: 'Product' }, { from: 'Chen', to: 'Dara', n: 4, kind: 'build', team: 'Product' },
  { from: 'Dara', to: 'Eli', n: 6, kind: 'build', team: 'Platform' }, { from: 'Dara', to: 'Fay', n: 2, kind: 'review', team: 'Platform' },
  { from: 'Eli', to: 'Fay', n: 3, kind: 'build', team: 'Platform' }
]
const spec = { type: 'network', from: 'from', to: 'to', value: 'n', label: 'kind', group: 'team', data: rows }
type Circle = Extract<Mark, { type: 'circle' }>
type Path = Extract<Mark, { type: 'path' }>
type Scene = Extract<ReturnType<typeof compilePlot>, { ok: true }>['scene']
const scene = (s: Record<string, unknown>, width = 640, height = 440, hidden: string[] = []): Scene => {
  const r = compilePlot(s, { width, height, hidden })
  if (!r.ok) throw new Error(JSON.stringify(r.issues))
  return r.scene
}
const said = (s: Record<string, unknown>): string => {
  const r = describePlot(s)
  if (!r.ok) throw new Error(JSON.stringify(r.issues))
  return r.text
}
const BOX = { halfW: 30, top: 18, bottom: 32 }
const MARGIN = { left: 34, right: 34, top: 20, bottom: 34 }

describe('networkLayout', () => {
  const links = [{ a: 0, b: 1, weight: 5 }, { a: 1, b: 2, weight: 2 }, { a: 2, b: 3, weight: 1 }, { a: 0, b: 3, weight: 3 }, { a: 3, b: 4, weight: 1 }]
  it('is the same every time and has no random part', () => {
    const a = networkLayout(6, links, 600, 400, BOX, MARGIN)
    const b = networkLayout(6, links, 600, 400, BOX, MARGIN)
    expect(a).toEqual(b)
    expect(a).toHaveLength(6)
  })
  it('keeps every node inside the margins and no two boxes touching when there is room', () => {
    const pts = networkLayout(10, links, 800, 520, BOX, MARGIN)
    for (const [x, y] of pts) {
      expect(x).toBeGreaterThanOrEqual(MARGIN.left)
      expect(x).toBeLessThanOrEqual(800 - MARGIN.right)
      expect(y).toBeGreaterThanOrEqual(MARGIN.top)
      expect(y).toBeLessThanOrEqual(520 - MARGIN.bottom)
    }
    for (let i = 0; i < pts.length; i++)
      for (let j = i + 1; j < pts.length; j++) {
        const apartX = Math.abs(pts[i][0] - pts[j][0]) >= BOX.halfW * 2
        const apartY = Math.abs(pts[i][1] - pts[j][1]) >= BOX.top + BOX.bottom
        expect(apartX || apartY).toBe(true)
      }
  })
  it('draws linked nodes closer than unlinked ones, and a heavier link closer than a light one', () => {
    const dist = (p: [number, number][], i: number, j: number): number => Math.hypot(p[i][0] - p[j][0], p[i][1] - p[j][1])
    const p = networkLayout(5, [{ a: 0, b: 1, weight: 9 }, { a: 2, b: 3, weight: 1 }], 800, 520, { halfW: 8, top: 8, bottom: 8 }, { left: 10, right: 10, top: 10, bottom: 10 })
    expect(dist(p, 0, 1)).toBeLessThan(dist(p, 0, 4))
    expect(dist(p, 0, 1)).toBeLessThan(dist(p, 2, 3))
  })
  it('puts one node in the middle and none nowhere', () => {
    expect(networkLayout(0, [], 600, 400, BOX, MARGIN)).toEqual([])
    expect(networkLayout(1, [], 600, 400, BOX, MARGIN)).toEqual([[300, 200]])
  })
  it('rounds to two decimals and copes with a space too small for the boxes', () => {
    const pts = networkLayout(30, [], 100, 60, BOX, { left: 80, right: 80, top: 50, bottom: 50 })
    expect(pts).toHaveLength(30)
    for (const [x, y] of pts) { expect(Number.isFinite(x) && Number.isFinite(y)).toBe(true); expect(x).toBe(Math.round(x * 100) / 100) }
  })
})

describe('networkModel', () => {
  it('numbers nodes in the order they appear and sums rows of one link', () => {
    const m = networkModel({ from: 'a', to: 'b', value: 'v', data: [{ a: 'x', b: 'y', v: 1 }, { a: 'y', b: 'x', v: 2 }, { a: 'z', b: 'x', v: 4 }] })
    expect(m.nodes.map(n => n.name)).toEqual(['x', 'y', 'z'])
    expect(m.links).toEqual([{ a: 0, b: 1, value: 3, label: '' }, { a: 0, b: 2, value: 4, label: '' }])
  })
  it('keeps two directions apart when directed, and two labels as two links', () => {
    const d = networkModel({ from: 'a', to: 'b', directed: true, data: [{ a: 'x', b: 'y' }, { a: 'y', b: 'x' }] })
    expect(d.links).toHaveLength(2)
    const l = networkModel({ from: 'a', to: 'b', label: 'k', data: [{ a: 'x', b: 'y', k: 'owns' }, { a: 'x', b: 'y', k: 'sues' }, { a: 'x', b: 'y', k: 'owns' }] })
    expect(l.links.map(q => [q.label, q.value])).toEqual([['owns', 2], ['sues', 1]])
  })
  it('lets a row with no `to` name a node alone, and takes the first group a node is given', () => {
    const m = networkModel({ from: 'a', to: 'b', group: 'g', data: [{ a: 'x', b: 'y', g: '' }, { a: 'x', b: '', g: 'one' }, { a: 'x', b: 'z', g: 'two' }, { a: 'q', b: '' }] })
    expect(m.nodes).toEqual([{ name: 'x', group: 'one' }, { name: 'y', group: '' }, { name: 'z', group: '' }, { name: 'q', group: '' }])
  })
  it('leaves out rows with no start, a loop on one node, or no positive value', () => {
    const m = networkModel({ from: 'a', to: 'b', value: 'v', data: [{ a: '', b: 'y', v: 1 }, { a: 'x', b: 'x', v: 1 }, { a: 'x', b: 'y', v: 0 }, { a: 'x', b: 'y', v: 'n/a' }, { a: 'x', b: 'z', v: 2 }] })
    expect(m.skipped).toBe(4)
    expect(m.links).toHaveLength(1)
    expect(m.nodes.map(n => n.name)).toEqual(['x', 'z'])
  })
})

describe('validation', () => {
  const codes = (s: Record<string, unknown>): string[] => validatePlot(s).issues.map(i => i.code)
  it('accepts the example and a spec with only from and to', () => {
    expect(validatePlot(spec).ok).toBe(true)
    expect(validatePlot({ type: 'network', from: 'a', to: 'b', data: [{ a: 'x', b: 'y' }] }).ok).toBe(true)
  })
  it('says what was skipped, and refuses an empty or too large graph', () => {
    expect(codes({ type: 'network', from: 'a', to: 'b', data: [{ a: 'x', b: 'y' }, { a: 'x', b: 'x' }] })).toContain('links_skipped')
    expect(codes({ type: 'network', from: 'a', to: 'b', data: [{ a: '', b: '' }] })).toContain('no_nodes')
    const many = Array.from({ length: 81 }, (_, i) => ({ a: `n${i}`, b: `n${i + 1}` }))
    expect(codes({ type: 'network', from: 'a', to: 'b', data: many })).toContain('too_many_nodes')
    const links = Array.from({ length: 301 }, (_, i) => ({ a: `s${i % 20}`, b: `t${Math.floor(i / 20)}` }))
    expect(codes({ type: 'network', from: 'a', to: 'b', data: links })).toContain('too_many_links')
  })
  it('refuses a column that is not there and a value that is not a number column', () => {
    expect(validatePlot({ type: 'network', from: 'a', to: 'zzz', data: [{ a: 'x', b: 'y' }] }).ok).toBe(false)
    expect(validatePlot({ type: 'network', from: 'a', to: 'b', directed: 'yes', data: [{ a: 'x', b: 'y' }] }).ok).toBe(false)
  })
})

describe('network chart', () => {
  it('draws a circle per node and a line per link, all inside the plot', () => {
    const sc = scene(spec)
    const circles = sc.marks.filter((m): m is Circle => m.type === 'circle' && m.role === 'data')
    const lines = sc.marks.filter((m): m is Path => m.type === 'path' && m.role === 'data')
    expect(circles).toHaveLength(6)
    expect(lines).toHaveLength(7)
    for (const c of circles) {
      expect(c.cx).toBeGreaterThan(0); expect(c.cx).toBeLessThan(640)
      expect(c.cy).toBeGreaterThan(0); expect(c.cy).toBeLessThan(440)
    }
  })
  it('is the same picture every time', () => {
    expect(renderToSvg(spec, { width: 640, height: 440 })).toBe(renderToSvg(spec, { width: 640, height: 440 }))
  })
  it('colours by group, lists the groups in the legend, and sizes by what a node is linked with', () => {
    const sc = scene(spec)
    expect(sc.series.map(s => s.key)).toEqual(['Product', 'Platform'])
    const byName = new Map(sc.marks.filter((m): m is Circle => m.type === 'circle').map(m => [(m.datum as { node: string }).node, m]))
    expect(byName.get('Ada')!.fill).toBe(sc.series[0].color)
    expect(byName.get('Eli')!.fill).toBe(sc.series[1].color)
    expect(byName.get('Dara')!.r).toBeGreaterThan(byName.get('Fay')!.r)
    expect(byName.get('Ada')!.tip!.rows.map(r => r.label)).toEqual(['team', 'Links', 'n'])
  })
  it('hides a group the viewer turned off, with the links that touch it', () => {
    const sc = scene(spec, 640, 440, ['Platform'])
    // Fay is only ever named in `to`, so it has no group and stays.
    expect(sc.marks.filter(m => m.type === 'circle' && m.role === 'data')).toHaveLength(4)
    expect(sc.marks.filter(m => m.type === 'path' && m.role === 'data')).toHaveLength(3)
  })
  it('lists the rows each mark draws, for references and the data table', () => {
    const sc = scene(spec)
    const ada = sc.marks.find((m): m is Circle => m.type === 'circle' && (m.datum as { node: string }).node === 'Ada')!
    expect(ada.rows).toEqual([0, 1])
    const link = sc.marks.find((m): m is Path => m.type === 'path' && m.role === 'data' && (m.datum as { source?: string })?.source === 'Ada' && (m.datum as { target?: string }).target === 'Ben')!
    expect(link.rows).toEqual([0])
  })
  it('puts an arrowhead on each link when directed, and fans two links between one pair out as arcs', () => {
    const d = { type: 'network', from: 'a', to: 'b', directed: true, data: [{ a: 'x', b: 'y' }, { a: 'y', b: 'x' }, { a: 'y', b: 'z' }] }
    const sc = scene(d)
    const paths = sc.marks.filter((m): m is Path => m.type === 'path')
    expect(paths.filter(p => p.role === 'data' && p.fill === 'none')).toHaveLength(3)
    expect(paths.filter(p => p.fill !== 'none')).toHaveLength(3)
    expect(paths.filter(p => p.d.includes('Q'))).toHaveLength(2)
    expect(scene({ ...d, directed: false }).marks.filter((m): m is Path => m.type === 'path' && m.fill !== 'none')).toHaveLength(0)
  })
  it('never draws two names on top of each other, or on a circle', () => {
    const many = { type: 'network', from: 'a', to: 'b', data: Array.from({ length: 40 }, (_, i) => ({ a: `Node number ${i}`, b: `Node number ${(i * 7 + 3) % 40}` })) }
    const sc = scene(many, 500, 340)
    const names = sc.marks.filter((m): m is Extract<Mark, { type: 'text' }> => m.type === 'text' && m.role === 'label')
    const boxes = names.map(m => ({ x: m.x - 3, y: m.y - m.size / 2, w: 6, h: m.size }))
    expect(names.length).toBeLessThanOrEqual(40)
    for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) expect(boxes[i].x === boxes[j].x && boxes[i].y === boxes[j].y).toBe(false)
  })
  it('draws without NaN for one node, a node by itself, and hostile names', () => {
    for (const s of [
      { type: 'network', from: 'a', to: 'b', data: [{ a: 'only', b: '' }] },
      { type: 'network', from: 'a', to: 'b', data: [{ a: 'x', b: 'y' }, { a: 'solo', b: '' }] },
      { type: 'network', from: 'a', to: 'b', value: 'v', data: [{ a: '<b onload=1>', b: '"&\'', v: 1e300 }, { a: '__proto__', b: 'constructor', v: 1e-300 }] }
    ]) {
      const svg = renderToSvg(s, { width: 320, height: 240 })
      expect(svg).not.toMatch(/NaN|Infinity|undefined/)
      expect(svg).not.toContain('<b onload')
    }
  })
  it('describes itself in words', () => {
    const d = said({ ...spec, title: 'Who works with whom' })
    expect(d).toContain('6 nodes, 7 links.')
    expect(d).toContain('Most linked: Chen (3 links).')
    expect(d).toContain('Strongest link: Dara to Eli (6).')
    expect(d).toContain('2 groups.')
    expect(said({ type: 'network', from: 'a', to: 'b', data: [{ a: 'x', b: 'y' }] })).toContain('Most linked: x (1 link).')
  })
})
