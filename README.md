<p align="center">
  <img src="https://raw.githubusercontent.com/quantumwake/terminal-ux-dashboard-components/main/docs/logo.svg" width="88" height="88" alt="">
</p>

<h1 align="center">terminal-ux-dashboard-components</h1>

<p align="center">
  Dashboards, a chart builder, a SQL console and a data explorer for React.<br>
  You supply one function that runs SQL. Everything else is optional.
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@quantumwake/terminal-ux-dashboard-components"><img src="https://img.shields.io/npm/v/@quantumwake/terminal-ux-dashboard-components?style=flat-square&logo=npm&label=npm" alt="npm version"></a>
  <a href="https://www.npmjs.com/package/@quantumwake/terminal-ux-dashboard-components"><img src="https://img.shields.io/npm/dm/@quantumwake/terminal-ux-dashboard-components?style=flat-square&label=downloads" alt="npm downloads per month"></a>
  <a href="https://github.com/quantumwake/terminal-ux-dashboard-components/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/quantumwake/terminal-ux-dashboard-components/ci.yml?branch=main&style=flat-square&label=CI&logo=githubactions&logoColor=white" alt="CI"></a>
  <a href="https://github.com/quantumwake/terminal-ux-dashboard-components/actions/workflows/ci.yml"><img src="https://img.shields.io/endpoint?url=https://raw.githubusercontent.com/quantumwake/terminal-ux-dashboard-components/badges/coverage.json&style=flat-square" alt="coverage"></a>
  <a href="https://bundlephobia.com/package/@quantumwake/terminal-ux-dashboard-components"><img src="https://img.shields.io/bundlephobia/minzip/@quantumwake/terminal-ux-dashboard-components?style=flat-square&label=minzip" alt="bundle size"></a>
  <a href="https://github.com/quantumwake/terminal-ux-dashboard-components/blob/main/src/index.ts"><img src="https://img.shields.io/badge/types-TypeScript-3178c6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript types"></a>
  <a href="https://react.dev"><img src="https://img.shields.io/npm/dependency-version/@quantumwake/terminal-ux-dashboard-components/peer/react?style=flat-square&logo=react&label=react" alt="React peer dependency"></a>
  <a href="https://github.com/quantumwake/terminal-ux-dashboard-components/blob/main/LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue?style=flat-square" alt="MIT license"></a>
  <a href="https://quantumwake.github.io/terminal-ux-dashboard-components/"><img src="https://img.shields.io/badge/examples-live-e8743b?style=flat-square&logo=githubpages&logoColor=white" alt="Live examples"></a>
  <a href="https://github.com/quantumwake/terminal-ux-dashboard-components"><img src="https://img.shields.io/github/stars/quantumwake/terminal-ux-dashboard-components?style=flat-square&logo=github&label=GitHub" alt="GitHub"></a>
</p>

<p align="center">
  <a href="https://quantumwake.github.io/terminal-ux-dashboard-components/"><b>Live examples →</b></a> ·
  <a href="#install">Install</a> ·
  <a href="#setup">Setup</a> ·
  <a href="#quick-start">Quick start</a> ·
  <a href="#gallery">Gallery</a> ·
  <a href="#catalog">Catalog</a> ·
  <a href="#recipes">Recipes</a> ·
  <a href="#for-ai-coding-agents">For AI agents</a>
</p>

