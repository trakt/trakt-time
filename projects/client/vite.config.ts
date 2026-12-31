import { paraglideVitePlugin } from '@inlang/paraglide-js';
import adapter from '@sveltejs/adapter-cloudflare';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import { svelteTesting } from '@testing-library/svelte/vite';
import { Environment } from '@trakt/api';
import { withPwa } from '@vite-pwa/sveltekit';
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { defineConfig } from 'vite';
import { manifest } from './src/lib/pwa/manifest.ts';

function findGitRoot(dir: string): string {
  if (fs.existsSync(path.join(dir, '.git'))) {
    return dir;
  }

  const parentDir = path.resolve(dir, '..');

  if (parentDir === dir) {
    throw new Error('Git root directory not found!');
  }

  return findGitRoot(parentDir);
}

function getGitCommitHash() {
  try {
    return execSync('git rev-parse --short HEAD').toString().trim();
  } catch (error) {
    console.warn('Failed to get git commit hash:', error);
    return 'unknown';
  }
}

const GIT_COMMIT_HASH = getGitCommitHash();

const MONOREPO_ROOT = findGitRoot(import.meta.dirname);

const TRAKT_TARGET_ENVIRONMENT = Environment.production;

const TRAKT_API_PROXY_TARGET = process.env.IS_LOCAL
  ? 'http://localhost:8787'
  : TRAKT_TARGET_ENVIRONMENT;

const IS_DOCTOR = process.env.IS_DOCTOR === 'true';

export default defineConfig(({ mode }) => ({
  define: {
    TRAKT_CLIENT_ID: `"${process.env.TRAKT_CLIENT_ID}"`,
    KLIPY_API_KEY: JSON.stringify(process.env.KLIPY_API_KEY ?? ''),
    TRAKT_MODE: `"${mode}${process.env.IS_PREVIEW ? '-preview' : ''}"`,
    TRAKT_TARGET_ENVIRONMENT: `"${TRAKT_TARGET_ENVIRONMENT}"`,
    TRAKT_GIT_SHA: `"${GIT_COMMIT_HASH}"`,
  },

  server: {
    fs: {
      allow: [MONOREPO_ROOT],
    },
    proxy: {
      '/api/trakt': {
        target: TRAKT_API_PROXY_TARGET,
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/trakt/, ''),
      },
    },
    host: '0.0.0.0',
  },

  plugins: [
    withPwa(
      {
        preprocess: vitePreprocess(),
        adapter: adapter({
          platformProxy: {
            persist: false,
          },
        }),
        serviceWorker: {
          register: false,
        },
        paths: {
          relative: false,
        },
        output: {
          linkHeaderPreload: true,
        },
        alias: {
          $lib: 'src/lib',
          $mocks: 'src/mocks',
          $worker: 'src/worker',
          $test: 'test',
          $style: 'src/style',
          $types: '.svelte-kit/types/src/routes',
        },
      },
      {
        injectRegister: false,
        strategies: 'buildSW',
        filename: 'service-worker.js',
        manifest,
        manifestFilename: 'manifest.webmanifest',
        buildSW: {
          swSrc: 'src/service-worker/index.ts',
          injectionPoint: undefined,
        },
        devOptions: {
          enabled: true,
        },
      },
    ),
    paraglideVitePlugin({
      project: './i18n/project.inlang',
      outdir: './src/lib/paraglide',
    }),
    svelteTesting(),
  ],

  build: {
    sourcemap: !IS_DOCTOR,
    minify: IS_DOCTOR ? false : undefined,
  },

  //TODO enable globals when typings are fixed
  test: {
    include: [
      'src/**/*.{test,spec}.{js,ts}',
      '.scripts/**/*.{test,spec}.{js,ts}',
      'i18n/**/*.{test,spec}.{js,ts}',
    ],
    environment: 'jsdom',
    setupFiles: ['./vitest-setup.ts'],
    coverage: {
      provider: 'istanbul',
      reporter: ['clover', 'lcov'],
      exclude: [
        '.svelte-kit/**',
        'test/**',
        'static/**',
        'src/routes/_design_system/**',
        'src/mocks/**',
        'src/lib/paraglide/**',
      ],
    },
    reporters: process.env.GITHUB_ACTIONS ? ['dot', 'github-actions'] : ['dot'],
  },

  resolve: process.env.VITEST
    ? {
        conditions: ['browser'],
      }
    : undefined,
}));
