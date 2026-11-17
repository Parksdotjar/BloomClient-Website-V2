const origin = 'https://bloomclient.org';
export const pages = {
  '/': ['Bloom Client', 'A Minecraft launcher. Manage instances, install content, tune performance, and launch from one place.'],
  '/changelog/': ['Changelog — Bloom Client', 'Read Bloom Client release notes. Search versions, new features, improvements, and fixes.'],
  '/tickets/': ['Tickets — Bloom Client', 'Contact Bloom support privately and follow your ticket conversations through your Bloom account.'],
  '/team/': ['Team — Bloom Client', 'Meet Parks, the owner and developer of Bloom Client, and learn how the project is built.'],
  '/community/': ['Community — Bloom Client', 'Find the official Bloom Client community, source code, releases, and support.'],
  '/privacypolicy/': ['Privacy Policy — Bloom Client', 'How Bloom Client handles account information, connected services, and your privacy.'],
  '/tos/': ['Terms of Service — Bloom Client', 'Terms for using Bloom Client and its account, community, and support services.'],
  '/signin/': ['Sign in — Bloom Client', 'Sign in to your Bloom account.', true],
  '/dashboard/': ['Dashboard — Bloom Client', 'Manage your Bloom account, connections, and private support conversations.', true],
  '/owner/': ['Support queue — Bloom Client', 'Bloom Client support workspace.', true],
  '/admin-connect/': ['Connect Admin — Bloom Client', 'Connect the Bloom Admin app to your account.', true],
  '/connect/': ['Connect Bloom Client', 'Approve your Bloom Client account connection.', true],
  '/connect/connected/': ['Connected — Bloom Client', 'Your Bloom Client connection status.', true],
  '/support/': ['Support — Bloom Client', 'Get private support through Bloom Client tickets.', true],
};
export function metadataTags(path) {
  const route = path.replace(/index\.html$/, '');
  const [title, description, privatePage] = pages[route] || ['Bloom Client', pages['/'][1], true];
  const url = origin + route;
  return [
    { tag: 'meta', attrs: { name: 'description', content: description } },
    { tag: 'link', attrs: { rel: 'canonical', href: url } },
    ...Object.entries({ 'og:type': 'website', 'og:site_name': 'Bloom Client', 'og:title': title, 'og:description': description, 'og:url': url, 'og:image': origin + '/social/bloom.jpg', 'og:image:width': '1200', 'og:image:height': '630', 'og:image:alt': 'Bloom Client, a Minecraft launcher, with the original Bloom flower.', 'og:locale': 'en_US' }).map(([property, content]) => ({ tag: 'meta', attrs: { property, content } })),
    ...Object.entries({ 'twitter:card': 'summary_large_image', 'twitter:title': title, 'twitter:description': description, 'twitter:image': origin + '/social/bloom.jpg', 'twitter:image:alt': 'Bloom Client with the original Bloom flower.' }).map(([name, content]) => ({ tag: 'meta', attrs: { name, content } })),
    ...(privatePage ? [{ tag: 'meta', attrs: { name: 'robots', content: 'noindex, nofollow' } }] : []),
  ].map(tag => ({ ...tag, injectTo: 'head' }));
}
export function siteMetadata() {
  return {
    name: 'bloom-page-metadata',
    transformIndexHtml: { order: 'pre', handler(html, context) { return { html: html.replace(/\s*<meta\s+name="description"[^>]*>/gi, ''), tags: metadataTags(context.path) }; } },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + Object.entries(pages).filter(([, info]) => !info[2]).map(([path]) => `<url><loc>${origin + path}</loc></url>`).join('') + '</urlset>' });
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: `User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /v1/\nSitemap: ${origin}/sitemap.xml\n` });
    },
  };
}
