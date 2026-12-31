import { createApp, defineComponent, h, shallowRef } from 'vue'
import { SuperPlot, type SelectEvent, type SuperPlotExposed } from '@supersolutions/super-plot-vue'
import { TYPES, specOf, type ChartType } from '../_shared/demo'

const App = defineComponent(() => {
  const type = shallowRef<ChartType>('bar')
  const spec = shallowRef(specOf('bar'))
  const dark = shallowRef(false)
  const shown = shallowRef(true)
  const picked = shallowRef<SelectEvent | null>(null)
  const exported = shallowRef('')
  const chart = shallowRef<SuperPlotExposed | null>(null)
  return () => h('main', [
    h('h1', { style: 'margin:0 0 12px;font-size:20px' }, 'Super Plot in Vue'),
    h('div', { class: 'row' }, [
      ...TYPES.map(t => h('button', { 'aria-pressed': type.value === t, onClick: () => { type.value = t; spec.value = specOf(t) } }, t)),
      h('button', { 'aria-pressed': dark.value, onClick: () => { dark.value = !dark.value } }, 'dark'),
      h('button', { onClick: () => { exported.value = String(chart.value?.plot?.toSvg().startsWith('<svg')) } }, 'export'),
      h('button', { onClick: () => { shown.value = !shown.value } }, 'remove')
    ]),
    h('div', { class: 'card' }, shown.value
      ? [h(SuperPlot, { ref: chart, spec: spec.value, theme: dark.value ? 'dark' : 'light', onSelect: (e: SelectEvent) => { picked.value = e }, style: 'height:100%' })]
      : []),
    h('p', { id: 'exported' }, exported.value),
    h('pre', picked.value ? JSON.stringify(picked.value.datum, null, 2) : 'Click a bar or point.')
  ])
})

createApp(App).mount('#root')
