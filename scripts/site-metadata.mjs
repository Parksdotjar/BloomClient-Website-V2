import { clientPath, studioPath, clientSections } from './project-routes.mjs';
const origin = 'https://delightproductions.org';
export const pages = {
  '/': ['Delight Productions', 'Explore Delight Launcher for Minecraft and Delight Studio for motion graphics and compositing.'],
  [studioPath]: ['Delight Studio', 'Compose layers, animate keyframes, and render motion graphics in Delight Studio.'],
  '/downloads/': ['Downloads — Delight Productions', 'Download Delight Launcher and Delight Studio for your computer.'],
  [studioPath + 'motion/']: ['Motion — Delight Studio', 'Animate with the Ease curve editor and Bounce controls.'],
  [studioPath + 'color/']: ['Color — Delight Studio', 'Explore grading, tool chains and frame comparison in Color Studio.'],
  [studioPath + 'workflow/']: ['Workspace — Delight Studio', 'Explore composition, keyframes, effects and rendering in Delight Studio.'],
  [studioPath + 'downloads/']: ['Downloads — Delight Studio', 'Download Delight Studio for Windows or Mac.'],
  [clientPath]: ['Delight Launcher', 'A Minecraft launcher. Manage instances, install content, tune performance, and launch from one place.'],
  '/changelog/': ['Changelog — Delight Launcher', 'Read Delight Launcher release notes. Search versions, new features, improvements, and fixes.'],
  '/tickets/': ['Tickets — Delight Launcher', 'Contact Delight support privately and follow your ticket conversations through your Delight account.'],
  '/team/': ['Team — Delight Launcher', 'Meet Parks, the owner and developer of Delight Launcher, and learn how the project is built.'],
  '/community/': ['Community — Delight Launcher', 'Find the official Delight Launcher community, source code, releases, and support.'],
  '/privacypolicy/': ['Privacy Policy — Delight Launcher', 'How Delight Launcher handles account information, connected services, and your privacy.'],
  '/tos/': ['Terms of Service — Delight Launcher', 'Terms for using Delight Launcher and its account, community, and support services.'],
  '/signin/': ['Sign in — Delight Productions', 'Sign in to your Delight account.', true],
  '/discord/verify/': ['Discord Verification — Delight Productions', 'Connect your Delight account to unlock the Delight Editors Discord.', true],
  '/replay/home/': ['Delight Replay — Editing tutorials', 'Browse editing tutorials and manage your channel in Replay Studio.', true],
  '/replay/studio/': ['Replay Studio — Delight Productions', 'Manage your channel, customize its appearance, and publish editing tutorials.', true],
  '/dashboard/': ['Dashboard — Delight Productions', 'Manage your Delight account, connections, and private support conversations.', true],
  '/admin/': ['Delight Admin', 'Manage Delight services.', true],
  '/demo/': ['Launcher preview — Delight Launcher', 'Explore the Delight Launcher interface.', true],
  '/partners/': ['Partners · Delight', 'Explore published partner pages and their cloak collections.'],
  '/dashboard/partner/': ['Partner Studio · Delight', 'Manage your partner profile, cosmetics, and redemption codes.', true],
  '/owner/': ['Owner dashboard — Delight Productions', 'Manage support tickets and Replay access.', true],
  '/admin-connect/': ['Connect Admin — Delight Launcher', 'Connect the Delight Admin app to your account.', true],
  '/link-player/': ['Link your player — Delight Productions', 'Connect a Minecraft player using a launcher code.', true],
  '/connect/': ['Connect Delight Launcher', 'Approve your Delight Launcher account connection.', true],
  '/connect/connected/': ['Connected — Delight Launcher', 'Your Delight Launcher connection status.', true],
  '/support/': ['Support — Delight Launcher', 'Get private support through Delight Launcher tickets.', true],
};
for (const section of clientSections) {
  pages[clientPath + section + '/'] = pages['/' + section + '/'];
  delete pages['/' + section + '/'];
}
export function cardPath(route) {
  const slug = route.replace(/^\/|\/$/g, '').replaceAll('/', '-') || 'home';
  return '/social/cards/' + slug + '.jpg';
}
export function metadataTags(path) {
  const original = path.replace(/index\.html$/, '');
  const route = clientSections.some(s => original === '/' + s + '/') ? clientPath + original.slice(1) : original;
  const [title, description, privatePage] = pages[route] || ['Delight Launcher', pages['/'][1], true];
  const url = origin + route;
  return [
    { tag: 'meta', attrs: { name: 'description', content: description } },
    { tag: 'link', attrs: { rel: 'canonical', href: url } },
    ...Object.entries({ 'og:type': 'website', 'og:site_name': 'Delight Productions', 'og:title': title, 'og:description': description, 'og:url': url, 'og:image': origin + cardPath(route in pages ? route : '/'), 'og:image:width': '1200', 'og:image:height': '630', 'og:image:type': 'image/jpeg', 'og:image:alt': title, 'og:locale': 'en_US' }).map(([property, content]) => ({ tag: 'meta', attrs: { property, content } })),
    ...Object.entries({ 'twitter:card': 'summary_large_image', 'twitter:title': title, 'twitter:description': description, 'twitter:image': origin + cardPath(route in pages ? route : '/'), 'twitter:image:alt': title }).map(([name, content]) => ({ tag: 'meta', attrs: { name, content } })),
    ...(privatePage ? [{ tag: 'meta', attrs: { name: 'robots', content: 'noindex, nofollow' } }] : []),
  ].map(tag => ({ ...tag, injectTo: 'head' }));
}
export function siteMetadata() {
  return {
    name: 'delight-page-metadata',
    transformIndexHtml: { order: 'pre', handler(html, context) { return { html: html.replace(/\s*<meta\s+name="description"[^>]*>/gi, ''), tags: metadataTags(context.path) }; } },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + Object.entries(pages).filter(([, info]) => !info[2]).map(([path]) => `<url><loc>${origin + path}</loc></url>`).join('') + '</urlset>' });
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: `User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /v1/\nSitemap: ${origin}/sitemap.xml\n` });
    },
  };
}
