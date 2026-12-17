import { chartCatalog } from '@supersolutions/super-plot-core'

const rnd = (seed: number) => () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296)

/** Deterministic daily series (no network, no randomness between runs). */
function daily(days: number, start: string, seed: number, base: number, drift: number, noise: number): { date: string; value: number }[] {
  const r = rnd(seed)
  const t0 = Date.parse(start)
  let v = base
  return Array.from({ length: days }, (_, i) => {
    v += drift + (r() - 0.5) * noise
    return { date: new Date(t0 + i * 864e5).toISOString().slice(0, 10), value: Math.round(v * 100) / 100 }
  })
}

const by = (type: string): Record<string, unknown> => chartCatalog().find(c => c.type === type)!.example

export const gallery: { id: string; note: string; spec: Record<string, unknown> }[] = [
  { id: 'bar', note: 'Grouped bars from wide-form columns', spec: by('bar') },
  {
    id: 'bar-stacked', note: 'Stacked and sorted, horizontal, value labels',
    spec: {
      type: 'bar', title: 'Tickets resolved by team', subtitle: 'Last quarter', orientation: 'horizontal', stack: 'stack', sort: 'desc', labels: true,
      x: 'team', y: 'count', series: 'priority',
      data: [['Payments', 'High', 42], ['Payments', 'Normal', 118], ['Platform', 'High', 31], ['Platform', 'Normal', 96], ['Growth', 'High', 12], ['Growth', 'Normal', 64], ['Mobile', 'High', 27], ['Mobile', 'Normal', 73]].map(([team, priority, count]) => ({ team, priority, count }))
    }
  },
  {
    id: 'bar-normalized', note: '100% stacked: composition, not size',
    spec: {
      type: 'bar', title: 'Browser share by quarter', x: 'q', y: ['Chrome', 'Safari', 'Edge', 'Other'], stack: 'normalize', legend: 'bottom',
      data: [{ q: 'Q1', Chrome: 61, Safari: 19, Edge: 11, Other: 9 }, { q: 'Q2', Chrome: 60, Safari: 20, Edge: 12, Other: 8 }, { q: 'Q3', Chrome: 58, Safari: 22, Edge: 13, Other: 7 }, { q: 'Q4', Chrome: 57, Safari: 23, Edge: 14, Other: 6 }]
    }
  },
  { id: 'line', note: 'Dates detected automatically; reference line', spec: by('line') },
  {
    id: 'line-dense', note: '730 daily points, smooth curve, crosshair tooltip',
    spec: {
      type: 'line', title: 'Daily revenue', subtitle: 'USD, two years', x: 'date', y: 'value', curve: 'smooth', format: 'currency:USD', yLabel: 'Revenue',
      annotations: [{ axis: 'x', value: '2026-01-01', label: 'Pricing change', tone: 'warning' }],
      data: daily(730, '2025-01-01', 7, 1800, 4, 260)
    }
  },
  { id: 'area', note: 'Stacked areas over a numeric axis', spec: by('area') },
  { id: 'area-stream', note: 'Stream graph (stack: "center"): layers centred, so the value axis has no zero and no ticks', spec: { ...by('area'), title: 'Energy mix as a stream', stack: 'center' } },
  { id: 'scatter', note: 'Groups, bubble size and per-group trend', spec: by('scatter') },
  {
    id: 'scatter-log', note: 'Log axes, error bars and a LOESS trend',
    spec: (() => {
      const r = rnd(17)
      const data = Array.from({ length: 60 }, (_, i) => {
        const size = Math.round(10 ** (1 + (i / 60) * 3) * (0.8 + r() * 0.4))
        const ms = Math.round(4 * size ** 0.55 * (0.7 + r() * 0.6))
        return { size, ms, lo: Math.round(ms * 0.8), hi: Math.round(ms * 1.25) }
      })
      return { type: 'scatter', title: 'Query time by table size', subtitle: 'Synthetic data generated in the page; bars show the 80% interval', x: 'size', y: 'ms', xScale: 'log', yScale: 'log', yLower: 'lo', yUpper: 'hi', trend: 'loess', xLabel: 'Rows', yLabel: 'Milliseconds', data }
    })()
  },
  {
    id: 'line-band', note: 'Confidence band, a gap left open, a labelled point',
    spec: (() => {
      const r = rnd(5)
      const data = daily(60, '2026-03-01', 9, 120, 0.6, 6).map((d, i) => {
        const e = 6 + i * 0.15 + r() * 2
        return { date: d.date, forecast: i >= 30 && i < 34 ? null : d.value, lo: Math.round((d.value - e) * 10) / 10, hi: Math.round((d.value + e) * 10) / 10 }
      })
      return { type: 'line', title: 'Demand forecast', subtitle: 'Synthetic; the band is the 90% interval, no data for four days', x: 'date', y: 'forecast', yLower: 'lo', yUpper: 'hi', gaps: 'break', yLabel: 'Orders', annotations: [{ x: '2026-04-20', y: data[50].forecast as number, label: 'Promotion' }], data }
    })()
  },
  {
    id: 'lollipop', note: 'Lollipops with whiskers, sorted',
    spec: { type: 'bar', mark: 'lollipop', orientation: 'horizontal', sort: 'desc', labels: true, title: 'Satisfaction by team', subtitle: 'Mean score with 95% interval (invented)', x: 'team', y: 'score', yLower: 'lo', yUpper: 'hi', data: [['Support', 8.1, 7.6, 8.5], ['Sales', 7.4, 6.8, 7.9], ['Product', 7.9, 7.5, 8.3], ['Finance', 6.6, 5.9, 7.2], ['Ops', 7.0, 6.5, 7.6]].map(([team, score, lo, hi]) => ({ team, score, lo, hi })) }
  },
  {
    id: 'transform-window', note: 'fold and window steps: wide quarters to a running total per region',
    spec: { type: 'line', title: 'Cumulative revenue', subtitle: 'fold, then a running sum per region', x: 'quarter', y: 'total', series: 'region', data: [{ region: 'APAC', Q1: 120, Q2: 138, Q3: 151, Q4: 160 }, { region: 'EMEA', Q1: 98, Q2: 104, Q3: 99, Q4: 120 }], transform: [{ fold: { fields: ['Q1', 'Q2', 'Q3', 'Q4'], as: ['quarter', 'revenue'] } }, { window: { op: 'sum', field: 'revenue', as: 'total', groupBy: ['region'], sortBy: 'quarter' } }] }
  },
  {
    id: 'transform-index', note: 'index step: two regions of very different size, both start at 100, on one axis (the safer alternative to two axes)',
    spec: {
      type: 'line', title: 'Revenue growth by region', subtitle: 'Index, January = 100 (invented figures)', x: 'month', y: 'revenue', series: 'region', yLabel: 'Index (Jan = 100)',
      data: [['Jan', 4200, 310], ['Feb', 4350, 335], ['Mar', 4310, 372], ['Apr', 4520, 401], ['May', 4610, 446], ['Jun', 4700, 480]].flatMap(([month, big, small]) => [{ month, region: 'Americas', revenue: big }, { month, region: 'LATAM', revenue: small }]),
      transform: [{ index: { field: 'revenue', groupBy: ['region'] } }]
    }
  },
  {
    id: 'line-dual-axis', note: 'yRight: a second value axis, labelled in its series\' colour, "(right axis)" in the legend; validation adds a dual_axis note',
    spec: {
      type: 'line', title: 'Orders and conversion', subtitle: 'Weekly (invented figures)', x: 'week', y: 'orders', yRight: 'conversion', formatRight: 'percent', yLabel: 'Orders', yRightLabel: 'Conversion rate', rightDomain: [0, 0.05],
      data: [['2026-09-07', 1180, 0.031], ['2026-09-14', 1240, 0.032], ['2026-09-21', 1225, 0.029], ['2026-09-28', 1310, 0.034], ['2026-10-05', 1390, 0.036], ['2026-10-12', 1360, 0.033], ['2026-10-19', 1450, 0.037], ['2026-10-26', 1520, 0.039]].map(([week, orders, conversion]) => ({ week, orders, conversion }))
    }
  },
  {
    id: 'line-dashes', note: 'dashes: the plan is dashed, the measured series solid; the legend swatch is dashed too, so the two stay apart without colour',
    spec: {
      type: 'line', title: 'Revenue against plan', subtitle: 'Monthly, USD thousands (invented figures)', x: 'month', y: ['actual', 'plan'], format: 'compact', yLabel: 'Revenue', dashes: { plan: 'dashed' },
      data: [['2026-01-01', 118, 120], ['2026-02-01', 126, 128], ['2026-03-01', 121, 136], ['2026-04-01', 139, 144], ['2026-05-01', 147, 152], ['2026-06-01', 152, 160]].map(([month, actual, plan]) => ({ month, actual, plan }))
    }
  },
  {
    id: 'line-reversed-axis', note: 'yReverse: an axis drawn upside down for a measure where less is better; rank 1 is at the top',
    spec: {
      type: 'line', title: 'League table position', subtitle: 'Rank by month, 1 is best (invented figures)', x: 'month', y: 'rank', yReverse: true, yDomain: [1, 8], format: 'integer', yLabel: 'Rank',
      data: [['2026-01-01', 6], ['2026-02-01', 5], ['2026-03-01', 5], ['2026-04-01', 3], ['2026-05-01', 2], ['2026-06-01', 3]].map(([month, rank]) => ({ month, rank }))
    }
  },
  {
    id: 'line-fade', note: 'fade: a wash under the line, strongest at the line and gone at the foot; nothing is filled to zero, so the axis keeps its real range',
    spec: {
      type: 'line', title: 'Account balance', subtitle: 'Thousands, last 8 weeks (invented figures)', x: 'week', y: 'balance', fade: true, format: 'compact', yLabel: 'Balance',
      data: [['2026-09-07', 412], ['2026-09-14', 418], ['2026-09-21', 409], ['2026-09-28', 431], ['2026-10-05', 447], ['2026-10-12', 441], ['2026-10-19', 462], ['2026-10-26', 475]].map(([week, balance]) => ({ week, balance }))
    }
  },
  {
    id: 'line-widths', note: 'widths: the total is drawn heavier than the series it is made of',
    spec: {
      type: 'line', title: 'Orders by channel and in total', subtitle: 'Monthly, thousands (invented figures)', x: 'month', y: ['total', 'web', 'store'], format: 'compact', yLabel: 'Orders', widths: { total: 3.5, web: 1.25, store: 1.25 },
      data: [['2026-01-01', 30, 18, 12], ['2026-02-01', 34, 20, 14], ['2026-03-01', 31, 17, 14], ['2026-04-01', 40, 23, 17], ['2026-05-01', 43, 25, 18], ['2026-06-01', 47, 27, 20]].map(([month, total, web, store]) => ({ month, total, web, store }))
    }
  },
  {
    id: 'line-curves', note: 'curves: the policy rate steps at each decision while the measured series stays smooth',
    spec: {
      type: 'line', title: 'Inflation and the policy rate', subtitle: 'Percent (invented figures)', x: 'month', y: ['inflation', 'rate'], curve: 'smooth', curves: { rate: 'step' }, format: 'fixed:1', yLabel: 'Percent',
      data: [['2026-01-01', 3.1, 2.5], ['2026-02-01', 3.4, 2.5], ['2026-03-01', 3.8, 3], ['2026-04-01', 3.6, 3], ['2026-05-01', 3.2, 3.25], ['2026-06-01', 2.9, 3.25]].map(([month, inflation, rate]) => ({ month, inflation, rate }))
    }
  },
  {
    id: 'line-split', note: 'splitAt: the survey changed its wording in 2026-04, so the line is cut there instead of joining two definitions',
    spec: {
      type: 'line', title: 'Businesses using AI', subtitle: 'Percent (invented figures); the question changed in April', x: 'month', y: 'share', splitAt: ['2026-04-01'], format: 'fixed:1', yLabel: 'Percent',
      annotations: [{ axis: 'x', value: '2026-04-01', label: 'New wording' }],
      data: [['2026-01-01', 5.1], ['2026-02-01', 5.4], ['2026-03-01', 5.8], ['2026-04-01', 9.2], ['2026-05-01', 9.9], ['2026-06-01', 10.4]].map(([month, share]) => ({ month, share }))
    }
  },
  {
    id: 'line-splits', note: 'splits: only the named series is cut where its own definition changed; the other line runs on',
    spec: {
      type: 'line', title: 'Two surveys', subtitle: 'Percent (invented figures); only the first series changed its wording in April', x: 'month', y: ['survey a', 'survey b'], splits: { 'survey a': ['2026-04-01'] }, format: 'fixed:1', yLabel: 'Percent',
      data: [['2026-01-01', 5.1, 7.0], ['2026-02-01', 5.4, 7.3], ['2026-03-01', 5.8, 7.5], ['2026-04-01', 9.2, 7.9], ['2026-05-01', 9.9, 8.2], ['2026-06-01', 10.4, 8.6]].map(([month, a, b]) => ({ month, 'survey a': a, 'survey b': b }))
    }
  },
  {
    id: 'line-notes', note: 'notes: a column of text per point appears in the tooltip, here the reason a quarter has no figure',
    spec: {
      type: 'line', title: 'Revenue by quarter', subtitle: 'Millions (invented figures); hover the gap', x: 'quarter', y: ['revenue'], notes: { revenue: 'why' }, format: 'compact', yLabel: 'USD',
      data: [['2026-Q1', 410, ''], ['2026-Q2', null, 'Not given: one company has not filed'], ['2026-Q3', 455, 'restated'], ['2026-Q4', 470, '']].map(([quarter, revenue, why]) => ({ quarter, revenue, why }))
    }
  },
  {
    id: 'line-units', note: 'format: compact narrow dollars and a unit suffix, so a chart can say $1.2B and 92 days',
    spec: {
      type: 'line', title: 'Revenue and inventory days', subtitle: 'Invented figures', x: 'quarter', y: ['revenue'], yRight: ['days'], format: 'currency:USD:compact:narrow', formatRight: 'integer~ days', yLabel: 'Revenue', yRightLabel: 'Days of inventory',
      data: [['2026Q1', 41.2e9, 88], ['2026Q2', 44.8e9, 91], ['2026Q3', 47.5e9, 95], ['2026Q4', 52.1e9, 92]].map(([quarter, revenue, days]) => ({ quarter, revenue, days }))
    }
  },
  {
    id: 'chord-trade', note: 'arcs follow the order the groups first appear, so the same data is always the same picture; each direction is its own ribbon',
    spec: {
      type: 'chord', title: 'Trade between regions', subtitle: 'Exports, USD billions. Invented figures', from: 'from', to: 'to', value: 'billions', format: 'integer',
      data: [
        { from: 'Asia', to: 'Europe', billions: 120 }, { from: 'Europe', to: 'Asia', billions: 95 }, { from: 'Asia', to: 'Americas', billions: 150 },
        { from: 'Americas', to: 'Asia', billions: 70 }, { from: 'Europe', to: 'Americas', billions: 85 }, { from: 'Americas', to: 'Europe', billions: 110 },
        { from: 'Africa', to: 'Europe', billions: 45 }, { from: 'Europe', to: 'Africa', billions: 30 }, { from: 'Asia', to: 'Africa', billions: 40 }
      ]
    }
  },
  {
    id: 'network-team', note: 'nodes start on a grid in data order and are placed by springs with no random numbers, so the same data is always the same picture; colour is the team, line width the shared projects, names sit on the lines where there is room',
    spec: {
      type: 'network', title: 'Who works with whom', subtitle: 'Shared projects, last year. Invented figures', from: 'from', to: 'to', value: 'projects', label: 'kind', group: 'team',
      data: [
        { from: 'Ada', to: 'Ben', projects: 5, kind: 'design', team: 'Product' }, { from: 'Ada', to: 'Chen', projects: 3, kind: 'review', team: 'Product' },
        { from: 'Ben', to: 'Chen', projects: 2, kind: 'design', team: 'Product' }, { from: 'Chen', to: 'Dara', projects: 4, kind: 'build', team: 'Product' },
        { from: 'Dara', to: 'Eli', projects: 6, kind: 'build', team: 'Platform' }, { from: 'Dara', to: 'Fay', projects: 2, kind: 'review', team: 'Platform' },
        { from: 'Eli', to: 'Fay', projects: 3, kind: 'build', team: 'Platform' }, { from: 'Eli', to: 'Gus', projects: 1, kind: 'support', team: 'Platform' },
        { from: 'Ben', to: 'Gus', projects: 1, kind: 'support', team: 'Product' }, { from: 'Hana', to: '', team: 'Data' }
      ]
    }
  },
  {
    id: 'network-calls', note: 'directed: an arrowhead at the end each link points to; two links between the same pair (one each way) fan out as arcs',
    spec: {
      type: 'network', title: 'Which service calls which', subtitle: 'Requests per minute. Invented figures', from: 'caller', to: 'callee', value: 'rpm', directed: true, format: 'compact',
      data: [
        { caller: 'web', callee: 'api', rpm: 1200 }, { caller: 'api', callee: 'auth', rpm: 900 }, { caller: 'api', callee: 'db', rpm: 2400 }, { caller: 'api', callee: 'cache', rpm: 3100 },
        { caller: 'cache', callee: 'api', rpm: 800 }, { caller: 'worker', callee: 'db', rpm: 700 }, { caller: 'worker', callee: 'queue', rpm: 650 }, { caller: 'api', callee: 'queue', rpm: 400 }
      ]
    }
  },
  {
    id: 'scatter-jitter', note: 'jitter nudges stacked dots by a fixed offset so whole-number scores show; the data and the tooltip keep the true values',
    spec: {
      type: 'scatter', title: 'Satisfaction by tenure', subtitle: 'One dot per customer, scores rounded to whole numbers. Invented figures. Dots are nudged 7 px so those on one spot show',
      x: 'years', y: 'score', series: 'plan', jitter: 7, xLabel: 'Years as a customer', yLabel: 'Score (1 to 5)', xDomain: [0, 6], yDomain: [0, 6],
      data: Array.from({ length: 60 }, (_, i) => ({ years: 1 + (i * 3) % 5, score: Math.max(1, Math.min(5, 1 + ((i * 7 + (i % 3)) % 5))), plan: i % 2 ? 'Team' : 'Solo' }))
    }
  },
  {
    id: 'scatter-cycle', note: 'order joins the points in time order; four shaded regions make the quadrants; a prefix before the figure',
    spec: {
      type: 'scatter', title: 'Growth and inflation', subtitle: 'One point per year, joined in order. Invented figures', x: 'growth', y: 'inflation', order: 'year', label: 'year',
      xLabel: 'Growth (%)', yLabel: 'Inflation', format: '£^fixed:1', xDomain: [-2, 6], yDomain: [0, 6],
      annotations: [
        { xFrom: 2, yFrom: 3, label: 'Overheating', tone: 'warning' },
        { xTo: 2, yFrom: 3, label: 'Stagflation', tone: 'negative' },
        { xTo: 2, yTo: 3, label: 'Slowdown', tone: 'info' },
        { xFrom: 2, yTo: 3, label: 'Expansion', tone: 'positive' }
      ],
      data: [[2019, 2.1, 1.8], [2020, -1.6, 0.9], [2021, 5.2, 2.6], [2022, 3.8, 5.4], [2023, 1.2, 4.1], [2024, 1.9, 2.7], [2025, 2.6, 2.2]].map(([year, growth, inflation]) => ({ year: String(year), growth, inflation }))
    }
  },
  {
    id: 'line-bare', note: 'bare: marks only, the shape of a sparkline (set yDomain to fill the height)',
    spec: {
      type: 'line', title: 'Equity, last 12 weeks', x: 'week', y: 'equity', bare: true, yDomain: [96, 112], points: false,
      data: [100, 99, 101, 103, 102, 105, 104, 107, 106, 109, 108, 111].map((equity, i) => ({ week: i + 1, equity }))
    }
  },
  {
    id: 'bar-broken-axis', note: 'yBreak: one outlier cut short, with a zigzag gap, labels on both sides and real values in tooltips',
    spec: {
      type: 'bar', title: 'Requests by service', subtitle: 'Millions per day (invented figures); the axis is cut from 40 to 900', x: 'service', y: 'requests', yBreak: [40, 900], labels: true, yLabel: 'Requests (m)',
      data: [['Search', 960], ['Auth', 31], ['Billing', 12], ['Media', 24], ['Mail', 18]].map(([service, requests]) => ({ service, requests }))
    }
  },
  { id: 'pie', note: 'Few parts of a whole', spec: by('pie') },
  { id: 'donut', note: 'Total in the hole', spec: by('donut') },
  { id: 'histogram', note: 'Distribution of one measure', spec: by('histogram') },
  {
    id: 'histogram-groups', note: 'Overlaid groups share bins',
    spec: {
      type: 'histogram', title: 'Order value by customer type', value: 'amount', series: 'type', bins: 14, mode: 'percent', format: 'currency:USD', xLabel: 'Order value',
      data: [...Array.from({ length: 160 }, (_, i) => ({ type: 'New', amount: Math.round(18 + 60 * ((i * 7919) % 100 / 100) ** 1.6) })), ...Array.from({ length: 160 }, (_, i) => ({ type: 'Returning', amount: Math.round(35 + 90 * ((i * 104729) % 100 / 100) ** 1.2) }))]
    }
  },
  { id: 'box', note: 'Spread per group with outliers', spec: by('box') },
  { id: 'box-points', note: 'Every value as a dot, with a fixed jitter (points: "all")', spec: { ...by('box'), title: 'Delivery time by carrier, every parcel', points: 'all' } },
  { id: 'violin', note: 'Density per group: the Team plan has two peaks', spec: by('violin') },
  {
    id: 'violin-quartiles', note: 'Horizontal, quartile lines and every value',
    spec: { ...Object.fromEntries(Object.entries(by('violin')).filter(([k]) => k !== 'yLabel')), orientation: 'horizontal', inner: 'quartiles', points: 'all', xLabel: 'Minutes' }
  },
  { id: 'heatmap', note: 'Two categorical dimensions', spec: by('heatmap') },
  { id: 'waterfall', note: 'Running total: changes float, totals stand on zero', spec: by('waterfall') },
  {
    id: 'waterfall-horizontal', note: 'Horizontal, opening balance as a total row, start-to-end connectors',
    spec: {
      type: 'waterfall', title: 'Cash bridge', subtitle: 'USD k, October 2026', orientation: 'horizontal', labels: true, x: 'item', y: 'amount', total: 'closing', format: 'integer',
      data: [['Opening cash', 820, true], ['Customer receipts', 1240, false], ['Payroll', -610, false], ['Suppliers', -385, false], ['Loan drawdown', 250, false], ['Capex', -190, false], ['Closing cash', null, true]].map(([item, amount, closing]) => ({ item, amount, closing }))
    }
  },
  { id: 'bullet', note: 'KPIs against target and ranges, each on its own scale', spec: by('bullet') },
  {
    id: 'bullet-shared', note: 'One shared scale: same unit for every row',
    spec: {
      type: 'bullet', title: 'Regional sales against quota', subtitle: 'USD k, Q3', x: 'region', value: 'sales', target: 'quota', ranges: ['below', 'near', 'above'], format: 'integer',
      data: [['North', 412, 450, 300, 420, 520], ['South', 388, 360, 260, 340, 440], ['East', 295, 400, 280, 380, 480], ['West', 503, 470, 330, 450, 560]].map(([region, sales, quota, below, near, above]) => ({ region, sales, quota, below, near, above }))
    }
  },
  { id: 'bump', note: 'Ranks over time, labelled at the line ends', spec: by('bump') },
  { id: 'timeline', note: 'Gantt-style plan: one lane per task, colour by team, a "today" line', spec: by('timeline') },
  {
    id: 'timeline-hours', note: 'Shifts over one night: dates with times, durations printed on the bars',
    spec: {
      type: 'timeline', title: 'On-call shifts', subtitle: 'Times in UTC; durations on the bars', y: 'person', start: 'from', end: 'to', series: 'rota', labels: true,
      data: [['Ana', 'Primary', '2026-03-07T22:00:00Z', '2026-03-08T06:00:00Z'], ['Ben', 'Primary', '2026-03-08T06:00:00Z', '2026-03-08T14:30:00Z'], ['Chen', 'Primary', '2026-03-08T14:30:00Z', '2026-03-08T22:00:00Z'], ['Dev', 'Backup', '2026-03-07T22:00:00Z', '2026-03-08T10:00:00Z'], ['Eli', 'Backup', '2026-03-08T10:00:00Z', '2026-03-08T22:00:00Z']].map(([person, rota, from, to]) => ({ person, rota, from, to }))
    }
  },
  { id: 'calendar', note: 'One cell per day; days without data stay empty', spec: by('calendar') },
  { id: 'radar', note: 'A few items across shared measures', spec: by('radar') },
  { id: 'treemap', note: 'Area is the value; groups get a colour', spec: by('treemap') },
  {
    id: 'treemap-plain', note: 'No groups: shade by size',
    spec: { type: 'treemap', title: 'Largest cities', subtitle: 'Population, millions', label: 'city', value: 'pop', format: 'fixed:1', data: [['Tokyo', 37.4], ['Delhi', 31], ['Shanghai', 27.1], ['São Paulo', 22], ['Mexico City', 21.8], ['Cairo', 21.3], ['Mumbai', 20.4], ['Beijing', 20.4], ['Dhaka', 19.6], ['Osaka', 19.2], ['New York', 18.8], ['Karachi', 16.1], ['Taipei', 7.1]].map(([city, pop]) => ({ city, pop })) }
  },
  { id: 'sunburst', note: 'A hierarchy as rings; hover for share of parent and total', spec: by('sunburst') },
  { id: 'sankey', note: 'Flows between stages, loops refused', spec: by('sankey') },
  { id: 'funnel', note: 'Centred bars, share of the first stage; rising values are warned', spec: by('funnel') },
  { id: 'parallel', note: 'Each line is a row across four measures', spec: by('parallel') },
  { id: 'waffle', note: 'Countable shares: 100 squares, largest remainder', spec: by('waffle') },
  {
    id: 'waffle-facet', note: 'One waffle per year, shared colours',
    spec: {
      type: 'waffle', title: 'Energy mix by year', subtitle: 'Share of generation', label: 'source', value: 'twh', facet: 'year', sort: 'none', legend: 'bottom',
      data: [['2016', 'Fossil', 62], ['2016', 'Nuclear', 18], ['2016', 'Renewable', 20], ['2021', 'Fossil', 54], ['2021', 'Nuclear', 17], ['2021', 'Renewable', 29], ['2026', 'Fossil', 41], ['2026', 'Nuclear', 16], ['2026', 'Renewable', 43]].map(([year, source, twh]) => ({ year, source, twh }))
    }
  },
  { id: 'beeswarm', note: 'Every value as a dot, one lane per group', spec: by('beeswarm') },
  { id: 'gauge', note: 'Arc length is the share of the range; named status bands and a target tick', spec: by('gauge') },
  {
    id: 'gauge-single', note: 'One value against a known maximum; lower is better',
    spec: { type: 'gauge', title: 'API latency, p95', subtitle: 'Milliseconds, last hour; budget 400 ms', value: 'p95', target: 'budget', bands: ['fast', 'acceptable', 'slow'], bandOrder: 'best-first', min: 0, max: 600, format: 'integer', data: [{ p95: 312, budget: 400, fast: 250, acceptable: 400, slow: 600 }] }
  },
  { id: 'wordcloud', note: 'Words sized by the square root of their count; the description lists the top values', spec: by('wordcloud') },
  {
    id: 'wordcloud-groups', note: 'Coloured by group, every fourth word turned',
    spec: {
      type: 'wordcloud', title: 'Tags on support tickets', subtitle: 'Tickets per tag, last 30 days', text: 'tag', value: 'tickets', series: 'area', rotate: 'some', format: 'integer',
      data: [['login', 'Account', 182], ['password', 'Account', 141], ['invoice', 'Billing', 133], ['refund', 'Billing', 121], ['crash', 'App', 97], ['sync', 'App', 88], ['2FA', 'Account', 74], ['card', 'Billing', 66], ['slow', 'App', 61], ['export', 'App', 47], ['VAT', 'Billing', 39], ['email', 'Account', 35], ['offline', 'App', 28], ['plan', 'Billing', 22], ['dark mode', 'App', 17], ['profile', 'Account', 14], ['receipt', 'Billing', 11], ['widget', 'App', 9]].map(([tag, area, tickets]) => ({ tag, area, tickets }))
    }
  },
  { id: 'scatter3d', note: 'Points in a box: drag or use the arrow keys to turn; orthographic, so sizes do not change with depth', spec: by('scatter3d') },
  { id: 'surface', note: 'A height field on a regular grid, coloured by height; Tab steps through the grid', spec: by('surface') },
  { id: 'choropleth', note: 'Regions coloured by value (invented islands: Super Plot ships no boundaries)', spec: by('choropleth') },
  { id: 'bubble-map', note: 'Places sized by value, on imported land', spec: by('bubble-map') },
  { id: 'column-map', note: '3D columns on a globe: drag to turn', spec: by('column-map') },
  { id: 'flow-map', note: 'Arcs from origin to destination', spec: by('flow-map') }
]
