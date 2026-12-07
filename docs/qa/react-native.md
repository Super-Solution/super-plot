# React Native QA

2026-12-07 (UTC+8). The packed Expo example uses the deterministic fixtures
in `examples/react-native/index.tsx`.

| Check | Result |
| --- | --- |
| Package and consumer | Five package manifests passed the package check. The standalone Expo consumer installed the Core and React Native tarballs and passed TypeScript. |
| Native and shared interaction tests | 63 passed. Coverage includes the 26 two-dimensional definitions, scene parity and shared gesture math. |
| Size | All 13 budgets passed on Node 24.12.0. Native measured 124.7 KiB gzip with its platform peers external. |
| Data contracts | Generated spec and conformance matched. Go, Go vet and Python passed. |
| Native card | Its registry entry and reference handle type-checked against a local Protocol #18 tarball and the Chat native registry. |
| Hermes | Android and iOS Metro exported a bundle using the packed native library and packed Core. |
| Android API 37 x86_64 | Verified a tap tooltip, a long-press crosshair, zoom and reset, brush and clear, legend selection, scatter and heatmap, original data values, the map notice, and the card title and alternative text. |
| Web regression | The existing unit failures during concurrent builds passed on serial retries. Chromium E2E reported 45 passed and 2 existing skips. The animation sampling case passed on an isolated retry. |

The native acceptance APK was a Hermes release variant with local signing
and R8 disabled for the Windows test host. APK SHA-256
`8a81fe017dfa26d4cbddea5818b896e34829d0626938fcfef9b0183b16d73454`.

Use [the example](../../examples/react-native/README.md) to reproduce the
native checks. Start on Line and inspect a mark, then try Zoom in, Reset
zoom, Select range, a legend item and the data table. Compare Scatter and
Heatmap, verify the Map notice and open the Card example.

The outstanding platform checks are iOS runtime, a bare React Native
consumer, a physical-device frame trace, and a complete TalkBack and
VoiceOver walkthrough.