![A dashboard drawn by DashboardRenderer: four metric tiles, a weekly revenue line, revenue by region, orders by channel and a units heatmap](https://raw.githubusercontent.com/quantumwake/terminal-ux-dashboard-components/main/docs/screenshots/dashboard.png)

## What's in it

- **`DataExplorer`**: pick a dataset, see its profile, and switch between a dashboard, a chart builder and a SQL console.
- **`DashboardRenderer`**: a 12-column grid of panels (charts, metrics, tables, notes). Panels can be dragged, resized and removed if the host allows it.
- **`ChartBuilder`**: choose a chart type, fields, aggregates and filters. It writes the SQL, runs it, and previews the chart.
- **`SqlConsole`**: a CodeMirror SQL editor with DuckDB autocompletion, column chips and a results table.
- **Ten chart views**: bar, line, pie, scatter, heatmap, heatmap+, pivot, metric, sparkline and insight. You can use them on their own, without the provider.
- **Pure helpers**: SQL generation (`buildChartSQL`), result shaping (`shapeChartData`), a chart style model, a heatmap colour engine and `formatBytes`.

The components never import a store or an API client. Your app passes functions to `<DashboardProvider>`, and each UI affordance appears only when its function is there. If you pass only `runQuery`, you get a read-only viewer. Pass the save, load and edit functions too and you get a full editor. The component tree is the same in both cases.

## Install

```bash
npm i @quantumwake/terminal-ux-dashboard-components \
  react react-dom lucide-react react-pivottable \
  @nivo/bar @nivo/line @nivo/pie @nivo/scatterplot @nivo/heatmap \
  @quantumwake/terminal-ux-components @headlessui/react @heroicons/react
```

CodeMirror, `react-grid-layout` and `d3-scale-chromatic` are regular dependencies and install automatically. The rest are peer dependencies. Which ones you need depends on what you import:

| You import | Peers it loads |
| --- | --- |
| the package root (`DataExplorer`, `DashboardRenderer`, `ChartBuilder`, `SqlConsole`, everything) | all of them: react, react-dom, lucide-react, react-pivottable, every `@nivo/*` package listed above, and `@quantumwake/terminal-ux-components` (whose own peers are `@headlessui/react` and `@heroicons/react`) |
| `…/views/BarView` | `@nivo/bar` |
| `…/views/LineView` | `@nivo/line` |
| `…/views/PieView` | `@nivo/pie` |
| `…/views/ScatterView` | `@nivo/scatterplot` |
| `…/views/HeatmapView` | `@nivo/heatmap` |
| `…/views/HeatmapPlusView` | `@nivo/heatmap` (plus `d3-scale-chromatic`, a regular dependency) |
| `…/views/PivotView` | `react-pivottable` (and its stylesheet, which it imports itself) |
| `…/views/MetricView`, `…/views/SparklineView`, `…/views/InsightView` | React only |
| `…/format` | nothing |

Each view and the format helpers have their own entry point. If a page needs only one view, import it from its subpath so nivo, react-pivottable and CodeMirror for the others are never loaded:

```ts
import { MetricView } from '@quantumwake/terminal-ux-dashboard-components/views/MetricView';
import { SparklineView } from '@quantumwake/terminal-ux-dashboard-components/views/SparklineView';
import { formatBytes } from '@quantumwake/terminal-ux-dashboard-components/format';
```

The package ships ESM and CJS builds with `.d.ts` types for every entry. React 18 or newer is required. The peer range says `>=17`, but `SparklineView`, which the root entry includes, uses `useId`.

## Setup

You need three things: Tailwind classes, a theme, and a provider.

### 1. Tailwind: scan the package and define `midnight-*`

The components are styled with Tailwind classes such as `bg-midnight-surface` and `text-midnight-text-muted`. Your Tailwind build has to see those classes and know the `midnight` colours. Point the colours at the CSS variables that terminal-ux-components' `ThemeProvider` writes:

```js
// tailwind.config.js (Tailwind 3)
const tokens = ['base', 'surface', 'elevated', 'raised', 'input', 'border', 'border-subtle', 'border-glow',
  'text-primary', 'text-secondary', 'text-body', 'text-muted', 'text-subdued', 'text-disabled', 'text-hint',
  'text-label', 'accent', 'accent-bright', 'accent-glow'];

export default {
  content: [
    './index.html',
    './src/**/*.{ts,tsx}',
    './node_modules/@quantumwake/terminal-ux-dashboard-components/dist/**/*.{js,cjs}',
    './node_modules/@quantumwake/terminal-ux-components/dist/**/*.{js,cjs}',
  ],
  theme: {
    extend: {
      colors: {
        midnight: {
          ...Object.fromEntries(tokens.map((k) => [k, `var(--m-${k})`])),
          danger: '#ef4444', 'danger-bright': '#f87171', warning: '#f59e0b', 'warning-bright': '#fbbf24',
          success: '#10b981', 'success-bright': '#34d399', info: '#3b82f6', 'info-bright': '#60a5fa',
        },
      },
    },
  },
};
```

If you leave the `content` entry out, the components render unstyled.

### 2. Theme: wrap the app in `ThemeProvider`

```tsx
import { ThemeProvider } from '@quantumwake/terminal-ux-components';

<ThemeProvider choice={{ storageKey: 'myapp.theme' }}>{app}</ThemeProvider>
```

With `choice`, the provider sets `data-theme` on `<html>` and writes the `--m-*` variables for every named theme (graphite, dark, light, and others). Without `choice` no variables are written, and every `midnight-*` colour resolves to nothing. On terminal-ux-components releases that don't have `choice`, define `midnight-*` as plain colours in Tailwind instead. The chart internals (axis text, grid, tooltips) are tuned for dark surfaces. On a light theme, restyle them through each view's `style` prop.

### 3. Capabilities: `DashboardProvider`

```tsx
import { DashboardProvider, type DashboardTheme } from '@quantumwake/terminal-ux-dashboard-components';

const theme: DashboardTheme = {
  bg: 'bg-midnight-base',
  text: 'text-midnight-text-body',
  textSecondary: 'text-midnight-text-muted',
  border: 'border-midnight-border',
};

<DashboardProvider theme={theme} runQuery={runQuery} /* optional capabilities */>
  {/* DataExplorer, DashboardRenderer, ChartBuilder, SqlConsole */}
</DashboardProvider>
```

`theme` is a flat map of Tailwind class strings. The components read the `bg`, `text`, `textSecondary` and `border` keys. `useCapabilities()` turns the functions you wired into `canSave`, `canEditLayout` and similar flags, and every affordance checks one of them.

| Prop | Signature | Without it |
| --- | --- | --- |
| `runQuery` **(required)** | `(sql: string, stateId?: string) => Promise<QueryResult>` | — |
| `saveDashboard` | `(name?: string) => void \| Promise<void>` | no Save / Save-as button in `DataExplorer` |
| `listDashboards` | `() => SavedDashboard[] \| Promise<…>` | not called when the saved-dashboards list opens. The list button needs at least one of list, load or delete |
| `searchDashboards` | `(query: string) => SavedDashboard[] \| Promise<…>` | no search box in the saved-dashboards list |
| `loadDashboard` | `(id: string) => void \| Promise<void>` | saved dashboards are listed but not clickable |
| `deleteDashboard` | `(id: string) => void \| Promise<void>` | no delete icon per saved dashboard |
| `analyzeDataset` | `() => void \| Promise<void>` | no **Auto-Analyze** button |
| `refineDashboard` | `(prompt: string) => void \| Promise<void>` | no "Ask AI to refine the dashboard" input |
| `newDashboard` | `() => void` | no **New Dashboard** / **Create Dashboard** buttons |
| `addPanel` | `(panel: PanelInput) => void` | `DataExplorer`'s chart builder has no **Add to Dashboard** |
| `removePanel` | `(panelId: string) => void` | panels have no × button |
| `persistPanelData` | `(panelId, rows, refreshedAt: string) => void` | no Refresh on SQL panels, and panels without stored `config.data` are never queried |
| `persistLayout` | `(items: PanelLayout[]) => void` | the grid is static; with it, panels drag by their header and resize |
| `panelHeaderExtra` | `(panel: PanelRef) => ReactNode` | nothing extra in each panel's title row |

`DataExplorer` shows lists and dashboards from its **props**, not from what these functions return. For example, `listDashboards` should refresh your state, and you then pass the result back as `savedDashboards`. `loadDashboard` works the same way with `dashboard`.

### The `runQuery` contract

```ts
interface QueryResult { columns: string[]; rows: Record<string, unknown>[] }
runQuery(sql: string, stateId?: string): Promise<QueryResult>
```

- `sql` is **DuckDB SQL against a table or view named `data`**: the dataset being explored. The generated SQL uses double-quoted identifiers, `TRY_CAST`, `MEDIAN`, `ANY_VALUE` and `GROUP BY GROUPING SETS` / `GROUPING()`. DuckDB on a server or DuckDB-WASM in the browser can run it.
- Each row is keyed by the column names the SQL returns. Generated queries alias their outputs (`g`, `v`, `m0…`, `x`, `y`, `r`, `c`, `lv`, `cv`, `gr`, `gc`, `block`), and the shaping code reads those names, so keep the keys exactly as returned.
- Values may be strings, numbers or bigints. The views coerce them with `Number()`. Numeric aggregates `TRY_CAST` their column, so datasets stored as text still work.
- `stateId` tells you which dataset to use if your host has several. `SqlConsole` and `ChartBuilder` pass their `stateId` prop, and `DataExplorer` passes `activeStateId`. **`DashboardRenderer` panels call `runQuery(sql)` with no `stateId`**, so resolve those against the dataset currently on screen.
- To report a failure, reject or throw. The message is shown in place of the result.

## Quick start

This is a SQL console and a chart builder over your own `/api/query` endpoint. The endpoint takes `{ sql, stateId }` and returns `{ columns, rows }`. It assumes the Tailwind setup above.

```tsx
// src/main.tsx
import { createRoot } from 'react-dom/client';
import { ThemeProvider } from '@quantumwake/terminal-ux-components';
import {
  DashboardProvider,
  SqlConsole,
  ChartBuilder,
  type DashboardTheme,
  type QueryResult,
} from '@quantumwake/terminal-ux-dashboard-components';
import './index.css'; // @tailwind base; @tailwind components; @tailwind utilities;

const theme: DashboardTheme = {
  bg: 'bg-midnight-base',
  text: 'text-midnight-text-body',
  textSecondary: 'text-midnight-text-muted',
  border: 'border-midnight-border',
};

// Runs DuckDB SQL against a view named `data` on your server.
async function runQuery(sql: string, stateId?: string): Promise<QueryResult> {
  const res = await fetch('/api/query', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ sql, stateId }),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

const columns = [
  { name: 'order_date', type: 'string' },
  { name: 'region', type: 'string' },
  { name: 'category', type: 'string' },
  { name: 'units', type: 'int64' },
  { name: 'revenue', type: 'float64' },
];

function App() {
  return (
    <ThemeProvider choice={{ storageKey: 'myapp.theme' }}>
      <DashboardProvider theme={theme} runQuery={runQuery}>
        <main className="h-screen bg-midnight-base p-4 grid grid-rows-2 gap-4">
          <section className="min-h-0 border border-midnight-border bg-midnight-surface">
            {/* autoRun runs defaultSql on mount; it needs a stateId */}
            <SqlConsole columns={columns} stateId="orders" autoRun />
          </section>
          <section className="min-h-0 border border-midnight-border bg-midnight-surface">
            <ChartBuilder columns={columns} stateId="orders" />
          </section>
        </main>
      </DashboardProvider>
    </ThemeProvider>
  );
}

createRoot(document.getElementById('root')!).render(<App />);
```

Column `type` controls the colour of the field pills: `string`, `int64`, `float64` and `bool` each get their own. Give the components a sized parent, because they fill their container.

## Gallery

**Try every view in the browser: [quantumwake.github.io/terminal-ux-dashboard-components](https://quantumwake.github.io/terminal-ux-dashboard-components/)**, with a theme switcher. Run it locally with `npm run examples` (http://localhost:5180).

The pictures come from [`examples/showcase/story.tsx`](examples/showcase/story.tsx), with fictional sample data and an in-memory `runQuery`, on the graphite theme. Run `npm run shots` to regenerate them.

**DataExplorer**: datasets, a profile, mode tabs, and the save/open/analyze affordances of a full-capability host.

![DataExplorer showing three datasets, a profile summary, Dashboard / Chart Builder / SQL tabs and a dashboard](https://raw.githubusercontent.com/quantumwake/terminal-ux-dashboard-components/main/docs/screenshots/data-explorer.png)

**ChartBuilder**: fields, aggregate, a filter, and the SQL it generated and ran.

![ChartBuilder with a bar chart of revenue by channel filtered to Europe, and the generated SQL](https://raw.githubusercontent.com/quantumwake/terminal-ux-dashboard-components/main/docs/screenshots/chart-builder.png)

**SqlConsole**: a DuckDB-aware editor, column chips, and results.

![SqlConsole with a GROUP BY query and a four-row result](https://raw.githubusercontent.com/quantumwake/terminal-ux-dashboard-components/main/docs/screenshots/sql-console.png)

**BarView, LineView, PieView and ScatterView**: the bar and line use `yFormat`, and the line uses a time scale with one series per region.

![Bar chart with dollar-formatted ticks, multi-series time line chart, donut chart and scatter plot](https://raw.githubusercontent.com/quantumwake/terminal-ux-dashboard-components/main/docs/screenshots/charts.png)

**HeatmapView and HeatmapPlusView**: totals, ordering by total, and per-row colour scope with margins.

![A sequential heatmap with row and column totals, and a red-to-green heatmap with Σ margins](https://raw.githubusercontent.com/quantumwake/terminal-ux-dashboard-components/main/docs/screenshots/heatmaps.png)

**MetricView, SparklineView and InsightView**.

![Four metric tiles, four sparklines with current-value readouts, and an insight card](https://raw.githubusercontent.com/quantumwake/terminal-ux-dashboard-components/main/docs/screenshots/metrics-sparklines.png)

## Catalog

Everything exported from the package root, `@quantumwake/terminal-ux-dashboard-components`:

### Containers

| Export | What it is | Key props |
| --- | --- | --- |
| `DataExplorer` | The whole explorer: a dataset list, a profile, and Dashboard / Chart Builder / SQL tabs | `records`, `columns`, `onSelectState` (required); `states`, `activeStateId`, `profile`, `dashboard`, `dashboardId`, `savedDashboards`, `loading`, `analyzing`, `defaultMode`, `tabs`, `onRefreshStates` |
| `DashboardRenderer` | A 12-column `react-grid-layout` grid of panels, with an optional insights banner | `dashboard` (`{ insights?, panels? }`), `records`, `columns` |
| `PanelChart` | A single panel's body (chart, table or metric) with no frame, for embeds | `panel`, `records`, `columns` |
| `ChartBuilder` | Chart type, fields, aggregates, filters, style controls and SQL preview, with a live chart | `columns` (required), `records` (for **Direct** mode), `stateId`, `onSave` (shows **Add to Dashboard**) |
| `SqlConsole` | CodeMirror SQL editor, column chips and a results table | `columns`, `stateId`, `defaultSql`, `autoRun` (needs `stateId`), `defaultColumnsOpen` |
| `ChartStyleControls` | The appearance editor for a `ChartStyle` (axes, legend, ticks, title, cells) | `style`, `onChange` |

The panel `type` (or `config.chartType`) in a `DashboardRenderer` can be `bar`, `grouped-bar`, `pie`, `line`, `scatter`, `heatmap`, `heatmap-plus`, `table` or `metric`. These run SQL: either `config.sql`, or SQL compiled from `config.group`/`value`/`agg`/`x`/`y`/`row`/`col`. They render from `config.data` when it is stored. `pivot` and `insight` render from the `records` prop and `config.text`.

### Views (each also at `…/views/<Name>`)

| Export | Draws | Key props |
| --- | --- | --- |
| `BarView` | Bars, vertical or horizontal; groups and aggregates records, top 50 | `records` + `groupColumn` + `valueColumn` + `aggFn`, or `data: BarDatum[]`; `layout`, `yFormat`, `style` |
| `LineView` | One or more lines, on a point or time x scale, with optional min–max bands | `records` + `xColumn` + `yColumn`, or `data: LineSerie[]`; `xScale: 'point' \| 'time'`, `xFormat`, `xDomain`, `yFormat`, `style` |
| `PieView` | A donut of counts per group (top 12, plus "(other)") | `records` + `groupColumn`, or `data: PieDatum[]`; `style` |
| `ScatterView` | Numeric x against y (up to 1,000 points; non-numeric points are dropped) | `records` + `xColumn` + `yColumn`, or `data: ScatterSerie[]`; `style` |
| `HeatmapView` | A cross-tab heatmap, capped at 30×30 | `records` + `rowColumn` + `colColumn` (+ `valueColumn`, `aggFn`), or `data`; `rowOrder`, `colOrder`, `marginAgg`, `showTotals`, `style` |
| `HeatmapPlusView` | A heatmap with separate label and colour stats, colour scope (global / row / column / block), linear or rank colouring, and Σ margins | `records` + `rowColumn` + `colColumn` (+ `valueColumn`, `labelStat`, `colorStat`, `blockField`), or `data: HeatPlusDatum[]`; `scope`, `method`, `vmin`, `vmax`, `rowOrder`, `colOrder`, `showMargins`, `style` |
| `PivotView` | A drag-and-drop pivot table (react-pivottable) | `records` |
| `MetricView` | A single big number with a label | `config: { column, agg?, label? }`, with `records` or `value` |
| `SparklineView` | A trend line with no axes and an optional readout of the latest value | `data: number[]`, `height`, `color`, `showValue`, `yFormat` (or `format`) |
| `InsightView` | A text card | `config: { text }` |

The views don't need `DashboardProvider`. Chart views take `style?: Partial<ChartStyle>`.

### Contract, hooks and helpers

| Export | What it is |
| --- | --- |
| `DashboardProvider`, `useDashboard`, `useCapabilities` | The capability provider, the hook that reads it (it throws outside a provider), and the derived `can*` flags |
| `buildChartSQL(config)` | Builds DuckDB SQL over `data` from a `ChartConfig`, or returns `null` when the config is incomplete |
| `shapeChartData(type, rows, { yFields })` | Reshapes `buildChartSQL` results into the `data` prop of the matching view |
| `aggExpr`, `compileWhere`, `qIdent`, `qLit` | SQL pieces: an aggregate expression, a WHERE clause from `ChartFilter[]`, identifier quoting, literal quoting |
| `groupBy`, `aggregate` | Client-side grouping and `count \| distinct \| sum \| avg \| min \| max \| median` |
| `formatBytes(value, perSecond?)` | `"999 B"`, `"1.5 MB"`, `"2.0 GB/s"`: SI units (base 1000) from B to PB, one decimal place |
| `DEFAULT_CHART_STYLE`, `withStyleDefaults`, `buildNivoTheme`, `legendConfig`, `axisLegend`, `chartSizing`, `thinTicks`, `LEGEND_ANCHORS` | The chart style model and the functions every view uses to apply it |
| `DEFAULT_SERIES_COLORS`, `SERIES_OVERFLOW_COLOR`, `seriesColor(i, style?)` | A fixed-order categorical palette (eight hues, checked for colour-blind safety). Use `seriesColor` for your own legends so they match the charts |
| `normalizeCells`, `heatColor`, `heatLabelColor`, `HEAT_STATS` | The heatmap+ colour engine: scope and method normalisation, the RdYlGn colormap, and label contrast |

Types: `DashboardTheme`, `DashboardCapabilities`, `DashboardContextValue`, `DashboardProviderProps`, `QueryResult`, `SavedDashboard`, `PanelInput`, `PanelLayout`, `PanelRef`, `ChartType`, `ChartField`, `ChartFilter`, `ChartConfig`, `Row`, `ChartStyle`, `ChartMargin`, `LegendAnchor`, `LegendPosition`, `TitleAlign`, `AggFn`, `HeatStat`, `ColorScope`, `ColorMethod`, `HeatCell`, `ColorOptions`, each view's `…Props` and datum types (`BarDatum`, `PieDatum`, `LineSerie`, `ScatterSerie`, `HeatmapSerie`, `HeatPlusDatum`, `MetricConfig`, `InsightConfig`), and `ChartStyleControlsProps`, `SqlConsoleProps`, `SqlConsoleColumn`, `DashboardRendererProps`, `Dashboard`, `DashboardPanel`, `PanelChartProps`, `ChartBuilderProps`, `ChartBuilderColumn`, `ChartPanel`, `DataExplorerProps`.

### Subpath entries

`./views/MetricView`, `./views/InsightView`, `./views/BarView`, `./views/PieView`, `./views/LineView`, `./views/SparklineView`, `./views/ScatterView`, `./views/HeatmapView`, `./views/HeatmapPlusView`, `./views/PivotView` (each exports the view, its default export, and its prop types), and `./format` (`formatBytes`).

## Recipes

### Read-only viewer with DuckDB-WASM

The host wires only `runQuery`, and it runs in the browser. There are no save, edit or load affordances, and nothing to secure on a server.

```ts
import * as duckdb from '@duckdb/duckdb-wasm';

async function openDuckDB(parquetUrl: string) {
  const bundle = await duckdb.selectBundle(duckdb.getJsDelivrBundles());
  const workerUrl = URL.createObjectURL(
    new Blob([`importScripts("${bundle.mainWorker}");`], { type: 'text/javascript' }),
  );
  const db = new duckdb.AsyncDuckDB(new duckdb.ConsoleLogger(), new Worker(workerUrl));
  await db.instantiate(bundle.mainModule, bundle.pthreadWorker);
  URL.revokeObjectURL(workerUrl);

  await db.registerFileURL('dataset.parquet', parquetUrl, duckdb.DuckDBDataProtocol.HTTP, false);
  const conn = await db.connect();
  await conn.query(`CREATE OR REPLACE VIEW data AS SELECT * FROM read_parquet('dataset.parquet')`);

  return async function runQuery(sql: string) {
    const table = await conn.query(sql);
    return {
      columns: table.schema.fields.map((f) => f.name),
      rows: table.toArray().map((r) => r.toJSON() as Record<string, unknown>),
    };
  };
}
```

```tsx
const runQuery = await openDuckDB('https://example.com/orders.parquet');

<DashboardProvider theme={theme} runQuery={runQuery}>
  <DataExplorer
    records={[]}
    columns={columns}
    states={[{ state_id: 'orders' }]}
    activeStateId="orders"
    onSelectState={() => {}}
    defaultMode="sql"
    tabs={['sql', 'builder']}
  />
</DashboardProvider>
```

A host without `persistPanelData` never live-queries dashboard panels. That way a published dashboard never triggers a dataset download. So to show a `DashboardRenderer` read-only, give each SQL panel its result in `config.data`. A full host stores this when it clicks Refresh, and `ChartBuilder` stores it when it adds a panel in SQL mode.

### Full CRUD host

Wire every verb and keep the dashboard in your own state or store:

```tsx
import { useState } from 'react';
import {
  DashboardProvider, DataExplorer,
  type DataExplorerProps, type SavedDashboard,
} from '@quantumwake/terminal-ux-dashboard-components';

// DataExplorer's own dashboard shape (looser than DashboardRenderer's `Dashboard`).
type ExplorerDashboard = NonNullable<DataExplorerProps['dashboard']>;
type Props = Pick<DataExplorerProps, 'records' | 'columns'> & { states: NonNullable<DataExplorerProps['states']> };

function Explorer({ records, columns, states }: Props) {
  const [stateId, setStateId] = useState<string | null>(states[0]?.state_id ?? null);
  const [dashboard, setDashboard] = useState<ExplorerDashboard | null>(null);
  const [dashboardId, setDashboardId] = useState<string | null>(null);
  const [saved, setSaved] = useState<SavedDashboard[]>([]);

  const patchPanel = (id: string, patch: object) =>
    setDashboard((d) => d && { ...d, panels: d.panels?.map((p) => (p.id === id ? { ...p, ...patch } : p)) });

  return (
    <DashboardProvider
      theme={theme}
      runQuery={(sql, sid) => api.query(sql, sid ?? stateId!)}
      newDashboard={() => { setDashboard({ panels: [] }); setDashboardId(null); }}
      addPanel={(panel) => setDashboard((d) => ({
        ...d,
        panels: [...(d?.panels ?? []), { ...panel, id: crypto.randomUUID() }],
      }))}
      removePanel={(id) => setDashboard((d) => d && { ...d, panels: d.panels?.filter((p) => p.id !== id) })}
      persistPanelData={(id, rows, refreshedAt) =>
        setDashboard((d) => d && { ...d, panels: d.panels?.map((p) =>
          p.id === id ? { ...p, config: { ...p.config, data: rows, refreshedAt } } : p) })}
      persistLayout={(items) => items.forEach(({ id, x, y, w, h }) => patchPanel(id, { x, y, width: w, height: h }))}
      saveDashboard={async (name) => setDashboardId(await api.saveDashboard(dashboardId, name, dashboard))}
      listDashboards={async () => { const list = await api.listDashboards(); setSaved(list); return list; }}
      loadDashboard={async (id) => { setDashboard(await api.loadDashboard(id)); setDashboardId(id); }}
      deleteDashboard={async (id) => { await api.deleteDashboard(id); setSaved((s) => s.filter((d) => d.id !== id)); }}
    >
      <DataExplorer
        records={records}
        columns={columns}
        states={states}
        activeStateId={stateId}
        onSelectState={setStateId}
        dashboard={dashboard}
        dashboardId={dashboardId}
        savedDashboards={saved}
      />
    </DashboardProvider>
  );
}
```

Here `api` stands for your own client. Add `analyzeDataset` and `refineDashboard` to get the AI affordances. Your app decides what they do and sets the resulting `dashboard`.

### Custom value formats: `yFormat` and `formatBytes`

`LineView`, `BarView` and `SparklineView` take `yFormat?: (value: number) => string`. It formats value-axis ticks, tooltips, in-bar labels (`BarView`), and the latest-value readout (`SparklineView`). When it's unset, ticks use `toLocaleString()`. `BarView`'s value axis moves with `layout`, and `yFormat` follows it.

```tsx
import { LineView, BarView, SparklineView, formatBytes } from '@quantumwake/terminal-ux-dashboard-components';

const usd = (v: number) => `$${Intl.NumberFormat('en-US', { notation: 'compact' }).format(v)}`;

<BarView records={orders} groupColumn="region" valueColumn="revenue" aggFn="sum" yFormat={usd} />
<LineView records={samples} xColumn="t" yColumn="bytes_per_sec" yFormat={(v) => formatBytes(v, true)} />
<SparklineView data={latencies} showValue yFormat={(v) => `${v.toFixed(1)} ms`} />
```

`formatBytes(1536)` returns `"1.5 KB"` and `formatBytes(2e9, true)` returns `"2.0 GB/s"`. It uses decimal SI units, not KiB or MiB.

### SQL generation without the builder

Build the same SQL the chart builder writes, run it, and shape the rows for a view:

```ts
import { buildChartSQL, shapeChartData, BarView, type ChartConfig, type BarDatum } from '@quantumwake/terminal-ux-dashboard-components';

const config: ChartConfig = {
  chartType: 'bar',
  xFields: [{ name: 'region' }],
  yFields: [{ name: 'revenue', agg: 'sum' }],
  filters: [{ column: 'channel', op: 'IN', value: 'Web, Mobile' }],
};

const sql = buildChartSQL(config);
// SELECT "region" AS g, SUM(TRY_CAST("revenue" AS DECIMAL(18,6))) AS v FROM data
//   WHERE "channel" IN ('Web', 'Mobile') GROUP BY 1 ORDER BY 2 DESC LIMIT 50

const { rows } = await runQuery(sql!);
const data = shapeChartData('bar', rows) as BarDatum[]; // [{ group, value }]

<BarView data={data} groupColumn="region" valueColumn="revenue" />
```

Filter operators are `=`, `!=`, `<`, `<=`, `>`, `>=`, `IN`, `NOT IN` (comma-separated values), `LIKE`, `BETWEEN` (`"lo,hi"`), `IS NULL` and `IS NOT NULL`.

## For AI coding agents

- **Imports.** Use the root for containers. Use `…/views/<Name>` for a single view and `…/format` for `formatBytes`. Never import from `dist/` or `src/`. `GroupedBarChart` and the `DataExplorer` domain types (`Column`, `DatasetProfile`) are not exported, so use `ChartBuilderColumn` / `{ name, type }` instead.
- **Provider.** `DataExplorer`, `DashboardRenderer`, `PanelChart`, `ChartBuilder` and `SqlConsole` must be inside `<DashboardProvider theme={…} runQuery={…}>`. `useDashboard()` throws outside one. Views and pure helpers don't need it.
- **Theme.** The host's Tailwind must (a) scan `node_modules/@quantumwake/terminal-ux-dashboard-components/dist/**/*.{js,cjs}` and (b) define the `midnight-*` colours, normally as `var(--m-*)` with `<ThemeProvider choice>` from `@quantumwake/terminal-ux-components` above. If either is missing, the UI renders unstyled.
- **runQuery.** It takes `(sql, stateId?)` and returns `Promise<{ columns: string[], rows: object[] }>`. The SQL is DuckDB SQL over a table or view named `data`. Keep the result keys exactly as aliased. Reject on error.
- **Capabilities hide UI.** If a button is missing, the matching function isn't wired: check the [capability table](#3-capabilities-dashboardprovider). Never pass no-op stubs to a read-only host, because the stubs make the editing UI appear.
- **Pitfalls:**
  - A `SqlConsole` with `autoRun` does nothing without `stateId`.
  - `DashboardRenderer` panels call `runQuery` without a `stateId`.
  - SQL panels in a host without `persistPanelData` show "Chart data not available" unless `config.data` is set.
  - `DataExplorer` lists come from props (`savedDashboards`, `dashboard`), not from what the capabilities return.
  - Containers fill their parent, so give them a height.
  - The chart internals are styled for dark surfaces.
  - React 18 or newer.
  - Type `DataExplorer`'s `dashboard` as `DataExplorerProps['dashboard']`. The exported `Dashboard` type belongs to `DashboardRenderer`, and TypeScript won't assign it to that prop.

## Development

```bash
npm ci
npm run lint       # tsc --noEmit
npm test           # vitest (jsdom)
npm run coverage   # vitest + v8 coverage (text + json-summary)
npm run build      # tsup: ESM + CJS + .d.ts for the root, ./format and every ./views/* entry
npm run shots      # regenerate docs/screenshots (needs local Chrome and the network)
npm run examples   # build the examples site and serve it on http://localhost:5180
npm run examples:build   # static site in examples/dist (GitHub Pages: .github/workflows/pages.yml)
```

`examples/showcase/` holds the story behind the screenshots. It includes fictional sample data and `memoryQuery.ts`, a stand-in SQL engine for the showcase only. CI (`.github/workflows/ci.yml`) runs lint, test, build and `npm pack --dry-run` on every push and pull request to `main`. On pushes to `main` it also publishes the coverage badge to the `badges` branch. To release, `make version` bumps the patch version and creates a GitHub Release, and `publish.yml` then publishes to npm with provenance.

## License

[MIT](LICENSE) © quantumwake.io
