# @supersolutions/super-plot-solid

`<SuperPlot>` for Solid 2. No React is installed or used.

```bash
npm install @supersolutions/super-plot-solid
```

ESM only: from CommonJS, `require()` fails with `ERR_PACKAGE_PATH_NOT_EXPORTED`; use `import`, or `await import('@supersolutions/super-plot-solid')`.

```tsx
import { createSignal } from 'solid-js'
import { SuperPlot } from '@supersolutions/super-plot-solid'

const data = [{ month: 'Jul', revenue: 120 }, { month: 'Aug', revenue: 138 }]

export function Revenue() {
  const [type, setType] = createSignal<'bar' | 'line'>('bar')
  return <>
    <SuperPlot spec={{ type: type(), x: 'month', y: 'revenue', data }} theme="auto" style={{ height: '320px' }} onSelect={e => console.log(e.datum)} />
    <button onClick={() => setType('line')}>Line</button>
  </>
}
```

Every option of the web `SuperPlot` is a prop, and every callback is a prop with its own name. A new `spec` object
redraws; for a store pass `snapshot(store)`. `ref={plot => ...}` hands you the chart itself (`toSvg()`, `toPng()`,
`highlight()`), and `null` when it goes.

For a smaller bundle import from `@supersolutions/super-plot-solid/base` and register only the chart types you use.
It draws in the browser only.
