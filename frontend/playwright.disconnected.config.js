import { defineConfig, devices } from '@playwright/test';
/**
 * Runs disconnected-state specs against the frontend without a backend service.
 */
export default defineConfig({
    testDir: './tests',
    testMatch: '**/*.disconnected.spec.js',
    fullyParallel: true,
    reporter: 'list',
    use: {
        baseURL: 'http://127.0.0.1:5181',
        trace: 'retain-on-failure',
        ...devices['Desktop Chrome'],
    },
    webServer: {
        command: 'npm run dev -- --host 127.0.0.1 --port 5181',
        url: 'http://127.0.0.1:5181',
        reuseExistingServer: true,
        timeout: 30_000,
    },
});
