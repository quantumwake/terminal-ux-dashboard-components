// The examples site: every view of examples/showcase/story.tsx behind one
// index page, as static files in examples/dist (GitHub Pages serves them).
//
//   npm run examples:build     → examples/dist
//   npm run examples           → build, then serve on http://localhost:5180
//
// The story is bundled with esbuild exactly as scripts/shots.mjs does, and
// Tailwind comes from its play CDN with midnight-* mapped to the theme's
// --m-* variables, as a host app would configure it.

import { createServer } from 'node:http'
import { mkdirSync, readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs'
import { extname, join, resolve } from 'node:path'
import { build } from 'esbuild'

const OUT = resolve('examples/dist')
const STORY = resolve('examples/showcase/story.tsx')
const REPO = 'https://github.com/quantumwake/terminal-ux-dashboard-components'

const VIEWS = [
    ['dashboard', 'Dashboard', 'DashboardRenderer', 'A saved dashboard on a draggable grid: metric tiles, a time series, bars, a donut and a heatmap, each panel running its own SQL.'],
    ['explorer', 'Data explorer', 'DataExplorer', 'The full workbench a logged-in host gets: browse the dataset, build panels and arrange them into a dashboard.'],
    ['builder', 'Chart builder', 'ChartBuilder', 'Pick group-by columns, aggregates and filters; the builder writes the SQL and previews the chart.'],
    ['sql', 'SQL console', 'SqlConsole', 'Run SQL against the dataset (a view named data) and page through the results.'],
    ['charts', 'Charts', 'BarView · LineView · PieView · ScatterView', 'The chart views on their own, driven by plain records.'],
    ['heatmaps', 'Heatmaps', 'HeatmapView · HeatmapPlusView', 'Two-dimensional aggregates, with and without marginal totals.'],
    ['metrics', 'Metrics', 'MetricView · SparklineView · InsightView', 'Single numbers, trends and a written insight card.'],
    ['pivot', 'Pivot table', 'PivotView', 'react-pivottable, drag fields between rows and columns. Its own light controls show through the dark theme.'],
]
const THEMES = ['graphite', 'dark', 'light', 'linen', 'slate', 'dusk', 'tide', 'bbs', 'phosphor', 'october']

const MIDNIGHT = ['base', 'surface', 'elevated', 'raised', 'input', 'border', 'border-subtle', 'border-glow', 'text-primary', 'text-secondary', 'text-body', 'text-muted', 'text-subdued', 'text-disabled', 'text-hint', 'text-label', 'accent', 'accent-bright', 'accent-glow']
const STATES = { danger: '#ef4444', 'danger-bright': '#f87171', warning: '#f59e0b', 'warning-bright': '#fbbf24', success: '#10b981', 'success-bright': '#34d399', info: '#3b82f6', 'info-bright': '#60a5fa' }
const COLORS = { ...Object.fromEntries(MIDNIGHT.map((k) => [k, `var(--m-${k})`])), ...STATES }
const FONTS = { mono: ['IBM Plex Mono', 'ui-monospace', 'monospace'], sans: ['IBM Plex Sans', 'ui-sans-serif', 'sans-serif'], 'ibm-plex': ['IBM Plex Mono', 'monospace'] }
const TAILWIND = `<script src="https://cdn.tailwindcss.com/3.4.17"></script><script>tailwind.config={theme:{extend:{fontFamily:${JSON.stringify(FONTS)},colors:{midnight:${JSON.stringify(COLORS)}}}}}</script>`
const FONT_LINK = '<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600&family=IBM+Plex+Sans:wght@400;500;600;700&display=swap" rel="stylesheet">'

const FRAME = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${TAILWIND}
${FONT_LINK}<link rel="stylesheet" href="story.css">
<style>body{margin:0;background:var(--m-base,#0f0e0d);font-family:'IBM Plex Sans',sans-serif}button{font:inherit}</style></head>
<body><div id="story"></div><script src="story.js"></script></body></html>`

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')

const INDEX = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>terminal-ux-dashboard-components · examples</title>${FONT_LINK}
<style>
:root{--bg:#0d0c0b;--panel:#161412;--line:#2a2622;--text:#ece6dd;--muted:#9a9086;--accent:#e8743b}
*{box-sizing:border-box}html,body{margin:0;height:100%;background:var(--bg);color:var(--text);font-family:'IBM Plex Sans',system-ui,sans-serif}
a{color:var(--accent);text-decoration:none}a:hover{text-decoration:underline}
.app{display:grid;grid-template-columns:260px 1fr;height:100%}
aside{border-right:1px solid var(--line);background:var(--panel);display:flex;flex-direction:column;min-height:0}
.brand{padding:16px 16px 12px;border-bottom:1px solid var(--line)}
.brand b{display:block;font-family:'IBM Plex Mono',monospace;font-size:13px}.brand span{font-size:12px;color:var(--muted)}
nav{overflow:auto;padding:8px 0;flex:1}
nav button{all:unset;cursor:pointer;display:block;width:100%;box-sizing:border-box;padding:9px 16px;font-size:13px;border-left:2px solid transparent}
nav button small{display:block;color:var(--muted);font-family:'IBM Plex Mono',monospace;font-size:11px;margin-top:2px}
nav button:hover{background:#1e1b18}nav button[aria-current=true]{border-left-color:var(--accent);background:#221d18}
.side-foot{border-top:1px solid var(--line);padding:12px 16px;font-size:12px;display:flex;gap:14px;flex-wrap:wrap}
main{display:flex;flex-direction:column;min-width:0;min-height:0}
header{display:flex;align-items:center;gap:16px;padding:12px 20px;border-bottom:1px solid var(--line);flex-wrap:wrap}
header h1{font-size:16px;margin:0}header p{margin:2px 0 0;font-size:13px;color:var(--muted);max-width:760px}
header .grow{flex:1;min-width:240px}
select{background:var(--panel);color:var(--text);border:1px solid var(--line);border-radius:6px;padding:6px 8px;font:inherit;font-size:13px}
iframe{flex:1;width:100%;border:0;background:#0f0e0d}
@media (max-width:760px){.app{grid-template-columns:1fr;grid-template-rows:auto 1fr}aside{border-right:0;border-bottom:1px solid var(--line)}nav{display:flex;overflow-x:auto;padding:0}nav button{width:auto;white-space:nowrap;border-left:0;border-bottom:2px solid transparent}nav button small{display:none}nav button[aria-current=true]{border-bottom-color:var(--accent)}.side-foot{display:none}}
</style></head><body><div class="app">
<aside><div class="brand"><b>terminal-ux-dashboard-components</b><span>live examples · sample data, in-memory SQL</span></div>
<nav id="nav">${VIEWS.map(([id, label, comp]) => `<button data-id="${id}">${esc(label)}<small>${esc(comp)}</small></button>`).join('')}</nav>
<div class="side-foot"><a href="${REPO}#readme">docs</a><a href="${REPO}">github</a><a href="https://www.npmjs.com/package/@quantumwake/terminal-ux-dashboard-components">npm</a><a href="https://quantumwake.github.io/">all projects</a></div></aside>
<main><header><div class="grow"><h1 id="title"></h1><p id="desc"></p></div>
<label style="font-size:13px;color:var(--muted)">theme <select id="theme">${THEMES.map((t) => `<option>${t}</option>`).join('')}</select></label>
<a href="${REPO}/blob/main/examples/showcase/story.tsx" style="font-size:13px">source ↗</a></header>
<iframe id="frame" title="example"></iframe></main></div>
<script>
const VIEWS=${JSON.stringify(VIEWS)};
const frame=document.getElementById('frame'),theme=document.getElementById('theme');
function route(){const [id,t]=(location.hash.slice(2)||'dashboard').split('/');const v=VIEWS.find(x=>x[0]===id)||VIEWS[0];
theme.value=t&&${JSON.stringify(THEMES)}.includes(t)?t:'graphite';
document.getElementById('title').textContent=v[1];document.getElementById('desc').textContent=v[3];
document.querySelectorAll('#nav button').forEach(b=>b.setAttribute('aria-current',b.dataset.id===v[0]));
const src='frame.html?view='+v[0]+'&theme='+theme.value;if(frame.getAttribute('src')!==src)frame.setAttribute('src',src);}
document.getElementById('nav').addEventListener('click',e=>{const b=e.target.closest('button');if(b)location.hash='#/'+b.dataset.id+(theme.value!=='graphite'?'/'+theme.value:'');});
theme.addEventListener('change',()=>{const id=(location.hash.slice(2)||'dashboard').split('/')[0];location.hash='#/'+id+'/'+theme.value;});
addEventListener('hashchange',route);route();
</script></body></html>`

// react-pivottable is CommonJS with an __esModule default; see scripts/shots.mjs.
const pivotInterop = {
    name: 'pivot-interop',
    setup(b) {
        b.onResolve({ filter: /^react-pivottable\/PivotTableUI$/ }, () => ({ path: 'pivot', namespace: 'pivot-interop' }))
        b.onLoad({ filter: /.*/, namespace: 'pivot-interop' }, () => ({
            contents: "import m from 'react-pivottable/PivotTableUI.js'; export default m.default ?? m;",
            resolveDir: process.cwd(),
            loader: 'js',
        }))
    },
}

async function buildSite() {
    rmSync(OUT, { recursive: true, force: true })
    mkdirSync(OUT, { recursive: true })
    await build({
        stdin: {
            contents: `import React from 'react'; import { createRoot } from 'react-dom/client'; import Story from ${JSON.stringify(STORY)};
createRoot(document.getElementById('story')).render(React.createElement(Story));`,
            resolveDir: process.cwd(), loader: 'tsx', sourcefile: 'site-entry.tsx',
        },
        bundle: true,
        minify: true,
        outfile: join(OUT, 'story.js'),
        format: 'iife',
        jsx: 'automatic',
        loader: { '.css': 'css' },
        define: { 'process.env.NODE_ENV': '"production"', global: 'window' },
        plugins: [pivotInterop],
        logLevel: 'warning',
    })
    if (!existsSync(join(OUT, 'story.css'))) writeFileSync(join(OUT, 'story.css'), '')
    writeFileSync(join(OUT, 'frame.html'), FRAME)
    writeFileSync(join(OUT, 'index.html'), INDEX)
    console.log(`examples site → ${OUT}`)
}

await buildSite()

if (process.argv.includes('--serve')) {
    const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' }
    createServer((req, res) => {
        const path = req.url.split('?')[0].replace(/\/$/, '/index.html')
        try {
            const body = readFileSync(join(OUT, path))
            res.writeHead(200, { 'content-type': TYPES[extname(path)] ?? 'application/octet-stream' })
            res.end(body)
        } catch {
            res.writeHead(404).end('not found')
        }
    }).listen(5180, () => console.log('http://localhost:5180/'))
}
