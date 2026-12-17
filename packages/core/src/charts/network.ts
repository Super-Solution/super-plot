// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 SUPER SOLUTION LABS INC
import type { ChartDef } from '../registry.js'
import type { ChartCtx } from '../context.js'
import type { Mark } from '../scene.js'
import { toNumber, r2 } from '../util/num.js'
import { clip, fit } from '../util/text.js'
import { networkLayout } from '../util/network.js'
import { formatter, lead } from './shared.js'

const MAX_NODES = 80
const MAX_LINKS = 300

export interface NetNode { name: string; group: string }
export interface NetLink { a: number; b: number; value: number; label: string }

const text = (v: unknown): string => (v === null || v === undefined ? '' : String(v))

/**
 * The nodes and links of a spec. A row names a link from `from` to `to`; a row whose `to` is empty only names the node `from`
 * (a node nothing links to). A row with no `from`, one that starts and ends at the same node, and (when there is a `value`
 * column) one with no positive number are left out. Nodes are numbered in the order they first appear, `from` before `to`. A
 * node's group is the `group` of the first row that names it in `from` with one. Rows with the same two nodes and the same
 * `label` are one link, their values summed (with `directed`, only when they go the same way); without a `value` column a
 * row counts 1. Links keep the order each first appears in.
 */
export function networkModel(spec: Record<string, any>): { nodes: NetNode[]; links: NetLink[]; skipped: number } {
  const nodes: NetNode[] = []
  const index = new Map<string, number>()
  const node = (name: string, group: string): number => {
    let i = index.get(name)
    if (i === undefined) { i = nodes.length; index.set(name, i); nodes.push({ name, group }) } else if (!nodes[i].group && group) nodes[i].group = group
    return i
  }
  const links: NetLink[] = []
  const at = new Map<string, NetLink>()
  const directed = spec.directed === true
  let skipped = 0
  for (const r of spec.data as Record<string, unknown>[]) {
    const from = text(r[spec.from])
    const to = text(r[spec.to])
    if (from === '') { skipped++; continue }
    const group = spec.group ? text(r[spec.group]) : ''
    if (to === '') { node(from, group); continue }
    if (to === from) { skipped++; continue }
    let v = 1
    if (spec.value) {
      const n = toNumber(r[spec.value])
      if (n === null || n <= 0) { skipped++; continue }
      v = n
    }
    const a = node(from, group)
    const b = node(to, '')
    const label = spec.label ? text(r[spec.label]) : ''
    const [lo, hi] = directed || a < b ? [a, b] : [b, a]
    const key = `${lo}\u0000${hi}\u0000${label}`
    const l = at.get(key)
    if (l) l.value += v
    else {
      const made = { a: lo, b: hi, value: v, label }
      at.set(key, made)
      links.push(made)
    }
  }
  return { nodes, links, skipped }
}

/** How many links touch each node (a link counts once at each end), and the values of those links added up. */
function strengths(n: number, links: readonly NetLink[]): { degree: number[]; weight: number[] } {
  const degree = new Array<number>(n).fill(0)
  const weight = new Array<number>(n).fill(0)
  for (const l of links) { degree[l.a]++; degree[l.b]++; weight[l.a] += l.value; weight[l.b] += l.value }
  return { degree, weight }
}

type Pt = { x: number; y: number }
type Rect = { x: number; y: number; w: number; h: number }
const hit = (a: Rect, b: Rect): boolean => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h

