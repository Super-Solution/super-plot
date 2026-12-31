// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 SUPER SOLUTION LABS INC
import {
  camelize, computed, defineComponent, h, isProxy, onBeforeUnmount, onMounted, onUpdated, shallowRef, toRaw, useTemplateRef,
  type DefineSetupFnComponent, type HTMLAttributes
} from 'vue'
import { mountPlot, type MountPlotProps, type PlotMount, type SuperPlot as Plot } from '@supersolutions/super-plot-web/base'

export type { BrushSelection, DrawTarget, MountPlotProps, RenderEvent, SelectEvent, SonifyController, SonifyOptions, SuperPlotOptions, SyncOptions, TipContent, ToolbarItem, TransitionOptions, ZoomRange } from '@supersolutions/super-plot-web/base'

export type SuperPlotProps = MountPlotProps & Pick<HTMLAttributes, 'class' | 'style' | 'id'>
/** What a template ref on `<SuperPlot>` gives you: `chart.value?.plot?.toPng()`. `null` until mounted. */
export interface SuperPlotExposed { readonly plot: Plot | null }

/** Options that are on when written without a value: `<SuperPlot navigator />`. */
const FLAGS: ReadonlySet<string> = new Set(['animate', 'transition', 'tooltip', 'interactive', 'dataTable', 'toolbar', 'navigator', 'drill', 'announce', 'printLight'])
const ON_ELEMENT = /^(class|style|id|data-.*|aria-.*)$/
/** Compared by value, so a copy per render is safe and a mutated reactive array or object is seen. */
const DEEP: ReadonlySet<string> = new Set(['sync', 'toolbar', 'strings', 'transition', 'hidden'])

/** A plain copy of a reactive value. Reading it through the proxy is what makes a deep change redraw. */
function plain (value: unknown): unknown {
  if (Array.isArray(value)) return value.map(plain)
  if (value !== null && typeof value === 'object' && (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null)) {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, plain(item)]))
  }
  return isProxy(value) ? toRaw(value) : value
}

/**
 * `<SuperPlot :spec="spec" @select="..." />`: a thin binding over the web mount. A reactive `spec` redraws on deep
 * changes; a plain one redraws when you replace it. It draws in the browser; the server renders an empty `div`.
 */
export const SuperPlot = /* @__PURE__ */ defineComponent({
  name: 'SuperPlot',
  inheritAttrs: false,
  props: ['spec'],
  setup (props: { spec?: unknown }, { attrs, expose }) {
    const host = useTemplateRef<HTMLElement>('host')
    const mounted = shallowRef<PlotMount | null>(null)
    const spec = computed(() => isProxy(props.spec) ? plain(props.spec) : props.spec)
    let latest = {} as MountPlotProps

    const read = (): Record<string, unknown> => {
      const options: Record<string, unknown> = {}
      const element: Record<string, unknown> = {}
      for (const [key, value] of Object.entries(attrs)) {
        if (ON_ELEMENT.test(key)) { element[key] = value; continue }
        const option = camelize(key)
        options[option] = value === '' && FLAGS.has(option) ? true : DEEP.has(option) ? plain(value) : toRaw(value)
      }
      latest = { ...options, spec: spec.value }
      return element
    }

    onMounted(() => { mounted.value = mountPlot(host.value!, latest) })
    onUpdated(() => mounted.value?.update(latest))
    onBeforeUnmount(() => { mounted.value?.destroy(); mounted.value = null })
    expose({ get plot () { return mounted.value?.plot ?? null } })

    // Reading the props while rendering is what makes a change to them render, and so update, again.
    return () => h('div', { ...read(), ref: 'host' })
  }
}) as unknown as DefineSetupFnComponent<SuperPlotProps>
