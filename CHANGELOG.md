# Changelog

All eight npm packages (`@supersolutions/super-plot-core`, `-web`, `-react`, `-vue`, `-svelte`, `-solid`, `-react-native`, `-chat-plugin`) share one version.

## 0.11.0

### Changed

- The chat plugin pins `@supersolutions/super-protocol` 0.8.0.
- Install lines, a first snippet and `llms.txt` in the packages' docs.

### Fixed

- The Svelte package's types resolve under `moduleResolution: node16`.

## 0.10.0

### Added

- **`@supersolutions/super-plot-vue`, `-svelte` and `-solid`**: `<SuperPlot>` for Vue 3.5+, Svelte 5+ and Solid 2, with every option and callback of the web class, a way to reach the chart itself (template ref, `bind:plot`, `ref`), and `/base` entries for small bundles. A reactive Vue spec and a `$state` Svelte spec redraw on deep changes. No React.
- `mountPlot(host, props)` in `-web`: mounts a chart that follows a component's props (`update`, `destroy`). The three new bindings are built on it.

## 0.9.1

### Changed

- `@supersolutions/super-plot-chat-plugin` depends on `@supersolutions/super-protocol` 0.6.0 (it was 0.4.2), the version Super Chat 0.11.0 uses, so a project with the plugin and Super Chat installs one copy of the protocol. The vendored copy of the protocol's `plot_card` cases is replaced with the cases of the published 0.6.0.

### Fixed

- **The chat card checks the plot inside it** (`@supersolutions/super-plot-chat-plugin`). `visualize` told a model `ok: true` for a card whose plot could not be drawn (a mistyped `type`, no rows, a column that does not exist) while the reader saw a red error box and the model wrote "the chart is above". The card kind now runs `validatePlot` and answers `ok: false` with the plot's own sentences, paths and "Did you mean", so the model corrects the spec in the same turn.

## 0.9.0

### Added

- **`network` chart** (`@supersolutions/super-plot-core`, group `/charts/hierarchy`): a node-link graph of who is linked to whom. `{ type: 'network', from, to, value?, label?, group?, directed?, data }`: a row is a link, a row with no `to` a lone node; `value` is the link strength (line width, pull, node size), `label` the text on the line, `group` the node colour and legend, `directed` an arrowhead at the `to` end. The picture is a function of the data: nodes start on a grid in the order they first appear and springs place them with no random numbers and no trigonometry, so `networkLayout` (exported from `/base`) gives the same points in the Go and Python ports, held equal by conformance and the fuzz. Names and link labels are drawn only where no circle, line or name is. At most 80 nodes and 300 links. Gallery specs `network-team` and `network-calls`. The chart and its layout add about 4 KB gzip to every bundle that registers all charts, so three size budgets rise by 3.8 to 4.1 KB (core full 143, web full 172.2, chat plugin 183.2) and one by 0.1 KB for its three UI strings (web base+bar+line 78.3).

## 0.8.5

### Added

- **`@supersolutions/super-plot-react-native`**: the native React binding for iOS and Android. It draws the same plot specs as the web bindings with `react-native-svg` and `react-native-gesture-handler` (both peer dependencies, with `react` and `react-native`), and depends only on `@supersolutions/super-plot-core`. No chart, validation or rendering behaviour of the other four packages changes; they move to 0.8.5 with it.

## 0.8.4

### Added

- **`endLabel`** (`@supersolutions/super-plot-core`, line charts): a small tag in each line's colour at its right end with the last value, formatted like the axis, as on a price chart. Room for the widest tag is kept right of the plot (the plot gets narrower by that much), and tags of lines that end close together are moved apart so they do not overprint. It is ignored with an `endlabel_ignored` warning when the chart has a right axis (`yRight`) or is stacked, and draws nothing on a `bare` chart. The code adds about 0.3 KB gzip, so three size budgets rise by 0.3 to 0.4 KB (core base+basic 65.3, with transforms 70.6, web full 168.3).

## 0.8.3

### Added