function compile(c: ChartCtx): { series: ReturnType<ChartCtx['makeSeries']> } {
  const s = c.spec
  const { nodes, links } = networkModel(s)
  const n = nodes.length
  const groups = s.group ? [...new Set(nodes.map(q => q.group).filter(g => g !== ''))] : []
  const series = c.makeSeries(groups)
  const frame = c.frame({ series })
  const fmt = c.format
  const hasValue = typeof s.value === 'string'
  const directed = s.directed === true
  const { degree, weight } = strengths(n, links)
  const strength = hasValue ? weight : degree
  const top = Math.max(1, ...strength)
  const maxLink = Math.max(1, ...links.map(l => l.value))
  const rMax = c.compact ? 11 : 15
  const rMin = c.compact ? 4 : 6
  const radius = strength.map(v => r2(rMin + (rMax - rMin) * Math.sqrt(v / top)))
  const font = c.size - 1

  // Room each node takes: its circle and name, unless there is not enough room for names, then the circle only.
  const labelMax = Math.min(frame.w * 0.2, 140)
  const shown = nodes.map(q => fit(q.name, labelMax, font, c.env.measure, 500))
  const widest = Math.max(0, ...shown.map(t => c.measure(t, font, 500)))
  let box = { halfW: Math.max(rMax + 2, widest / 2 + 2), top: rMax + 3, bottom: rMax + font + 6 }
  if (n * (box.halfW * 2 + 6) * (box.top + box.bottom + 6) > 0.5 * frame.w * frame.h) box = { halfW: rMax + 2, top: rMax + 2, bottom: rMax + 2 }
  const margin = { left: Math.min(box.halfW + 2, frame.w / 4), right: Math.min(box.halfW + 2, frame.w / 4), top: Math.min(box.top + 2, frame.h / 4), bottom: Math.min(box.bottom + 2, frame.h / 4) }
  const placed = networkLayout(n, links.map(l => ({ a: l.a, b: l.b, weight: l.value })), frame.w, frame.h, box, margin)
  const pos: Pt[] = placed.map(([x, y]) => ({ x: frame.x + x, y: frame.y + y }))
  const colorOf = (i: number): string => {
    const g = nodes[i].group
    return g !== '' && groups.length ? c.seriesColor(g, groups.indexOf(g)) : groups.length ? c.c('other') : c.seriesColor('', 0)
  }
  const hiddenNode = (i: number): boolean => nodes[i].group !== '' && c.hidden.has(nodes[i].group)
  const lineColor = c.c('text-muted')

  // Links that join the same two nodes fan out as arcs, so none hides another.
  const pairs = new Map<string, number[]>()
  links.forEach((l, i) => { const k = `${Math.min(l.a, l.b)}\u0000${Math.max(l.a, l.b)}`; pairs.set(k, [...(pairs.get(k) ?? []), i]) })
  const curves = links.map((l, i) => {
    const g = pairs.get(`${Math.min(l.a, l.b)}\u0000${Math.max(l.a, l.b)}`)!
    const a = pos[l.a]
    const b = pos[l.b]
    const off = (g.indexOf(i) - (g.length - 1) / 2) * 34
    const dx = b.x - a.x
    const dy = b.y - a.y
    const d = Math.max(1, Math.sqrt(dx * dx + dy * dy))
    return { a, b, c: { x: (a.x + b.x) / 2 + (-dy / d) * off, y: (a.y + b.y) / 2 + (dx / d) * off } }
  })
  const at = (q: (typeof curves)[number], t: number): Pt => ({
    x: (1 - t) * (1 - t) * q.a.x + 2 * (1 - t) * t * q.c.x + t * t * q.b.x,
    y: (1 - t) * (1 - t) * q.a.y + 2 * (1 - t) * t * q.c.y + t * t * q.b.y
  })
  const circles: Rect[] = pos.map((p, i) => ({ x: p.x - radius[i] - 1, y: p.y - radius[i] - 1, w: radius[i] * 2 + 2, h: radius[i] * 2 + 2 }))
  const taken: Rect[] = [...circles]

  links.forEach((l, i) => {
    if (hiddenNode(l.a) || hiddenNode(l.b)) return
    const q = curves[i]
    const straight = q.c.x === (q.a.x + q.b.x) / 2 && q.c.y === (q.a.y + q.b.y) / 2
    const d = straight ? `M${r2(q.a.x)} ${r2(q.a.y)}L${r2(q.b.x)} ${r2(q.b.y)}` : `M${r2(q.a.x)} ${r2(q.a.y)}Q${r2(q.c.x)} ${r2(q.c.y)} ${r2(q.b.x)} ${r2(q.b.y)}`
    const w = hasValue ? 1 + 3 * Math.sqrt(l.value / maxLink) : 1.5
    const name = `${clip(nodes[l.a].name, 40)} ${directed ? '→' : '—'} ${clip(nodes[l.b].name, 40)}`
    const rows = [...c.rowsBy([s.from, s.to], [nodes[l.a].name, nodes[l.b].name]), ...c.rowsBy([s.from, s.to], [nodes[l.b].name, nodes[l.a].name])]
    c.marks.push({
      type: 'path', role: 'data', d, fill: 'none', stroke: lineColor, strokeWidth: r2(w), opacity: 0.55, anim: 'fade',
      tip: { title: name, rows: [...(l.label ? [{ label: s.label as string, value: clip(l.label, 60) }] : []), ...(hasValue ? [{ label: s.value as string, value: fmt(l.value) }] : [])] },
      aria: c.t('networkLinkAria', { source: nodes[l.a].name, target: nodes[l.b].name }) + (l.label ? `: ${l.label}` : '') + (hasValue ? `: ${fmt(l.value)}` : ''),
      datum: { source: nodes[l.a].name, target: nodes[l.b].name, ...(l.label ? { label: l.label } : {}), ...(hasValue ? { value: l.value } : {}) },
      rows: [...new Set(rows)].sort((x, y) => x - y)
    })
    if (directed) {
      // The head sits on the target's rim, along the line's last stretch.
      const ux = q.b.x - q.c.x
      const uy = q.b.y - q.c.y
      const len = Math.max(1, Math.sqrt(ux * ux + uy * uy))
      const dx = ux / len
      const dy = uy / len
      const rb = radius[l.b] + 1
      const tip = { x: q.b.x - dx * rb, y: q.b.y - dy * rb }
      const hl = 7 + w
      const hw = 3 + w / 2
      const bx = tip.x - dx * hl
      const by = tip.y - dy * hl
      c.marks.push({ type: 'path', role: 'data', d: `M${r2(tip.x)} ${r2(tip.y)}L${r2(bx - dy * hw)} ${r2(by + dx * hw)}L${r2(bx + dy * hw)} ${r2(by - dx * hw)}Z`, fill: lineColor, opacity: 0.8 })
    }
  })

  // Names: below the circle, else above, right or left, where no line, circle or name is; one that finds no free place is left
  // out (the tooltip and the table still have it).
  const wires: Rect[] = []
  links.forEach((l, i) => {
    if (hiddenNode(l.a) || hiddenNode(l.b)) return
    for (let k = 1; k < 16; k++) { const p = at(curves[i], k / 16); wires.push({ x: p.x - 2, y: p.y - 2, w: 4, h: 4 }) }
  })
  const order = nodes.map((_, i) => i).sort((x, y) => strength[y] - strength[x] || x - y)
  const labelAt = new Map<number, { x: number; y: number; anchor: 'start' | 'middle' | 'end' }>()
  for (const i of order) {
    if (hiddenNode(i)) continue
    const w = c.measure(shown[i], font, 500)
    const gap = radius[i] + 4
    const h = font + 2
    const tries: { x: number; y: number; anchor: 'start' | 'middle' | 'end'; rect: Rect }[] = [
      { x: pos[i].x, y: pos[i].y + gap + font / 2, anchor: 'middle', rect: { x: pos[i].x - w / 2 - 2, y: pos[i].y + gap - 1, w: w + 4, h } },
      { x: pos[i].x, y: pos[i].y - gap - font / 2, anchor: 'middle', rect: { x: pos[i].x - w / 2 - 2, y: pos[i].y - gap - font - 1, w: w + 4, h } },
      { x: pos[i].x + gap, y: pos[i].y, anchor: 'start', rect: { x: pos[i].x + gap - 2, y: pos[i].y - h / 2, w: w + 4, h } },
      { x: pos[i].x - gap, y: pos[i].y, anchor: 'end', rect: { x: pos[i].x - gap - w - 2, y: pos[i].y - h / 2, w: w + 4, h } }
    ]
    for (const t of tries) {
      const rect = t.rect
      if (rect.x < frame.x || rect.x + rect.w > frame.x + frame.w || rect.y < frame.y || rect.y + rect.h > frame.y + frame.h) continue
      if (taken.some(o => hit(rect, o)) || wires.some(o => hit(rect, o))) continue
      taken.push(rect)
      labelAt.set(i, { x: t.x, y: t.y, anchor: t.anchor })
      break
    }
  }
  // Link labels sit on their line where nothing is; the busiest links first.
  const linkLabels: Mark[] = []
  if (s.label) {
    const by = links.map((_, i) => i).sort((x, y) => links[y].value - links[x].value || x - y)
    for (const i of by) {
      const l = links[i]
      if (l.label === '' || hiddenNode(l.a) || hiddenNode(l.b)) continue
      for (const cut of [24, 12, 6]) {
        const t = clip(l.label, cut)
        const w = c.measure(t, font - 1) + 10
        const found = [0.5, 0.4, 0.6, 0.3, 0.7, 0.22, 0.78].map(u => at(curves[i], u)).map(p => ({ x: p.x - w / 2, y: p.y - (font + 4) / 2, w, h: font + 4 })).find(r => !taken.some(o => hit(r, o)))
        if (!found) continue
        taken.push(found)
        linkLabels.push({ type: 'rect', role: 'label', x: r2(found.x), y: r2(found.y), w: r2(found.w), h: r2(found.h), r: 3, fill: c.c('background'), opacity: 0.9 })
        linkLabels.push(c.text(found.x + found.w / 2, found.y + found.h / 2, t, { role: 'label', anchor: 'middle', baseline: 'middle', size: font - 1, fill: c.c('text-muted') }))
        break
      }
    }
  }

  nodes.forEach((q, i) => {
    if (hiddenNode(i)) return
    const col = colorOf(i)
    const rows = [...new Set([...c.rowsBy([s.from], [q.name]), ...c.rowsBy([s.to], [q.name])])].sort((x, y) => x - y)
    c.marks.push({
      type: 'circle', role: 'data', ...(q.group ? { series: q.group } : {}), cx: r2(pos[i].x), cy: r2(pos[i].y), r: radius[i], fill: col, stroke: c.c('background'), strokeWidth: 1.5, anim: 'fade',
      tip: { title: clip(q.name, 60), rows: [...(q.group ? [{ label: s.group as string, value: clip(q.group, 60), color: col }] : []), { label: c.t('networkLinks'), value: String(degree[i]) }, ...(hasValue ? [{ label: s.value as string, value: fmt(weight[i]) }] : [])] },
      aria: c.t('networkNodeAria', { name: q.name, count: degree[i] }), datum: { node: q.name, ...(q.group ? { group: q.group } : {}), links: degree[i], ...(hasValue ? { value: weight[i] } : {}) },
      rows
    })
  })
  c.marks.push(...linkLabels)
  for (const [i, p] of labelAt) c.marks.push(c.text(p.x, p.y, shown[i], { role: 'label', anchor: p.anchor, baseline: 'middle', size: font, weight: 500, fill: c.c('text') }))
  return { series }
}

