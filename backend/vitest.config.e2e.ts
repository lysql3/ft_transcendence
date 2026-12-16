import { defineConfig } from 'vitest/config';
import tsconfigPaths from 'vite-tsconfig-paths';


export default defineConfig({
  plugins: [tsconfigPaths()],
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    env: {
      BETTER_AUTH_SECRET: 'local-e2e-session-secret-not-for-deployment',
      FRONTEND_URL: 'http://localhost:5173',
      BETTER_AUTH_URL: 'http://localhost:3000',
      GITHUB_CLIENT_ID: '',
      GITHUB_CLIENT_SECRET: '',
      LOG_LEVEL: 'silent',
    },
  },
});
