// README screenshots: bundles examples/showcase/story.tsx, serves it on a
// local port, and shoots each view with the local Chrome (playwright-core).
//
//   npm run shots                         all shots into docs/screenshots
//   npm run shots -- --only builder,sql   just these
//   npm run shots -- --theme light --out /tmp/shots
//
// The story also has ?view=pivot (PivotView), left out of the set because
// react-pivottable's light controls show through the dark override.
//
// The page loads Tailwind's play CDN with midnight-* mapped to the --m-*
// variables terminal-ux-components' ThemeProvider writes, as a Tailwind host
// does, and IBM Plex from Google Fonts, so it needs the network. Chrome comes
// from CHROME_PATH or the macOS default.

import { createServer } from 'node:http'
import { mkdirSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { build } from 'esbuild'
import { chromium } from 'playwright-core'

const MIDNIGHT = ['base', 'surface', 'elevated', 'raised', 'input', 'border', 'border-subtle', 'border-glow', 'text-primary', 'text-secondary', 'text-body', 'text-muted', 'text-subdued', 'text-disabled', 'text-hint', 'text-label', 'accent', 'accent-bright', 'accent-glow']
const STATES = { danger: '#ef4444', 'danger-bright': '#f87171', warning: '#f59e0b', 'warning-bright': '#fbbf24', success: '#10b981', 'success-bright': '#34d399', info: '#3b82f6', 'info-bright': '#60a5fa' }
const COLORS = { ...Object.fromEntries(MIDNIGHT.map((k) => [k, `var(--m-${k})`])), ...STATES }
const FONTS = { mono: ['IBM Plex Mono', 'ui-monospace', 'monospace'], sans: ['IBM Plex Sans', 'ui-sans-serif', 'sans-serif'], 'ibm-plex': ['IBM Plex Mono', 'monospace'] }
const TAILWIND = `<script src="https://cdn.tailwindcss.com/3.4.17"></script><script>tailwind.config={theme:{extend:{fontFamily:${JSON.stringify(FONTS)},colors:{midnight:${JSON.stringify(COLORS)}}}}}</script>`

const PAGE = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${TAILWIND}
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600&family=IBM+Plex+Sans:wght@400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/story.css">
<style>body{margin:0;background:var(--m-base,#0f0e0d);font-family:'IBM Plex Sans',sans-serif}button{font:inherit}</style></head>
<body><div id="story"></div><script src="/story.js"></script></body></html>`

// Each shot: the story view, the viewport, and what to do before the shot.
const SHOTS = [
    { name: 'dashboard', view: 'dashboard', width: 1440, height: 900 },
    { name: 'data-explorer', view: 'explorer', width: 1440, height: 1000 },
    {
        name: 'chart-builder', view: 'builder', width: 1440, height: 820,
        async act(page) {
            const addIn = (label) => page.locator('div', { has: page.locator(`> div:text-is("${label}")`) }).getByRole('button', { name: 'Add' })
            await addIn('X Axis / Group By').click()
            await page.getByRole('button', { name: /^channel/ }).click()
            await addIn('Y Axis / Values').click()
            await page.getByRole('button', { name: /^revenue/ }).click()
            await page.locator('select:has(option[value="distinct"])').first().selectOption('sum')
            // A filter: region = Europe.
            await page.locator('div', { has: page.locator('> div:text-is("Filters")') }).getByRole('button', { name: 'Add' }).click()
            await page.locator('select:has(option[value="ship_days"])').first().selectOption('region')
            await page.getByPlaceholder('value').fill('Europe')
            await page.getByPlaceholder('Chart title...').fill('Europe: revenue by channel')
            await page.getByRole('button', { name: /SQL/ }).last().click()
        },
    },
    { name: 'sql-console', view: 'sql', width: 1440, height: 470 },
    { name: 'charts', view: 'charts', width: 1440, height: 740 },
    { name: 'heatmaps', view: 'heatmaps', width: 1440, height: 480 },
    { name: 'metrics-sparklines', view: 'metrics', width: 1440, height: 470 },
]

const STORY = resolve('examples/showcase/story.tsx')
const ENTRY = `import React from 'react'; import { createRoot } from 'react-dom/client'; import Story from ${JSON.stringify(STORY)};
createRoot(document.getElementById('story')).render(React.createElement(Story));`

// react-pivottable is CommonJS with an __esModule default. This package is
// "type": "module", so esbuild gives PivotView's default import Node's
// meaning (the whole exports object); the shim hands it the component.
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

// The bundle is a script and, from react-pivottable's import, a stylesheet;
// both stay in memory and are served as /story.js and /story.css.
async function bundle(outdir) {
    const out = await build({
        stdin: { contents: ENTRY, resolveDir: process.cwd(), loader: 'tsx', sourcefile: 'shots-entry.tsx' },
        bundle: true,
        write: false,
        outdir,
        format: 'iife',
        jsx: 'automatic',
        loader: { '.css': 'css' },
        define: { 'process.env.NODE_ENV': '"production"', global: 'window' },
        plugins: [pivotInterop],
        logLevel: 'warning',
    })
    const files = {}
    for (const f of out.outputFiles) files[f.path.endsWith('.css') ? '/story.css' : '/story.js'] = f.text
    files['/story.css'] ??= ''
    return files
}

async function main() {
    const { values } = parseArgs({
        options: {
            out: { type: 'string', default: 'docs/screenshots' },
            only: { type: 'string' },
            theme: { type: 'string', default: 'graphite' },
            scale: { type: 'string', default: '1' },
            chrome: { type: 'string', default: process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' },
        },
    })
    const only = values.only ? new Set(values.only.split(',')) : null
    const files = await bundle(resolve('.shots-build')) // in memory: write is off
    const server = createServer((req, res) => {
        const path = req.url.split('?')[0]
        if (files[path] != null) {
            res.writeHead(200, { 'content-type': path.endsWith('.css') ? 'text/css' : 'text/javascript' })
            return res.end(files[path])
        }
        res.writeHead(200, { 'content-type': 'text/html' })
        res.end(PAGE)
    })
    await new Promise((r) => server.listen(0, '127.0.0.1', r))
    const port = server.address().port
    mkdirSync(values.out, { recursive: true })
    const browser = await chromium.launch({ executablePath: values.chrome, headless: true })
    try {
        for (const shot of SHOTS) {
            if (only && !only.has(shot.name)) continue
            const page = await browser.newPage({ viewport: { width: shot.width, height: shot.height }, deviceScaleFactor: Number(values.scale) })
            const errors = []
            page.on('pageerror', (e) => errors.push(e.message))
            await page.goto(`http://127.0.0.1:${port}/?view=${shot.view}&theme=${values.theme}`, { waitUntil: 'networkidle' })
            await page.evaluate(() => document.fonts.ready)
            await page.waitForTimeout(400)
            if (errors.length) throw new Error(`${shot.name}: the story threw: ${errors.join('; ')}`)
            if (shot.act) {
                await shot.act(page)
                await page.waitForTimeout(600)
            }
            if (errors.length) throw new Error(`${shot.name}: the story threw: ${errors.join('; ')}`)
            // Grow the viewport to the page first: a full-page shot of a taller
            // page drops the scrollbar mid-capture, and react-grid-layout then
            // re-measures and animates (200 ms) while the shot is taken.
            const height = await page.evaluate(() => document.documentElement.scrollHeight)
            if (height > shot.height) await page.setViewportSize({ width: shot.width, height })
            await page.evaluate(() => window.dispatchEvent(new Event('resize')))
            await page.waitForTimeout(800)
            const file = join(values.out, `${shot.name}.png`)
            await page.screenshot({ path: file, fullPage: true })
            console.log(`${file}  ${(statSync(file).size / 1024).toFixed(0)} KB`)
            await page.close()
        }
    } finally {
        await browser.close()
        server.close()
    }
}

main().catch((e) => {
    console.error(e)
    process.exit(2)
})
