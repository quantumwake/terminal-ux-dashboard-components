// Showcase: every component in the package, drawn over sample data with an
// in-memory runQuery. scripts/shots.mjs bundles this file, serves it, and
// screenshots one view per ?view=<id> for the README.
//
//   ?view=dashboard  DashboardRenderer, full-capability host
//   ?view=explorer   DataExplorer (dashboard tab), full-capability host
//   ?view=builder    ChartBuilder (shots.mjs picks the fields)
//   ?view=sql        SqlConsole with a query already run
//   ?view=charts     BarView, LineView, PieView, ScatterView
//   ?view=heatmaps   HeatmapView, HeatmapPlusView
//   ?view=metrics    MetricView, SparklineView, InsightView
//   ?view=pivot      PivotView (not in the README set: react-pivottable's own
//                    light controls show through the dark override)
//   ?theme=<id>      a terminal-ux-components theme id (default graphite)
//
// Everything here is sample data. The imports go to ../../src so the
// screenshots show the code in this checkout.

import React, { useMemo, useState, type ReactNode } from 'react';
import { ThemeProvider } from '@quantumwake/terminal-ux-components';
import {
    DashboardProvider,
    DashboardRenderer,
    DataExplorer,
    ChartBuilder,
    SqlConsole,
    BarView,
    LineView,
    PieView,
    ScatterView,
    HeatmapView,
    HeatmapPlusView,
    MetricView,
    SparklineView,
    InsightView,
    PivotView,
    groupBy,
    aggregate,
    seriesColor,
    type Dashboard,
    type DashboardTheme,
    type DataExplorerProps,
    type LineSerie,
    type PanelLayout,
} from '../../src';
import { ORDERS, COLUMNS, REGIONS, profileOf, type Order } from './data';
import { memoryRunQuery } from './memoryQuery';

const params = typeof window === 'undefined' ? new URLSearchParams() : new URLSearchParams(window.location.search);
const VIEW = params.get('view') ?? 'dashboard';
const THEME_ID = params.get('theme') ?? 'graphite';

// The class map DashboardProvider's `theme` carries: Tailwind classes over the
// midnight-* colours (which the host maps to terminal-ux-components' --m-* vars).
const theme: DashboardTheme = {
    bg: 'bg-midnight-base',
    text: 'text-midnight-text-body',
    textSecondary: 'text-midnight-text-muted',
    border: 'border-midnight-border',
};

const runQuery = memoryRunQuery(ORDERS);

const money = (v: number) => `$${new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 }).format(v)}`;

// ─── Sample dashboard ─────────────────────────────────────────────

const DASHBOARD: Dashboard = {
    insights: 'Monthly revenue is up 42% from January to June. Asia Pacific is the fastest-growing region, and Hardware carries the highest order value but the slowest shipping and lowest ratings.',
    panels: [
        { id: 'm1', type: 'metric', title: 'Revenue', width: 3, height: 2, config: { column: 'revenue', agg: 'sum', label: 'sum(revenue)' } },
        { id: 'm2', type: 'metric', title: 'Orders', width: 3, height: 2, config: { column: 'order_id', agg: 'count', label: 'count(*)' } },
        { id: 'm3', type: 'metric', title: 'Average order value', width: 3, height: 2, config: { column: 'revenue', agg: 'avg', label: 'avg(revenue)' } },
        { id: 'm4', type: 'metric', title: 'Average rating', width: 3, height: 2, config: { column: 'rating', agg: 'avg', label: 'avg(rating)' } },
        {
            id: 'line', type: 'line', title: 'Weekly revenue', width: 7, height: 4,
            config: { sql: 'SELECT week AS x, SUM(revenue) AS y FROM data GROUP BY 1 ORDER BY 1', x: 'week', y: 'revenue', style: { maxXTicks: 7, showXLegend: false, showYLegend: false, margin: { right: 40 } } },
        },
        { id: 'bar', type: 'bar', title: 'Revenue by region', width: 5, height: 4, config: { group: 'region', value: 'revenue', agg: 'sum', style: { showXLegend: false, showYLegend: false, barLabels: false } } },
        { id: 'pie', type: 'pie', title: 'Orders by channel', width: 4, height: 4, config: { group: 'channel', style: { legendAnchor: 'none', margin: { top: 30, right: 90, bottom: 30, left: 90 } } } },
        {
            id: 'heat', type: 'heatmap', title: 'Units sold: region × category', width: 8, height: 4,
            config: { row: 'region', col: 'category', value: 'units', agg: 'sum', style: { showXLegend: false, showYLegend: false, margin: { left: 110 } } },
        },
    ],
};

