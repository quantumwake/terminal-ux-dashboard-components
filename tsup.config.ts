import { defineConfig } from 'tsup';

export default defineConfig({
    // One entry per view as well as the index, so a host can import one view
    // (`@quantumwake/terminal-ux-dashboard-components/views/MetricView`)
    // without loading nivo, pivottable or codemirror for the others. Each
    // entry is self-contained (splitting stays off for the cjs build); the
    // views share only small pure helpers, so the copies are cheap.
    entry: {
        index: 'src/index.ts',
        format: 'src/format.ts',
        'views/MetricView': 'src/components/views/MetricView.tsx',
        'views/InsightView': 'src/components/views/InsightView.tsx',
        'views/BarView': 'src/components/views/BarView.tsx',
        'views/PieView': 'src/components/views/PieView.tsx',
        'views/LineView': 'src/components/views/LineView.tsx',
        'views/SparklineView': 'src/components/views/SparklineView.tsx',
        'views/ScatterView': 'src/components/views/ScatterView.tsx',
        'views/HeatmapView': 'src/components/views/HeatmapView.tsx',
        'views/HeatmapPlusView': 'src/components/views/HeatmapPlusView.tsx',
        'views/PivotView': 'src/components/views/PivotView.tsx',
    },
    format: ['esm', 'cjs'],
    dts: true,
    sourcemap: true,
    clean: true,
    external: [
        'react',
        'react-dom',
        'lucide-react',
        '@nivo/bar',
        '@nivo/line',
        '@nivo/pie',
        '@nivo/scatterplot',
        '@nivo/heatmap',
        'react-pivottable',
        '@quantumwake/terminal-ux-components',
        '@uiw/react-codemirror',
        '@codemirror/lang-sql',
        '@codemirror/autocomplete',
    ],
    treeshake: true,
    splitting: false,
});