export const network: ChartDef = {
  type: 'network',
  name: 'Network graph',
  summary: 'Shows who is linked to whom: a circle for each thing, a line for each link between two of them, the line width the strength.',
  useWhen: 'Relations between a few dozen things, where the shape of the web is the point (people and organisations, services that call each other, topics that co-occur). The same data always gives the same picture: nodes start on a grid in the order they first appear and are placed by springs, with no random numbers. Lines between the same two nodes fan out; a `label` names each. Not for flows between stages (use a sankey), flows both ways between a handful of groups (use a chord), a hierarchy (use a treemap or sunburst) or more than about 80 nodes.',
  cartesian: false,
  ref: { x: ['from', 'to'], y: ['value'], legend: 'group' },
  fields: {
    from: { kind: 'column', role: 'any', required: true, desc: 'Column naming the node each link starts at. A row whose `to` is empty only names this node (one nothing links to).' },
    to: { kind: 'column', role: 'any', required: true, desc: 'Column naming the node each link ends at. Rows with the same two nodes and the same `label` are one link; a link from a node to itself is skipped.' },
    value: { kind: 'column', role: 'number', desc: 'Numeric column giving the strength of each link: the line width, how hard the two nodes pull together, and the size of a node (its links added up). Rows of one link are summed; zero and negative values are skipped. Without it every row counts 1.' },
    label: { kind: 'column', role: 'any', desc: 'Column with the text written on each link (the kind of relation). Shown where there is room; the tooltip always has it.' },
    group: { kind: 'column', role: 'any', desc: 'Column that gives a node its colour: the group of the first row that names it in `from`. A node with none is grey.' },
    directed: { kind: 'boolean', default: false, desc: 'Draw an arrowhead at the `to` end of each link, and keep a link from a to b apart from one from b to a. Off, a link has no direction.' }
  },
  example: {
    type: 'network', title: 'Who works with whom', subtitle: 'Shared projects, last year. Invented figures', from: 'from', to: 'to', value: 'projects', label: 'kind', group: 'team',
    data: [
      { from: 'Ada', to: 'Ben', projects: 5, kind: 'design', team: 'Product' }, { from: 'Ada', to: 'Chen', projects: 3, kind: 'review', team: 'Product' },
      { from: 'Ben', to: 'Chen', projects: 2, kind: 'design', team: 'Product' }, { from: 'Chen', to: 'Dara', projects: 4, kind: 'build', team: 'Product' },
      { from: 'Dara', to: 'Eli', projects: 6, kind: 'build', team: 'Platform' }, { from: 'Dara', to: 'Fay', projects: 2, kind: 'review', team: 'Platform' },
      { from: 'Eli', to: 'Fay', projects: 3, kind: 'build', team: 'Platform' }, { from: 'Eli', to: 'Gus', projects: 1, kind: 'support', team: 'Platform' },
      { from: 'Ben', to: 'Gus', projects: 1, kind: 'support', team: 'Product' }, { from: 'Hana', to: '', team: 'Data' }
    ]
  },
  check(spec, ctx) {
    const { nodes, links, skipped } = networkModel({ ...spec, data: ctx.rows })
    if (skipped) ctx.issues.push({ severity: 'warning', code: 'links_skipped', path: 'from', message: 'Rows with no `from`, that start and end at the same node, or (with a `value` column) have no positive number are skipped.' })
    if (!nodes.length) ctx.issues.push({ severity: 'error', code: 'no_nodes', path: 'from', message: 'No row names a node, so there is nothing to draw.', hint: 'Check the from and to columns.' })
    if (nodes.length > MAX_NODES) ctx.issues.push({ severity: 'error', code: 'too_many_nodes', path: 'from', message: `A network graph can show at most ${MAX_NODES} nodes; this has ${nodes.length}.`, hint: 'Merge small nodes into "Other", or keep the strongest links.' })
    if (links.length > MAX_LINKS) ctx.issues.push({ severity: 'error', code: 'too_many_links', path: 'data', message: `A network graph can show at most ${MAX_LINKS} links.` })
  },
  compile,
  describe(spec, env) {
    const { nodes, links } = networkModel(spec)
    if (!nodes.length) return `${lead(spec, 'Network graph')} No nodes.`
    const f = formatter(spec, env.locale)
    const { degree } = strengths(nodes.length, links)
    let busy = 0
    for (let i = 1; i < nodes.length; i++) if (degree[i] > degree[busy]) busy = i
    let t = `${lead(spec, 'Network graph')} ${nodes.length} nodes, ${links.length} links.`
    if (!links.length) return t
    t += ` Most linked: ${clip(nodes[busy].name, 30)} (${degree[busy]} ${degree[busy] === 1 ? 'link' : 'links'}).`
    if (typeof spec.value === 'string') {
      let big = links[0]
      for (const l of links) if (l.value > big.value) big = l
      t += ` Strongest link: ${clip(nodes[big.a].name, 30)} to ${clip(nodes[big.b].name, 30)} (${f(big.value)}).`
    }
    const groups = new Set(nodes.map(q => q.group).filter(g => g !== ''))
    if (groups.size) t += ` ${groups.size} ${groups.size === 1 ? 'group' : 'groups'}.`
    return t
  }
}
