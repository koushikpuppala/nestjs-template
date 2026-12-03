import { loadEnv } from 'vite'
import { defineConfig } from 'vitest/config'

export default defineConfig({
	resolve: { tsconfigPaths: true },
	test: {
		globals: true,
		root: './',
		include: ['**/*.e2e-spec.ts'],
		// Reads .env (and the real environment) so the tests use the same database as `pnpm start:dev`.
		env: { ...loadEnv('test', process.cwd(), ''), LOG_LEVEL: 'error' },
		// Every test file shares one database, so run them one after another.
		fileParallelism: false,
	},
})
