import { defineConfig } from 'vitest/config';

export default defineConfig({
    test: {
        environment: 'jsdom',
        setupFiles: ['./vitest.setup.ts'],
        // `npm run coverage`. CI publishes the total line % as the README badge.
        coverage: {
            provider: 'v8',
            reporter: ['text', 'json-summary'],
            include: ['src/**'],
            exclude: ['src/**/*.test.{ts,tsx}', 'src/**/*.d.ts'],
        },
    },
});
