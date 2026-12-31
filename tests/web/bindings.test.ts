// @vitest-environment jsdom
// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 SUPER SOLUTION LABS INC
import '@supersolutions/super-plot-core'
import { describe, expect, it, vi } from 'vitest'
import { mountPlot, SuperPlot as Plot } from '@supersolutions/super-plot-web/base'
import { createApp, h, nextTick, reactive, ref } from 'vue'
import { SuperPlot } from '@supersolutions/super-plot-vue'

const spec = (title: string) => ({ type: 'bar', title, x: 'a', y: 'b', data: [{ a: 'x', b: 3 }] })
const titleOf = (host: Element) => host.querySelector('svg title')?.textContent

describe('mountPlot', () => {
  it('redraws only for a new spec or changed options, and calls the latest callback', () => {
    const host = document.body.appendChild(document.createElement('div'))
    const setSpec = vi.spyOn(Plot.prototype, 'setSpec')
    const setOptions = vi.spyOn(Plot.prototype, 'setOptions')
    const first = spec('One'), second = vi.fn()
    const mounted = mountPlot(host, { spec: first, theme: 'light', toolbar: ['png'], onRender: () => {} })
    mounted.update({ spec: first, theme: 'light', toolbar: ['png'], onRender: second })
    expect(setSpec).not.toHaveBeenCalled()
    expect(setOptions).not.toHaveBeenCalled() // an inline array of the same value is not a change
    mounted.update({ spec: spec('Two'), theme: 'dark', toolbar: ['png'], onRender: second })
    expect(titleOf(host)).toBe('Two')
    expect(setOptions).toHaveBeenCalledTimes(1)
    expect(second).toHaveBeenCalled()
    mounted.destroy()
    expect(host.querySelector('svg')).toBeNull()
    host.remove()
    vi.restoreAllMocks()
  })
})

describe('Vue binding', () => {
  it('follows deep changes of a reactive spec and exposes the chart', async () => {
    const host = document.body.appendChild(document.createElement('div'))
    const live = reactive(spec('One'))
    const chart = ref<{ plot: Plot | null } | null>(null)
    const app = createApp(() => h(SuperPlot, { spec: live, ref: chart, class: 'mine' }))
    app.mount(host)
    await nextTick()
    expect(titleOf(host)).toBe('One')
    expect(host.querySelector('.mine .sp-root')).not.toBeNull()
    live.title = 'Changed'
    await nextTick()
    expect(titleOf(host)).toBe('Changed')
    expect(chart.value?.plot).toBeInstanceOf(Plot)
    app.unmount()
    expect(host.querySelector('svg')).toBeNull()
    host.remove()
  })
})
