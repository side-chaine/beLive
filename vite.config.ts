import { defineConfig, type Plugin } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import tsconfigPaths from 'vite-tsconfig-paths'
import { resolve } from 'path'
import * as fs from 'node:fs'
import type { HtmlTagDescriptor } from 'vite'
import { execSync } from 'node:child_process'

/**
 * SEO: инъекция verification-мет в <head> index.html.
 * Теги добавляются ТОЛЬКО если соответствующая env задана (непустая).
 * Env: SEO_GOOGLE_SITE_VERIFICATION / SEO_YANDEX_VERIFICATION / SEO_BING_VERIFICATION
 */
function seoVerificationPlugin(): Plugin {
  return {
    name: 'seo-verification',
    transformIndexHtml() {
      const tags: HtmlTagDescriptor[] = []
      const map: Array<[string, string]> = [
        ['SEO_GOOGLE_SITE_VERIFICATION', 'google-site-verification'],
        ['SEO_YANDEX_VERIFICATION', 'yandex-verification'],
        ['SEO_BING_VERIFICATION', 'msvalidate.01'],
      ]
      for (const [envName, metaName] of map) {
        const value = process.env[envName]
        if (value && value.trim()) {
          tags.push({
            tag: 'meta',
            attrs: { name: metaName, content: value.trim() },
            injectTo: 'head',
          })
        }
      }
      return tags
    },
  }
}

/**
 * @TC-088: Mock feed API for local dev
 * Remove this plugin when deploying — production uses gateway Worker.
 */
function feedMockPlugin(): Plugin {
  return {
    name: 'feed-mock',
    configureServer(server) {
      // Intercept /api/feed before Vite static file handler
      server.middlewares.use('/api/feed', (_req, res) => {
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('X-Cache', 'MOCK');
        res.end(JSON.stringify({
          sections: [
            {
              id: 'featured', title: 'Избранное', type: 'hero-stack', sortOrder: 0,
            },
            {
              id: 'events', title: 'Ближайшие мероприятия', type: 'list', sortOrder: 1,
            },
            {
              id: 'tracks', title: 'Новинки', type: 'scroll', sortOrder: 2,
            },
          ],
          items: [
            {
              id: 'f1', type: 'event', title: 'Мастер-класс: Джаз', subtitle: 'Анна К.',
              description: 'Основы импровизации', priority: 10, status: 'published',
              eventDate: '2026-07-01', price: '1500₽', sectionId: 'featured',
            },
            {
              id: 'p1', type: 'poll', title: '🏆 Лучшее приложение для вокалистов 2026',
              priority: 5, status: 'published', sectionId: 'featured',
              data: { options: [{ id: 'opt1', title: 'Vocal Pitch Monitor', votes: 12 }, { id: 'opt2', title: 'SingTrue', votes: 8 }] },
            },
            {
              id: 'e1', type: 'event', title: 'Вокальный вечер', subtitle: 'Студия beLive',
              description: 'Онлайн стрим', priority: 0, status: 'published', sectionId: 'events',
              eventDate: '2026-06-20', price: 'Бесплатно',
              coverR2Key: null, // будет заполняться ботом через R2
            },
            {
              id: 't1', type: 'track', title: 'Bohemian Rhapsody', subtitle: 'Queen',
              priority: 0, status: 'published', sectionId: 'tracks',
            },
            {
              id: 't2', type: 'track', title: 'Yesterday', subtitle: 'The Beatles',
              priority: 0, status: 'published', sectionId: 'tracks',
            },
          ],
          generatedAt: Date.now(),
        }));
      });
    },
  };
}

/**
 * @S1-1: Копирует vendor worklet (SignalsmithStretch.mjs) в public/vendor/ как
 * статический файл — escape-hatch библиотеки (moduleUrl). Без этого минификатор
 * ломает замыкание worklet (function.toString() → ReferenceError → тишина в проде).
 */