- **`fade`** (`@supersolutions/super-plot-core`, line and area charts): a wash under each line that is strongest at the line and fades to nothing at the foot, the look of a price or a balance. It is a vertical gradient of the series colour (SVG `linearGradient`, canvas `createLinearGradient`; a canvas context without one draws a flat wash). Under a line it fills to the bottom of the plot, not to zero, so a line that stays far from zero keeps its true axis. On an area chart it replaces the flat tint; on a stacked area it is ignored with a `fade_ignored_stacked` warning, since stacked layers must stay flat to be told apart. Gallery spec `line-fade`. The gradient code (SVG and canvas) adds about 0.4 to 0.9 KB gzip to every bundle that renders SVG, so their size budgets rise by 0.5 to 1.3 KB (core full 139, web full 167.9, chat plugin 178.9).

## 0.8.2

Found by running axe-core over every chart type (light and dark, 360 and 900 px wide). It reported 208 violations; it now reports none.

### Changed

- `@supersolutions/super-plot-chat-plugin` depends on `@supersolutions/super-protocol` 0.4.2 (it was 0.4.1), the version Super Chat 0.5.1 uses, so a project with the plugin and Super Chat still installs one copy of the protocol. The vendored copy of the protocol's `plot_card` cases (`tests/plugin/plot-card.cases.json`) is replaced with the cases of the published 0.4.2: the same inputs, one case more (65), and every refusal now also carries `issues` with a stable `code`. The chat plugin bundles the protocol, which grew, so its size budget rises to 177.6 KB gzip (measured 177.4, was 176.8). No chart or rendering behaviour changes.


### Fixed
-- **The examples in `docs/SPEC.md` are whole JSON documents again** (`@supersolutions/super-plot-core`, the generated spec page). The generator cut every example after 40 lines, so 28 of the 32 chart examples ended in the middle of a data row and could not be parsed or copied. Each example is now complete (one data row per line, at most 40 rows, long inline map geometry on one line), and a test parses and validates each one.

 **A long run of digits in a colour no longer takes time that grows with its square** (`@supersolutions/super-plot-core`). The number pattern in the colour reader (`rgb(0000…x, 0, 0)`) took seconds at 200,000 digits; it is one pass now and reads the same numbers.
- **`renderSvg` and `renderToSvg` (super-plot)** keep the file well-formed XML. A control character, U+FFFE or U+FFFF in a title, label or data value used to make the whole SVG fail to parse; each now becomes U+FFFD. An `idPrefix` with a quote, space or bracket used to end the attribute it was written into; anything but letters, digits and `_ . : -` now becomes `_`.

- **`sonify()` no longer throws on `maxNotes: 1` and no longer hands Web Audio a value it refuses** (`@supersolutions/super-plot-web`). `maxNotes: 1` (or `0`, a negative number or a fraction below 2) on a chart with several values threw `TypeError: Cannot read properties of undefined`: the even spacing divided by zero. It now plays the first value. `NaN` for `minFrequency`, `maxFrequency` or `volume`, or `Infinity` for the frequencies, made every note's pitch or the gain non-finite, which Web Audio rejects, so the call ended in a "Web Audio failed to start" warning; a `NaN` `maxNotes` removed the note limit. These now fall back to the defaults, and a frequency is held between 20 Hz and 20 kHz. Size budget: web full is 166.6 KB gzip, up from 166.5.

