import { readFileSync } from 'node:fs';

export const clientPath = '/projects/delight-launcher/';
export const studioPath = '/projects/delight-studio/';
export const clientSections = ['changelog', 'tickets', 'team', 'community'];

const studioSections = [
  ['', 'Overview'], ['workflow/', 'Workspace'], ['motion/', 'Motion'],
  ['color/', 'Color'], ['downloads/', 'Downloads'],
];

function studioNavigation(path, primary) {
  const links = studioSections.map(([slug, label]) => {
    const href = studioPath + slug;
    const current = path === href ? ' class="active" aria-current="page"' : '';
    const text = primary
      ? `<span class="nav-title-window" aria-hidden="true"><span class="nav-title-roll"><span>${label}</span><span>${label}</span></span></span>`
      : label;
    return `<a href="${href}" aria-label="${label}"${current}>${text}</a>`;
  });
  return primary ? `<nav aria-label="Primary navigation">${links.join('')}</nav>`
    : `<nav class="studio-tabs" aria-label="Studio sections">${links.join('')}</nav>`;
}

function projectPicker(current) {
  const links = [['Delight Productions', '/'], ['Delight Launcher', clientPath], ['Delight Studio', studioPath], ['Delight Replay', '/replay/home/']];
  return `<div class="project-bar"><a href="/">Projects</a><span aria-hidden="true">/</span><details class="project-picker"><summary aria-label="Switch project: ${current}">${current}<svg class="navigation-icon" aria-hidden="true" focusable="false" viewBox="0 0 24 24"><use href="/navigation-icons.svg#chevron-down"/></svg></summary><nav aria-label="Switch project">${links.map(([name, url]) => `<a href="${url}">${name}</a>`).join('')}</nav></details></div>`;
}

function replayRoute(req, res, next) {
  const url = new URL(req.url, 'http://localhost');
  if (/^\/@[a-z0-9][a-z0-9_-]{0,31}\/?$/i.test(url.pathname)) {
    req.url = '/partners/index.html' + url.search;
    return next();
  }
  if (url.pathname === '/replay/studio') {
    res.writeHead(308, { Location: '/replay/studio/' + url.search });
    res.end();
    return;
  }
  if (/^\/replay\/@[a-z0-9][a-z0-9_-]{1,30}[a-z0-9]\/?$/i.test(url.pathname)) {
    req.url = '/replay/home/index.html' + url.search;
  }
  next();
}

export function projectRoutes() {
  // The old URLs remain working entry points for installed clients and release deep links.
  const aliases = new Map(clientSections.map(section => [clientPath + section + '/', '/' + section + '/']));
  const formerRoutes = new Map(['', ...clientSections].map(section => [
    '/projects/bloom-client' + (section ? '/' + section : ''),
    clientPath + (section ? section + '/' : ''),
  ]));
  function redirectFormerRoute(req, res, next) {
    if (req.method !== 'GET' && req.method !== 'HEAD') return next();
    const url = new URL(req.url, 'http://localhost');
    const destination = formerRoutes.get(url.pathname.replace(/\/index\.html$/, '').replace(/\/$/, ''));
    if (!destination) return next();
    res.writeHead(308, { Location: destination + url.search });
    res.end();
  }
  return {
    name: 'project-routes',
    configureServer(server) {
      server.middlewares.use(redirectFormerRoute);
      server.middlewares.use(replayRoute);
      server.middlewares.use((req, res, next) => {
        const url = new URL(req.url, 'http://localhost');
        const legacy = aliases.get(url.pathname.replace(/index\.html$/, ''));
        if (legacy) req.url = legacy + 'index.html' + url.search;
        next();
      });
    },
    configurePreviewServer(server) {
      server.middlewares.use(redirectFormerRoute);
      server.middlewares.use(replayRoute);
    },
    transformIndexHtml: { order: 'pre', handler(html, ctx) {
      const path = ctx.path.replace(/index\.html$/, '');
      html = html.replace(/(<a class="brand"[^>]*>(?:(?!<\/a>)[\s\S])*?<span>)Home(<\/span>)/, '$1Delight$2');
      html = html.replace('</head>', '<link rel="stylesheet" href="/src/delight-design.css"></head>');
      if (path === '/replay/studio/') {
        return readFileSync(new URL('../replay/home/index.html', import.meta.url), 'utf8')
          .replace('data-edge-size="medium"', 'data-edge-size="long"')
          .replaceAll('<span>Replay</span>', '<span>Replay Studio</span>')
          .replace('<title>Delight Replay — Editing tutorials</title>', '<title>Replay Studio — Delight Productions</title>')
          .replace('</head>', '<link rel="stylesheet" href="/src/delight-design.css"></head>')
          .replace('Skip to tutorials', 'Skip to Studio')
          .replace('Loading tutorials…', 'Loading Studio…');
      }
      const inClient = path === clientPath || clientSections.some(section => path === '/' + section + '/');
      const inStudio = path.startsWith(studioPath);
      if (inClient) html = html.replace('</nav>', '<a href="/partners/" aria-label="Partners">Partners</a></nav>');
      if (inClient) {
        html = html.replace(/href="\/(changelog|tickets|team|community)\//g, (_, section) => `href="${clientPath}${section}/`)
          .replace(/href="\/"(?= aria-label="(?:Delight Launcher home|Home)")/g, `href="${clientPath}"`);
      }
      if (!inClient && !inStudio && path !== '/dashboard/' && path !== '/downloads/' && path !== '/') return html;
      const current = inClient ? 'Delight Launcher' : inStudio ? 'Delight Studio' : 'Delight Productions';
      if (inStudio) html = html.replace('<!-- studio-menu -->', studioNavigation(path, true));
      return html.replace('</head>', '<link rel="stylesheet" href="/src/project-pages.css"><script type="module" src="/src/project-picker.js"></script></head>')
        .replace('</header>', '</header>' + (path === '/' ? '' : projectPicker(current)) + (inStudio ? studioNavigation(path, false) : ''));
    }},
    generateBundle: { order: 'post', handler(_, bundle) {
      for (const [path, legacy] of aliases) {
        const source = bundle[legacy.slice(1) + 'index.html']?.source;
        if (!source) this.error('Missing client page ' + legacy);
        this.emitFile({ type: 'asset', fileName: path.slice(1) + 'index.html', source });
      }
    }},
  };
}

