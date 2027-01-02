# @supersolutions/super-plot-vue

`<SuperPlot>` for Vue 3.5 or newer. No React is installed or used.

```bash
npm install @supersolutions/super-plot-vue
```

ESM only: from CommonJS, `require()` fails with `ERR_PACKAGE_PATH_NOT_EXPORTED`; use `import`, or `await import('@supersolutions/super-plot-vue')`.

```vue
<script setup lang="ts">
import { shallowRef } from 'vue'
import { SuperPlot, type SelectEvent } from '@supersolutions/super-plot-vue'

const spec = shallowRef({ type: 'bar', x: 'month', y: 'revenue', data: [{ month: 'Jul', revenue: 120 }, { month: 'Aug', revenue: 138 }] })
const picked = (e: SelectEvent) => console.log(e.datum)
</script>

<template>
  <SuperPlot :spec="spec" theme="auto" style="height: 320px" @select="picked" />
</template>
```

Every option of the web `SuperPlot` is an attribute (`theme`, `toolbar`, `navigator`, `:sync`), and every callback is an
event (`@select`, `@hover`, `@zoom`, `@brush`, `@hidden-change`). A new `spec` redraws; a `ref` or `reactive` spec also
redraws when you change it deeply. For large data use `shallowRef` and replace the object.

The chart itself, for `toSvg()`, `toPng()`, `getScene()` or `highlight()`:

```ts
const chart = useTemplateRef<SuperPlotExposed>('chart') // <SuperPlot ref="chart" ... />
chart.value?.plot?.toSvg()
```

For a smaller bundle import from `@supersolutions/super-plot-vue/base` and register only the chart types you use.
It draws in the browser; the server renders an empty `div` (use `renderToSvg` from core for a static server chart).
