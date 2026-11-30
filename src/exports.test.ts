/// <reference types="vite/client" />
import { describe, expect, it } from 'vitest';

// Every subpath in package.json "exports" is built from a tsup entry of the
// same name, so a host importing one view gets a file that exists and
// carries only that view's dependencies.
const raw = import.meta.glob(['../package.json', '../tsup.config.ts'], { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const sources = import.meta.glob('./**/*.{ts,tsx}');
const pkg = JSON.parse(raw['../package.json']);
const tsup = raw['../tsup.config.ts'];

describe('package exports', () => {
    const subpaths = Object.keys(pkg.exports).filter((k) => k !== '.');

    it('offers each view and the format helpers on their own', () => {
        expect(subpaths).toContain('./views/MetricView');
        expect(subpaths).toContain('./views/PivotView');
        expect(subpaths).toContain('./format');
    });

    it.each(subpaths.map((s) => [s]))('%s has a tsup entry and a source file', (subpath) => {
        const name = subpath.slice(2);
        const entry = new RegExp(`'?${name.replace('/', '\\/')}'?:\\s*'src/([^']+)'`).exec(tsup);
        expect(entry, `no tsup entry for ${name}`).not.toBeNull();
        expect(Object.keys(sources)).toContain(`./${entry![1]}`);
        expect(pkg.exports[subpath].import.default).toBe(`./dist/${name}.js`);
        expect(pkg.exports[subpath].require.default).toBe(`./dist/${name}.cjs`);
    });

    it('accepts the terminal-ux-components releases with the shell', () => {
        const range = pkg.peerDependencies['@quantumwake/terminal-ux-components'];
        expect(range).toContain('^0.16.0');
        expect(range).toContain('^0.3.5');
    });
});
