import { defineConfig } from "vite";
import { resolve } from "node:path";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { siteMetadata } from './scripts/site-metadata.mjs';
const navigationSource = readFileSync(new URL('./public/page-transition-fallback.js', import.meta.url), 'utf8');
const navigationAsset = `assets/page-transition-fallback-${createHash('sha256').update(navigationSource).digest('hex').slice(0, 12)}.js`;

export default defineConfig({
  plugins: [siteMetadata(), { name: 'bloom-navigation-fallback', generateBundle() { this.emitFile({ type: 'asset', fileName: navigationAsset, source: navigationSource }); }, transformIndexHtml: { order: 'post', handler: (html, context) => [{ tag: 'script', attrs: { src: context.server ? '/page-transition-fallback.js' : `/${navigationAsset}` }, injectTo: 'head-prepend' }] } }],
  server: {
    proxy: {
      "/v1/content": "http://127.0.0.1:8110",
      "/api": "http://127.0.0.1:8110",
      "/v1/account": "http://127.0.0.1:8110",
      "/v1/tickets": "http://127.0.0.1:8110",
      "/v1/owner": "http://127.0.0.1:8110",
      "/v1/social": "http://127.0.0.1:8110",
    },
  },
  build: {
    target: "es2022",
    assetsInlineLimit: 0,
    rollupOptions: {
      input: {
        adminConnect: resolve(__dirname, "admin-connect/index.html"),
        home: resolve(__dirname, "index.html"),
        changelog: resolve(__dirname, "changelog/index.html"),
        support: resolve(__dirname, "support/index.html"),
        tickets: resolve(__dirname, "tickets/index.html"),
        team: resolve(__dirname, "team/index.html"),
        community: resolve(__dirname, "community/index.html"),
        signin: resolve(__dirname, "signin/index.html"),
        connect: resolve(__dirname, "connect/index.html"),
        connected: resolve(__dirname, "connect/connected/index.html"),
        dashboard: resolve(__dirname, "dashboard/index.html"),
        owner: resolve(__dirname, "owner/index.html"),
        privacyPolicy: resolve(__dirname, "privacypolicy/index.html"),
        termsOfService: resolve(__dirname, "tos/index.html"),
      },
    },
  },
});
