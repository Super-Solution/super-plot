# Super Plot React Native

Draw Super Plot specs in iOS and Android with the shared compiler and a
`react-native-svg` scene renderer. Mount the app inside
`GestureHandlerRootView` and pass the same JSON spec used by Super Plot Web.

```tsx
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { SuperPlot } from '@supersolutions/super-plot-react-native'

export function ReportChart() {
  return <GestureHandlerRootView style={{ flex: 1 }}>
    <SuperPlot spec={{
      type: 'line', title: 'Orders', x: 'day', y: 'orders',
      data: [{ day: 1, orders: 101 }, { day: 2, orders: 124 }]
    }} />
  </GestureHandlerRootView>
}
```

Install the React, React Native, SVG and Gesture Handler peers in your host
and rebuild the native app. Expo and bare React Native hosts use the same
binding. The package uses core text measurement and accepts the shared
theme, locale and spec vocabulary.

Tap a mark to read its tooltip. Touch interactions, chart data and the
legend use native views. For Chat, register the `plotCardRenderer` from
`@supersolutions/super-plot-react-native/card` in the host. The adapter
follows the planned Super Protocol `./chat-native` renderer contract.

ESM only: from CommonJS, `require()` fails with `ERR_PACKAGE_PATH_NOT_EXPORTED`; use `import`, or `await import('@supersolutions/super-plot-react-native')`.

## Web differences

| Feature | Native behavior |
| --- | --- |
| Maps and 3D | A notice explains that these chart types are unavailable on mobile. |
| Browser canvas, WebGL and HTML export | Native displays two-dimensional scenes using SVG. Use a headless core export or a host share action for exported media. |
| Fonts and layout | Core text widths are estimates. Compare long labels with the [native example](../../../examples/react-native). |

Apache-2.0. See [LICENSE](LICENSE) and [NOTICE](NOTICE).
