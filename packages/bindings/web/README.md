# @supersolutions/super-plot-web

Mounts a Super Plot spec in the browser: resizes with its host, hover dimming, tooltip, crosshair on line charts,
legend toggle (mouse and keyboard), entrance animation (off under reduced motion), `toSvg()` and `toPng()`.

```ts
import { SuperPlot } from '@supersolutions/super-plot-web'
const plot = new SuperPlot(host, spec, { theme: 'auto', onSelect, onIssues, onHiddenChange })
plot.setSpec(next); plot.setOptions({ theme: 'dark' }); plot.dispose()
```

Dense charts switch to canvas by themselves (`renderer: 'auto'`, above `canvasAbove` data marks, default 4,000); force one with `renderer: 'svg' | 'canvas' | 'webgl'`. Above `webglAbove` dots (default 20,000), and for 3D maps, `auto` uses WebGL when the device has a hardware GPU (never on a software rasteriser) and falls back to canvas without it. Hover, tooltip, legend toggle, keyboard access and `toPng()` work the same on both; `toSvg()` always exports SVG. `plot.getRenderer()` says which one is showing. The canvas renderer is a chunk loaded on demand: the first canvas chart on a page is drawn a moment after the constructor returns (`await plot.ready()`), and until then the plot keeps what it showed.

For a smaller bundle import `@supersolutions/super-plot-web/base` and register the charts you draw from core (`registerCharts(basicCharts)` from `@supersolutions/super-plot-core/charts/basic`, and the other groups); the package root registers every chart and transform step.

An invalid spec shows a readable error panel (path, code, hint) instead of an empty box and calls `onIssues`.

ESM only: from CommonJS, `require()` fails with `ERR_PACKAGE_PATH_NOT_EXPORTED`; use `import`, or `await import('@supersolutions/super-plot-web')`.

## Web component and no-bundler use

```html
<script src="super-plot.global.js"></script>
<super-plot theme="auto" spec='{"type":"donut","label":"source","value":"n","data":[...]}'></super-plot>
```

Events: `plot-select` (detail: datum, series, tip), `plot-issues` (detail: issues), `plot-hover`, `plot-render`, `plot-zoom`, `plot-brush`, `plot-camera`. Set `spec` and `options` as properties (objects) or `spec`, `theme`, `locale`, `renderer`, `toolbar`, `sync` as attributes. Works in Vue, Svelte and Angular as is (examples in `docs/INTEGRATION.md`).

Opt-in extras: `sync` (linked hover, zoom and brush across charts), `tooltipFormat`, `toolbar` (PNG, SVG, CSV, data table, reset, sound), `toCsv()`, `sonify()`, and hydration of `renderToSvg(spec, { hydrate: true })` markup.
Browser only: the constructor touches the DOM. On the server use `renderToSvg` from core.