// A full-capability host: every verb wired. Here they only log; a real host
// persists to its own store / API.
function FullHost({ children }: { children: ReactNode }) {
    const [dashboard] = useState(DASHBOARD);
    return (
        <DashboardProvider
            theme={theme}
            runQuery={runQuery}
            saveDashboard={(name) => console.log('save', name)}
            listDashboards={() => [{ id: 'd1', name: 'Sales overview' }]}
            searchDashboards={() => []}
            loadDashboard={(id) => console.log('load', id)}
            deleteDashboard={(id) => console.log('delete', id)}
            analyzeDataset={() => console.log('analyze')}
            refineDashboard={(prompt) => console.log('refine', prompt)}
            newDashboard={() => console.log('new')}
            addPanel={(panel) => console.log('add', panel)}
            removePanel={(id) => console.log('remove', id)}
            persistPanelData={(id, rows) => console.log('persist', id, rows.length)}
            persistLayout={(items: PanelLayout[]) => console.log('layout', items)}
        >
            <SampleDashboard.Provider value={dashboard}>{children}</SampleDashboard.Provider>
        </DashboardProvider>
    );
}
const SampleDashboard = React.createContext<Dashboard>(DASHBOARD);

// ─── Frames ───────────────────────────────────────────────────────

function Card({ title, children, height = 300 }: { title: string; children: ReactNode; height?: number }) {
    return (
        <div className="border border-midnight-border bg-midnight-surface flex flex-col">
            <div className="px-3 py-1.5 border-b border-midnight-border bg-midnight-elevated text-xs font-mono text-midnight-text-body">{title}</div>
            <div style={{ height }} className="min-h-0">{children}</div>
        </div>
    );
}

function Page({ children, className = '' }: { children: ReactNode; className?: string }) {
    return <div className={`bg-midnight-base text-midnight-text-body p-6 ${className}`}>{children}</div>;
}

// ─── Views ────────────────────────────────────────────────────────

function DashboardView() {
    const dashboard = React.useContext(SampleDashboard);
    return (
        <Page>
            <DashboardRenderer dashboard={dashboard} records={ORDERS} columns={COLUMNS} />
        </Page>
    );
}

function ExplorerView() {
    const dashboard = React.useContext(SampleDashboard);
    const [active, setActive] = useState<string | null>('orders_2026_h1');
    const states = [
        { state_id: 'orders_2026_h1', row_count: ORDERS.length },
        { state_id: 'returns_2026_h1', row_count: 212 },
        { state_id: 'web_sessions_2026_06', row_count: 48_211 },
    ];
    const panels = dashboard.panels!.filter((p) => ['m1', 'm2', 'm3', 'm4', 'line', 'bar'].includes(p.id)).map((p) => ({ ...p }));
    const small: DataExplorerProps['dashboard'] = { insights: dashboard.insights, panels };
    return (
        <div style={{ height: 1000 }}>
            <DataExplorer
                records={ORDERS}
                columns={COLUMNS}
                states={states}
                activeStateId={active}
                profile={profileOf(ORDERS)}
                dashboard={small}
                dashboardId="d1"
                savedDashboards={[{ id: 'd1', name: 'Sales overview' }]}
                onSelectState={setActive}
                onRefreshStates={() => undefined}
            />
        </div>
    );
}

function BuilderView() {
    return (
        <Page>
            <div className="border border-midnight-border bg-midnight-surface" style={{ height: 760 }}>
                <ChartBuilder records={ORDERS} columns={COLUMNS} stateId="orders_2026_h1" onSave={(panel) => console.log('add', panel)} />
            </div>
        </Page>
    );
}

const SQL = `SELECT region, COUNT(*) AS orders,
       ROUND(SUM(revenue), 0) AS revenue,
       ROUND(AVG(rating), 2) AS avg_rating
FROM data WHERE order_date >= '2026-04-01'
GROUP BY region ORDER BY revenue DESC`;

function SqlView() {
    return (
        <Page>
            <div className="border border-midnight-border bg-midnight-surface" style={{ height: 420 }}>
                {/* autoRun fires only when stateId is set. */}
                <SqlConsole columns={COLUMNS} stateId="orders_2026_h1" defaultSql={SQL} autoRun defaultColumnsOpen />
            </div>
        </Page>
    );
}

// Weekly revenue per region as LineView series (x = the week's Monday).
function weeklyByRegion(rows: Order[]): LineSerie[] {
    return REGIONS.map((region) => {
        const weeks = groupBy(rows.filter((r) => r.region === region), 'week');
        return {
            id: region,
            data: Object.keys(weeks).sort().map((w) => ({ x: new Date(`${w}T00:00:00`), y: aggregate(weeks[w], 'revenue', 'sum') })),
        };
    });
}

function Legend({ ids }: { ids: string[] }) {
    return (
        <div className="flex gap-4 px-3 pt-2 text-xs font-mono text-midnight-text-muted">
            {ids.map((id, i) => (
                <span key={id} className="flex items-center gap-1.5">
                    <span className="inline-block w-2.5 h-2.5" style={{ background: seriesColor(i) }} />{id}
                </span>
            ))}
        </div>
    );
}

