# @supersolutions/super-plot-svelte

`<SuperPlot>` for Svelte 5 or newer. No React is installed or used.

```bash
npm install @supersolutions/super-plot-svelte
```

ESM only: from CommonJS, `require()` fails with `ERR_PACKAGE_PATH_NOT_EXPORTED`; use `import`, or `await import('@supersolutions/super-plot-svelte')`.

```svelte
<script lang="ts">
  import { SuperPlot, type SelectEvent } from '@supersolutions/super-plot-svelte'

  let spec = $state({ type: 'bar', x: 'month', y: 'revenue', data: [{ month: 'Jul', revenue: 120 }, { month: 'Aug', revenue: 138 }] })
  let plot = $state(null)
</script>

<SuperPlot {spec} bind:plot theme="auto" style="height: 320px" onSelect={(e: SelectEvent) => console.log(e.datum)} />
<button onclick={() => (spec.type = 'line')}>Line</button>
<button onclick={() => console.log(plot?.toSvg())}>SVG</button>
```

Every option of the web `SuperPlot` is a prop, and every callback is a prop with its own name (`onSelect`, `onHover`,
`onZoom`, `onBrush`, `onHiddenChange`). A `$state` spec redraws on deep changes. `bind:plot` is the chart itself, for
`toPng()`, `getScene()` or `highlight()`.

The component ships as Svelte source, so your app's Svelte compiler builds it. For a smaller bundle import from
`@supersolutions/super-plot-svelte/base` and register only the chart types you use. It draws in the browser.