- **A chart near the 50,000-row limit draws, and does not stall.** `bar`, `box` and `bullet` with a few tens of thousands of categories threw `RangeError: Maximum call stack size exceeded`: the marks were handed to `push(...marks)` as call arguments, and the engine's stack holds about 120,000 of them (150,000 bars from 50,000 rows and three series). Every mark push now goes through `append`. Separately, `scatter` (with `series`), `bump`, `treemap` (with `group`), the bubble, column and flow maps, `scatter3d` and `beeswarm` looked each series or group up with `indexOf` or `filter` once per point, so a series, group or x per row cost 44 s (bump), 28 s (scatter), 16 s (treemap), 10 s (bubble map) and 6 s (scatter3d) at 50,000 rows on the main thread; they now take about half a second to a second. Found by scaling every chart type's catalog example to 50,000 rows, with repeated, unique and extreme values.
- **The example pages pass axe at phone and desktop width, light and dark** (examples only, no package change). The Maps page was 716 px wide on a 360 px phone (the import form's `<select>` could not shrink below its longest option), the examples index had no `<main>`, and the React page had no heading.
- **Size budget.** The chat plugin's budget is 176.8 KB gzip, up from 176.6 (the `append` helper is a few dozen bytes per bundle). The web base (no chart) budget is 51.5 KB gzip, up from 51: the digit clamp and the own-entry lookups above add about 0.1 KB.
- **A category called `constructor`, `__proto__` or `toString` no longer crashes the chart.** Colours, dashes, line widths, curves, splits and series labels are plain objects in the spec, and the renderers looked a series up in them with `o[key]`, so a data value such as `constructor` found `Object.prototype.constructor`, a function, where a colour string belonged. `beeswarm`, `waffle`, `sankey`, `chord`, `violin`, `box`, `bullet`, `gauge` and `line` (with `splits`, `widths` or `curves`) threw `out.replace is not a function` or `is not iterable` as soon as the spec had a `colors` object (even an empty one). The lookups now read only what the spec itself holds. Found by generating specs from `plot-spec-v1.schema.json`: 20,000 specs, 0 throws, 0 non-finite numbers after the fix.
- **An axis over a very small span no longer throws.** Ticks over a range such as `1e-200 … 2e-200` need more decimals than `Intl.NumberFormat` accepts (0–20), so `renderToSvg`, `plot_render_svg` and the chart component threw a `RangeError` instead of drawing. The digit counts are now clamped to that range before formatting.
- **A chart whose marks take keyboard focus is a labelled group, not an image.** The root `<svg>` was `role="img"` with focusable marks inside it, which screen readers cannot reach (axe `nested-interactive`). It is now `role="group"` with the same title and description; a chart with nothing focusable, and every static `renderToSvg` of a non-interactive scene, stays `role="img"`.
- **The tooltip is a tooltip only while it shows.** The empty hidden `<div class="sp-tip" role="tooltip">` had no accessible name (axe `aria-tooltip-name`). `role="tooltip"` is set when it shows and removed when it hides.

### Tests

- `tests/web/tooltip.test.ts`: both cases above.


Found by a QA pass that fed every chart type hostile inputs (about 8,000 random mutations of the example specs, odd sizes and locales, and 200 browser mount/resize/dispose cycles). Nothing here adds an option.

### Fixed

- **A width or height of `NaN` no longer hangs or draws NaN.** A size measured from a container with no size is `NaN`; `clamp(NaN)` stayed `NaN`, so the area, scatter, histogram and beeswarm charts never returned (a stuck tab) and the other charts drew paths made of `NaN`. A size that is not a number now means "not given": the default width and height are used.
- **A locale `Intl` rejects no longer throws.** `renderToSvg(spec, { locale: '' })`, or any string `Intl` refuses, threw a `RangeError` from the number formatter in five chart types. The locale falls back to `en` once, where the options are read.
- **Ticks and nice domains survive extreme spans.** An axis from -1e308 to 1e308 built an endless tick array (14 s, then `RangeError: Invalid array length`); a span of 1e-320 asked `toFixed` for more than 100 digits and threw; rounding the top of 1.7e308 up to a multiple of the step overflowed to `Infinity`. `linearTicks` and `niceDomain` halve before they subtract when the span overflows, cap the digits at 100, give the two ends when a step would loop for ever, and keep the data's own end when rounding would overflow. The Go and Python ports have the same guards.
- **A number beyond ±1e300 counts as missing.** Sums, spans and midpoints of such values overflow to `Infinity`, and `scatter3d`, `surface` and `sankey` drew `NaN` and `Infinity`. `toNumber` (and its Go and Python twins) now returns `null` for them, so they are skipped and reported like text or `NaN`. The 3D box normalisation and the surface cell midpoint also halve before they subtract and add, so they cannot overflow below that limit (the results for ordinary values are bit-for-bit the same).

### Tests

- `tests/core/robustness.test.ts`: the cases above for every chart type. The Go and Python ports pass `npm run test:ports`.

## 0.8.1

### Changed

- `@supersolutions/super-plot-chat-plugin` depends on `@supersolutions/super-protocol` 0.4.1 (it was 0.3.0), the version Super Chat 0.5.0 uses, so a project with the plugin and Super Chat no longer installs two copies of the protocol. No chart, validation or rendering behaviour changes; the four npm packages move to 0.8.1 together. The Go and Python ports are unchanged and stay at 0.8.0. The vendored copy of the protocol's `plot_card` cases (`tests/plugin/plot-card.cases.json`) is replaced with protocol 0.4.1's: the inputs are the same and six refusals now carry the longer, nested example in `expected` that 0.4.1 returns.

## 0.8.0 (2026-11-25)

### Added

- Chart `chord` (in `/charts/hierarchy`): flows between groups as arcs and ribbons on a circle, `{ type: 'chord', from, to, value }`. The layout is deterministic by construction, with no force simulation and no random numbers: arcs follow the order the groups first appear in the data, and ribbons sit inside each arc ordered by the group at their other end. `chordLayout(flows)` (core `/base`) is the exact algorithm; it is ported to Go and Python and its numbers are in `conformance/plot.v1.json`. Validation (`flows_skipped`, `no_flows`, `too_many_nodes` over 24, `too_many_links` over 300) and the description are in step in both ports. `docs/COMPETITIVE.md` moves chord from open to built.
- Scatter `jitter` (0 to 20 px) and `jitterAxis` (`x`, `y`, `both`): a deterministic nudge so points on the same spot show. The offset is `jitterUnit(index, axis)` of the row's position in the data (the murmur3 finaliser; exported from core, ported to Go and Python, numbers in `conformance/plot.v1.json`), so the same data draws the same bytes and hiding a series moves nothing. Only the drawing moves; the datum, tooltip, description and table keep the true values, and the description says the dots are nudged. Warnings `jitter_ignored` (with `density: "hex"` or `order`) and `jitter_axis_ignored`. New gallery spec `scatter-jitter`.
- `plot_suggest` and `suggestPlots({ rows | columns, intent?, max?, includeData? })` (`core/base`): which charts fit a table, as validated specs with a stable rule `code`, a score, why it fits and what to check. Twelve fixed, versioned rules (`SUGGEST_RULES`, `SUGGEST_VERSION`, listed in INTEGRATION.md) over a column profile (`profileColumns`): deterministic, no model, no DOM. A suggestion that would not validate against the rows is dropped (`suggestion_invalid`), identifier and free-text columns are skipped with an info issue. `chartCatalog()` entries gain `suggestedBy`; the chat plugin gains a read tool `plot_suggest` that reads a card's rows.
- Transform `window` op `ema`: the exponential moving average, `alpha = 2 / (frame + 1)` (`frame` is the span, default 3), starting from the first number; a missing cell yields `null` and the average carries on. Go, Python, conformance and `docs/SPEC.md` in step. `frame_ignored` now says it applies to movingMean and ema.
- Narrow-width rules, applied by the layout from the chart's width (no option): a title that does not fit takes a second line (Chinese and Japanese break between characters); wide category labels wrap over two lines before they are shortened (a horizontal bar chart's too, when its rows are tall enough); under 420 px one to four labelled annotations become numbers with a key under the plot; and a calendar whose days would get under 8 px is cut into rows of weeks (two on a phone) with its colour scale in a row beneath. `defaultHeight(type, width, spec)` takes the spec, and `ChartDef.height` lets a chart ask for a taller default box.
- `renderToSvg(spec, { onInvalid: 'placeholder' })`: an invalid spec (no data, an unknown column) comes back as an SVG that names the first error, its path and code, with every error in `<desc>`, instead of a `PlotSpecError`. The default is still to throw. New UI string `chartUnavailable`.
- Pie and donut validation warnings with stable codes: `pie_no_positive` (nothing positive to draw; the chart now says "No positive values to show", string `noPositive`, and its description says nothing is drawn), `zero_slices` (a slice with a total of 0 has no angle and sits in the legend only) and `negative_slices`, which now comes from `validatePlot` (so `plot_validate` and the Go and Python ports report it) instead of only from drawing. Go, Python and conformance cases in step.

