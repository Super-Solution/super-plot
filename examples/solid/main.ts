// Written without JSX so the examples need no Solid compiler; `<SuperPlot ... />` is the same call.
import { createComponent, createRoot, createSignal } from 'solid-js'
import { SuperPlot, type SelectEvent } from '@supersolutions/super-plot-solid'
import type { SuperPlot as Plot } from '@supersolutions/super-plot-web'
import { TYPES, specOf, type ChartType } from '../_shared/demo'

createRoot(() => {
  const [type, setType] = createSignal<ChartType>('bar')
  const [dark, setDark] = createSignal(false)
  let plot: Plot | null = null
  let dispose: (() => void) | undefined
  const el = <K extends keyof HTMLElementTagNameMap>(tag: K, text = '', props: Partial<HTMLElementTagNameMap[K]> = {}): HTMLElementTagNameMap[K] =>
    Object.assign(document.createElement(tag), { textContent: text }, props)
  const main = el('main'), row = el('div', '', { className: 'row' }), card = el('div', '', { className: 'card' })
  const exported = el('p', '', { id: 'exported' }), pre = el('pre', 'Click a bar or point.')
  const buttons = TYPES.map(t => el('button', t, { onclick: () => { setType(t); press(t) } }))
  const press = (now: ChartType): void => buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(TYPES[i] === now)))
  press('bar')
  row.append(...buttons,
    el('button', 'dark', { onclick: () => setDark(d => !d) }),
    el('button', 'export', { onclick: () => { exported.textContent = String(plot?.toSvg().startsWith('<svg')) } }),
    el('button', 'remove', { onclick: () => { dispose?.(); card.textContent = '' } }))
  createRoot(end => {
    dispose = end
    card.append(createComponent(SuperPlot, {
      get spec () { return specOf(type()) },
      get theme () { return dark() ? 'dark' as const : 'light' as const },
      style: { height: '100%' },
      ref: p => { plot = p },
      onSelect: (e: SelectEvent) => { pre.textContent = JSON.stringify(e.datum, null, 2) }
    }) as HTMLElement)
  })
  main.append(el('h1', 'Super Plot in Solid', { style: 'margin:0 0 12px;font-size:20px' } as never), row, card, exported, pre)
  document.getElementById('root')!.append(main)
})
