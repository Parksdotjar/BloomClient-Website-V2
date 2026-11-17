const origin = 'https://bloomclient.org';
export const pages = {
  '/': ['Delight Client', 'A Minecraft launcher. Manage instances, install content, tune performance, and launch from one place.'],
  '/changelog/': ['Changelog — Delight Client', 'Read Delight Client release notes. Search versions, new features, improvements, and fixes.'],
  '/tickets/': ['Tickets — Delight Client', 'Contact Delight support privately and follow your ticket conversations through your Delight account.'],
  '/team/': ['Team — Delight Client', 'Meet Parks, the owner and developer of Delight Client, and learn how the project is built.'],
  '/community/': ['Community — Delight Client', 'Find the official Delight Client community, source code, releases, and support.'],
  '/privacypolicy/': ['Privacy Policy — Delight Client', 'How Delight Client handles account information, connected services, and your privacy.'],
  '/tos/': ['Terms of Service — Delight Client', 'Terms for using Delight Client and its account, community, and support services.'],
  '/signin/': ['Sign in — Delight Client', 'Sign in to your Delight account.', true],
  '/dashboard/': ['Dashboard — Delight Client', 'Manage your Delight account, connections, and private support conversations.', true],
  '/owner/': ['Support queue — Delight Client', 'Delight Client support workspace.', true],
  '/admin-connect/': ['Connect Admin — Delight Client', 'Connect the Delight Admin app to your account.', true],
  '/connect/': ['Connect Delight Client', 'Approve your Delight Client account connection.', true],
  '/connect/connected/': ['Connected — Delight Client', 'Your Delight Client connection status.', true],
  '/support/': ['Support — Delight Client', 'Get private support through Delight Client tickets.', true],
};
export function metadataTags(path) {
  const route = path.replace(/index\.html$/, '');
  const [title, description, privatePage] = pages[route] || ['Delight Client', pages['/'][1], true];
  const url = origin + route;
  return [
    { tag: 'meta', attrs: { name: 'description', content: description } },
    { tag: 'link', attrs: { rel: 'canonical', href: url } },
    ...Object.entries({ 'og:type': 'website', 'og:site_name': 'Delight Client', 'og:title': title, 'og:description': description, 'og:url': url, 'og:image': origin + '/social/delight.jpg', 'og:image:width': '1200', 'og:image:height': '630', 'og:image:alt': 'Delight Client, a Minecraft launcher, with the Delight wing logo.', 'og:locale': 'en_US' }).map(([property, content]) => ({ tag: 'meta', attrs: { property, content } })),
    ...Object.entries({ 'twitter:card': 'summary_large_image', 'twitter:title': title, 'twitter:description': description, 'twitter:image': origin + '/social/delight.jpg', 'twitter:image:alt': 'Delight Client with the Delight wing logo.' }).map(([name, content]) => ({ tag: 'meta', attrs: { name, content } })),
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