### Changed

- Dev tooling: vitest 3.2 to 5.1.2 (with vite pinned to ^7.3.8, which vitest 5 accepts but npm would otherwise resolve to vite 8, whose esbuild peer conflicts with the build's). `npm audit` goes from 3 advisories (1 moderate, 2 critical, all in vitest, `@vitest/mocker` and `tinypool`) to 0. Nothing shipped changes. The size tables in README and INTEGRATION.md are measured again with `npm run size` (they had fallen behind); the budgets in `scripts/size.mjs` are raised to match what this release measures.
- A bar category with no number (null, `NaN`, text) is described as missing (`Missing: b (no value, so not counted above)`) and left out of the highest, lowest and total; it was counted as 0 ("Lowest: b (0)"). Ports and conformance in step.
- `renderToSvg` (and `renderSvg`) no longer write the same element ids for every chart. The default id prefix is `sp` plus a hash of the drawing, so two charts on one page do not share `sp-t` / `sp-d` (an `aria-labelledby` that points at another chart's title reads the wrong chart). The same spec still writes the same bytes; `idPrefix` still names the ids yourself, and `hydrate: true` output is unchanged.

## 0.7.0 (2026-11-22)

### Added

- The chat plugin's card fits where the host shows it (super-protocol 0.4 placements): it fills a side panel (`panel`, at least 320 px, ignoring `height`), and in a document (`document`) it is drawn without the entrance animation. The manifest declares a `panel` capability for `super.plot`. Moving between places keeps the plot. Hosts without placements see no change.

## 0.6.0 (2026-11-22)

### Added

- Scatter `order`: a column that joins each series' points by a line, from the lowest value to the highest (a connected scatter, such as a cycle over time). A row without a value stays a dot off the line; `density: "hex"` ignores it with a warning.
- Region annotations: `{xFrom, xTo, yFrom, yTo, label, tone}` shades a rectangle between two values on each axis, and a side left out runs to the edge of the plot, so one corner makes a quadrant. Numeric and time axes; skipped with a warning on a category axis or when wholly outside the plot. Described as "Shaded: ...".
- Number formats: a `prefix^` before any format (`NT$^integer`, `£^fixed:2`), printed before the digits and after a minus sign, at most 8 characters. Pairs with the existing `~suffix`. Validation, JSON Schema, the Python and Go ports and conformance cases are in step.

## 0.5.0 (2026-11-21)

### Added

- Number formats: `currency:CODE:compact` ($1.2B), `:narrow` for the narrow currency symbol ("$", not "US$" in Chinese), `percent:N` (exactly N decimals) and a `~suffix` after any format (`integer~ days` shows 92 days). Validation, JSON Schema, the Python and Go ports (and the currency table, which now carries narrow symbols) and conformance cases are in step.

## 0.4.0 (2026-11-21)

### Added

- `notes` on line and area charts: series name to the name of a text column. That row's text is added to the series' tooltip line at its x, or stands in for the value where it is missing (a reason a figure is not given).

## 0.3.0 (2026-11-20)

### Added

- `splits` on line and area charts: series name to a list of x values at which only that series is cut (a series break), alongside `splitAt` which cuts every series.

## 0.2.0 (2026-11-20)

### Added

- `dashes` on line charts: series name to `solid`, `dashed`, `dotted` or `dashdot`. The legend swatch follows the style. Validation, JSON Schema, the Python and Go ports and conformance cases are in step.
- `yReverse` and `rightReverse` on line charts: draw a value axis upside down. Refused together with `yBreak`.
- `widths` on line charts: series name to line width in px (0.5 to 8).
- `curves` on line charts: series name to `linear`, `smooth` or `step`, overriding `curve` for that series.
- `splitAt` on line and area charts: x values at which lines are cut, so nothing is drawn across a change of definition.
- `bare` on cartesian charts: marks only, no axes, labels, title or legend, so a chart can be a small trend in a table cell (a sparkline). A bare chart may be as small as 24 x 16 px.

## 0.1.0

The first published version. The local milestones before it (numbered 0.1.0 to 0.4.0 at the time, never published)
are called rounds 1 to 6 in the docs; see the History table in the README.

### Added

- 31 chart types and maps from one JSON spec: validation with coded issues, a serializable scene, SVG, canvas and
  WebGL rendering, a plain-language description and a JSON Schema (`docs/SPEC.md`).
- Packages: `super-plot-core` (no DOM), `super-plot-web` (`SuperPlot` class and the `<super-plot>` element),
  `super-plot-react`, and `super-plot-chat-plugin` (the super-protocol `super.plot` card and six agent tools).
- Per-chart imports: `/base` plus chart groups (`/charts/basic`, `business`, `stats`, `maps`, `hierarchy`, `3d`,
  `text`) and registrable transform steps (`/transforms`); the canvas renderer loads on demand.
- Card references (`ref:<card>?x=...`), `resolveRef`, `plot.highlight()` / `plot.reveal()` and agent annotations.
- Default theme from the Super Solution design system (violet-led series palette, own dark steps, `accent` for
  assistant annotations); the TradingView look stays as the `tradingview` / `tradingview-dark` themes.

### Requirements

- Node >= 22. React binding: React 18 or 19 as a peer. The chat plugin pins `@supersolutions/super-protocol` 0.3.0.

### Licence

- Apache-2.0, © SUPER SOLUTION LABS INC.
