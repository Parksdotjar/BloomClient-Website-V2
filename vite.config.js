import { defineConfig } from "vite";
import { resolve } from "node:path";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { projectRoutes } from "./scripts/project-routes.mjs";
import { siteMetadata } from './scripts/site-metadata.mjs';
const navigationSource = readFileSync(new URL('./public/page-transition-fallback.js', import.meta.url), 'utf8');
const navigationAsset = `assets/page-transition-fallback-${createHash('sha256').update(navigationSource).digest('hex').slice(0, 12)}.js`;

export default defineConfig({
  css: {
    postcss: {
      plugins: [{
        postcssPlugin: 'delight-presentation-layers',
        Once(root) {
          const file = root.source?.input.file?.replaceAll('\\', '/');
          if (!file || file.endsWith('/delight-design.css') || file.includes('/node_modules/')) return;
          const rules = root.nodes.filter(node => node.type === 'rule' ||
            (node.type === 'atrule' && ['media', 'supports', 'container'].includes(node.name)));
          // Each HTML entry can load a different CSS chunk first. Establish the
          // same layer order before any imported page rules claim precedence.
          root.prepend({ name: 'layer', params: 'legacy, site' });
          if (!rules.length) return;
          const first = rules[0];
          first.before({ name: 'layer', params: 'site' });
          const layer = first.prev();
          for (const rule of rules) layer.append(rule);
        },
      }],
    },
  },
  plugins: [projectRoutes(), siteMetadata(), {
    name: 'replay-account-menu',
    transformIndexHtml(html) {
      return html.includes('data-account-control')
        ? [{ tag: 'script', attrs: { defer: true, src: '/replay-account-menu.js' }, injectTo: 'head' }]
        : [];
    },
  }, {
    name: 'bloom-navigation-fallback',
    generateBundle() { this.emitFile({ type: 'asset', fileName: navigationAsset, source: navigationSource }); },
    transformIndexHtml: { order: 'post', handler(html, context) {
      const attrs = { src: context.server ? '/page-transition-fallback.js' : `/${navigationAsset}` };
      const replay = context.path.startsWith('/replay/');
      if (replay) attrs.blocking = 'render';
      return [{ tag: 'script', attrs, injectTo: replay ? 'head' : 'head-prepend' }];
    } },
  }],
  server: {
    proxy: {
      "/v1/partner": process.env.DELIGHT_LOCAL_COSMETICS_ORIGIN || "http://127.0.0.1:8110",
      "/v1/capes": process.env.DELIGHT_LOCAL_COSMETICS_ORIGIN || "http://127.0.0.1:8110",
      "/v1/replay": "http://127.0.0.1:8110",
      "/v1/content": "http://127.0.0.1:8110",
      "/api": process.env.DELIGHT_LOCAL_COSMETICS_ORIGIN || (process.env.DELIGHT_LOCAL_PLAYER_PREVIEW ? "https://127.0.0.1:19194" : "http://127.0.0.1:8110"),
      "/v1/account": process.env.DELIGHT_LOCAL_COSMETICS_ORIGIN || (process.env.DELIGHT_LOCAL_PLAYER_PREVIEW ? "https://127.0.0.1:19194" : "http://127.0.0.1:8110"),
      "/v1/tickets": "http://127.0.0.1:8110",
      "/v1/owner": "http://127.0.0.1:8110",
      "/v1/social": process.env.DELIGHT_LOCAL_PLAYER_PREVIEW ? "https://127.0.0.1:19194" : "http://127.0.0.1:8110",
      "/v1/editors-verification": "http://127.0.0.1:8126",
    },
  },
  build: {
    target: "es2022",
    assetsInlineLimit: 0,
    rollupOptions: {
      input: {
        partners: resolve(__dirname, "partners/index.html"),
        partnerAccount: resolve(__dirname, "dashboard/partner/index.html"),
        linkPlayer: resolve(__dirname, "link-player/index.html"),
        adminConnect: resolve(__dirname, "admin-connect/index.html"),
        home: resolve(__dirname, "index.html"),
        client: resolve(__dirname, "projects/delight-launcher/index.html"),
        studio: resolve(__dirname, "projects/delight-studio/index.html"),
        downloads: resolve(__dirname, "downloads/index.html"),
        studioMotion: resolve(__dirname, "projects/delight-studio/motion/index.html"),
        studioColor: resolve(__dirname, "projects/delight-studio/color/index.html"),
        studioWorkflow: resolve(__dirname, "projects/delight-studio/workflow/index.html"),
        studioDownloads: resolve(__dirname, "projects/delight-studio/downloads/index.html"),
        changelog: resolve(__dirname, "changelog/index.html"),
        support: resolve(__dirname, "support/index.html"),
        tickets: resolve(__dirname, "tickets/index.html"),
        team: resolve(__dirname, "team/index.html"),
        community: resolve(__dirname, "community/index.html"),
        signin: resolve(__dirname, "signin/index.html"),
        discordVerify: resolve(__dirname, "discord/verify/index.html"),
        connect: resolve(__dirname, "connect/index.html"),
        connected: resolve(__dirname, "connect/connected/index.html"),
        tutorials: resolve(__dirname, "replay/home/index.html"),
        replayStudio: resolve(__dirname, "replay/studio/index.html"),
        dashboard: resolve(__dirname, "dashboard/index.html"),
        owner: resolve(__dirname, "owner/index.html"),
        privacyPolicy: resolve(__dirname, "privacypolicy/index.html"),
        termsOfService: resolve(__dirname, "tos/index.html"),
      },
    },
  },
});
