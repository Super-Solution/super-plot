# React Native QA

2026-12-07 (UTC+8). The packed Expo example uses the deterministic fixtures
in `examples/react-native/index.tsx`.

## Follow-up for review

- Android pinch commits the last two-finger viewport. The underlying gesture
  handler reports one pointer when the first finger lifts.
- The native imperative handle validates date epochs, logarithmic ranges,
  and categories against the active axes. Input dimensions are checked before
  they reach the native layout.
- The final visible legend series stays on. Its control exposes the disabled
  state to accessibility services.

The build passed all 13 size budgets. The native package measured 125.0 KiB
gzip with its platform peers external. Five packages passed the package check.
The generated spec and conformance are current. Go tests, Go vet, Python
conformance and all 47 native unit tests passed.

The concurrent unit run hit timing limits in existing Core and Web tests on
Windows. The serial suite and focused reruns covered all 1,030 unit tests
at their original limits. The last Core large-data case passed on its own
after Chromium exited. The standard Chromium suite passed 46 tests and
skipped its two opt-in pixel comparisons.

Both opt-in comparisons exceeded the Linux snapshot tolerance on this Windows
host. In the same Chromium environment, the untouched PR base (`1fd0503`) and
this branch (`f177147`) produced identical pixels across all 130 light and dark
gallery screenshots. Both revisions reproduced the same difference from each
of the 36 affected Linux baseline images (1.76%–64.21%).

| Artifact | SHA-256 |
| --- | --- |
| `supersolutions-super-plot-core-0.8.4.tgz` | `25a8dd2c50b1184bf6059a2c8aaf819ad67aba4cec98d66629291107596830f4` |
| `supersolutions-super-plot-react-native-0.8.4.tgz` | `381759dc8cff89c017952841792300aecf50b85b13eac9ce5a6182781d941f9e` |

The final archives passed both Android and iOS Hermes export in Expo SDK 58.
The Android API 37 x86_64 emulator used the previous local release host with
the updated Hermes bundle and a QA signature. APK SHA-256
`ab711931f46f65dce5eb816d1214f0dca609865d261de23677d68620a6fb0a38`.
The final bundle passed tap details, long-press crosshair, zoom and reset,
brush and clear, legend toggle, scatter, heatmap, original row values, the map
notice, and the native card title and alternative text.

A bare React Native 0.88.1 app with no Expo dependency built a Hermes release
APK and opened the packed Plot screen on the same emulator. APK SHA-256
`446c8182fce2eee26dabc09a5df3943137a63c8420904395c35a98b090432616`.
The Expo host also kept the chart and map notice readable at 1.6 font scale.

## Previous Expo acceptance run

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

The outstanding platform checks are iOS runtime, an injected two-finger
gesture trace, a physical-device frame trace, and a complete TalkBack and
VoiceOver walkthrough.