function copySignalsmithWorklet(): Plugin {
  return {
    name: 'copy-signalsmith-worklet',
    buildStart() {
      fs.mkdirSync('public/vendor', { recursive: true })
      fs.cpSync('src/audio/engine-v3/vendor/SignalsmithStretch.mjs', 'public/vendor/SignalsmithStretch.mjs')
    },
  }
}

/**
 * @PR-1 build-sha: детерминированный короткий SHA сборки для приёмки ДО/ПОСЛЕ на J8.
 * CI: CF_PAGES_COMMIT_SHA → локально: git rev-parse --short HEAD → иначе 'dev'.
 */
function resolveBuildSha(): string {
  const fromEnv = process.env.CF_PAGES_COMMIT_SHA
  if (fromEnv && fromEnv.trim()) {return fromEnv.trim().slice(0, 9)}
  try {
    return execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] })
      .toString()
      .trim()
      .slice(0, 9)
  } catch {
    return 'dev'
  }
}

export default defineConfig({
  root: './',
  base: process.env.CF_PAGES ? '/' : '/beLive/',
  publicDir: 'public',
  define: {
    __BUILD_SHA__: JSON.stringify(resolveBuildSha()),
  },

  build: {
    outDir: 'dist',
    minify: 'esbuild',
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html')
      },
      output: {
        format: 'es',
      },
    },
    copyPublicDir: true,
  },

  worker: {
    format: 'es',
  },

  plugins: [
    tsconfigPaths(),
    feedMockPlugin(), // @TC-088: Remove for production
    copySignalsmithWorklet(),
    seoVerificationPlugin(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'auto',

      manifest: {
        name: 'beLive',
        short_name: 'beLive',
        description: 'Karaoke Rehearsal | Concert Live',
        theme_color: '#6366f1',
        background_color: '#6366f1',
        display: 'standalone',
        orientation: 'landscape',
        scope: '/',
        start_url: '/',
        icons: [
          {
            src: '/img/icon-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any'
          },
          {
            src: '/img/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable'
          }
        ]
      },

      workbox: {
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2,mp4}', '**/*.wasm'],
        globIgnores: ['**/*.jpg', '**/*.jpeg'],
        runtimeCaching: [
          {
            urlPattern: /\.(jpg|jpeg)$/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'images-cache',
              expiration: {
                maxEntries: 100,
                maxAgeSeconds: 60 * 60 * 24 * 30
              }
            }
          },
          {
            urlPattern: /^https:\/\/cdn\.jsdelivr\.net\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'cdn-cache',
              expiration: {
                maxEntries: 10,
                maxAgeSeconds: 60 * 60 * 24 * 365
              }
            }
          },
          {
            urlPattern: /^https:\/\/esm\.sh\/.*/i,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'esm-cache',
              networkTimeoutSeconds: 10
            }
          },
          // @TC-088: Aurora Stage feed API cache
          {
            urlPattern: /^https:\/\/belive-gateway\.nikitosss007\.workers\.dev\/api\/feed/i,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'feed-cache',
              networkTimeoutSeconds: 5,
              expiration: {
                maxEntries: 10,
                maxAgeSeconds: 60
              }
            }
          }
        ],
        cleanupOutdatedCaches: true,
        skipWaiting: true,
        clientsClaim: true
      }
    })
  ],

  optimizeDeps: {
    exclude: ['@libraz/libsonare', 'signalsmith-stretch'],
  },

  server: {
    host: '0.0.0.0',
    port: 3000,
    // Песочница: воркер MVSEP пускает только Origin https://app.mybelive.com,
    // поэтому браузер с localhost:3000 блокировал бы ответ. Дев-прокси делает
    // запрос same-origin для браузера и подставляет разрешённый Origin наружу.
    proxy: {
      '/mvsep-worker': {
        target: 'https://belive-mvsep.nikitosss007.workers.dev',
        changeOrigin: true,
        secure: true,
        rewrite: (path) => path.replace(/^\/mvsep-worker/, ''),
        headers: { Origin: 'https://app.mybelive.com' },
      },
    },
  }
})