function ChartsView() {
    const series = useMemo(() => weeklyByRegion(ORDERS), []);
    const fmtDay = (d: Date) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    return (
        <Page className="grid grid-cols-2 gap-4">
            <Card title="BarView · revenue by category (yFormat)">
                <BarView records={ORDERS} groupColumn="category" valueColumn="revenue" aggFn="sum" yFormat={money} style={{ showXLegend: false }} />
            </Card>
            <Card title="LineView · weekly revenue by region (time scale)">
                <div className="h-full flex flex-col">
                    <Legend ids={series.map((s) => String(s.id))} />
                    <div className="flex-1 min-h-0">
                        <LineView data={series} xColumn="week" yColumn="revenue" xScale="time" xFormat={fmtDay} yFormat={money} style={{ maxXTicks: 6, showXLegend: false, areaOpacity: 0 }} />
                    </div>
                </div>
            </Card>
            <Card title="PieView · orders by channel">
                <PieView records={ORDERS} groupColumn="channel" />
            </Card>
            <Card title="ScatterView · units vs revenue">
                <ScatterView records={ORDERS} xColumn="units" yColumn="revenue" />
            </Card>
        </Page>
    );
}

function HeatmapsView() {
    return (
        <Page className="grid grid-cols-2 gap-4">
            <Card title="HeatmapView · units sold, region × category, with totals" height={380}>
                <HeatmapView records={ORDERS} rowColumn="region" colColumn="category" valueColumn="units" aggFn="sum" rowOrder="total-desc" colOrder="total-desc" showTotals style={{ showXLegend: false, showYLegend: false, margin: { left: 110 } }} />
            </Card>
            <Card title="HeatmapPlusView · avg rating, coloured per row, with margins" height={380}>
                <HeatmapPlusView records={ORDERS} rowColumn="channel" colColumn="category" valueColumn="rating" labelStat="avg" colorStat="avg" scope="row" showMargins style={{ showXLegend: false, showYLegend: false, margin: { left: 80 } }} />
            </Card>
        </Page>
    );
}

// Daily totals for the last 30 days of the sample, for the sparklines.
function lastDays(rows: Order[], column: string, agg: string, days = 30): number[] {
    const byDay = groupBy(rows, 'order_date');
    return Object.keys(byDay).sort().slice(-days).map((d) => aggregate(byDay[d], column, agg));
}

function MetricsView() {
    const tiles = [
        { title: 'Revenue', config: { column: 'revenue', agg: 'sum', label: 'sum(revenue)' }, spark: lastDays(ORDERS, 'revenue', 'sum'), fmt: money, color: '#3987e5' },
        { title: 'Orders', config: { column: 'order_id', agg: 'count', label: 'count(*)' }, spark: lastDays(ORDERS, 'order_id', 'count'), fmt: undefined, color: '#2fb380' },
        { title: 'Units', config: { column: 'units', agg: 'sum', label: 'sum(units)' }, spark: lastDays(ORDERS, 'units', 'sum'), fmt: undefined, color: '#d9a43b' },
        { title: 'Average rating', config: { column: 'rating', agg: 'avg', label: 'avg(rating)' }, spark: lastDays(ORDERS.filter((o) => o.channel === 'Partner'), 'revenue', 'sum'), fmt: money, color: '#b07ce8' },
    ];
    // The fourth sparkline is partner revenue: an average hugs a flat line on
    // a zero-based sparkline, so it shows a total instead.
    const sparkTitles = ['revenue / day', 'orders / day', 'units / day', 'partner revenue / day'];
    return (
        <Page className="flex flex-col gap-4">
            <div className="grid grid-cols-4 gap-4">
                {tiles.map((t) => (
                    <Card key={t.title} title={`MetricView · ${t.title}`} height={130}>
                        <MetricView records={ORDERS} config={t.config} />
                    </Card>
                ))}
            </div>
            <div className="grid grid-cols-4 gap-4">
                {tiles.map((t, i) => (
                    <Card key={t.title} title={`SparklineView · ${sparkTitles[i]}`} height={84}>
                        <div className="px-3 pt-3"><SparklineView data={t.spark} color={t.color} showValue yFormat={t.fmt} /></div>
                    </Card>
                ))}
            </div>
            <Card title="InsightView" height={70}>
                <InsightView config={{ text: DASHBOARD.insights }} />
            </Card>
        </Page>
    );
}

function PivotDemo() {
    const rows = useMemo(() => ORDERS.map(({ region, channel, category }) => ({ region, channel, category })), []);
    return (
        <Page>
            <div className="border border-midnight-border bg-midnight-surface p-2" style={{ minHeight: 420 }}>
                <PivotView records={rows} />
            </div>
        </Page>
    );
}

const VIEWS: Record<string, () => React.JSX.Element> = {
    dashboard: DashboardView,
    explorer: ExplorerView,
    builder: BuilderView,
    sql: SqlView,
    charts: ChartsView,
    heatmaps: HeatmapsView,
    metrics: MetricsView,
    pivot: PivotDemo,
};

export default function Story() {
    const View = VIEWS[VIEW] ?? DashboardView;
    return (
        <ThemeProvider choice={{ defaultThemeId: THEME_ID, storageKey: null }}>
            <FullHost>
                <div id="shot" className="bg-midnight-base">
                    <View />
                </div>
            </FullHost>
        </ThemeProvider>
    );
}
