import { el, home, profilePath, request, studio, studioPath } from './replay-shared.js';
import { renderFeed, renderWatch } from './replay-feed.js';
import { renderStudio } from './replay-studio.js';
import { initializeDashboardTrace } from './dashboard-trace.js';

const view = document.querySelector('#tutorial-view');
const notice = document.querySelector('#tutorial-status');
let currentRender;
let stopStudioTrace;

function commitView(root) {
  const next = root.querySelector('.replay-studio');
  const current = view.querySelector('.replay-studio');
  if (next && current && next.dataset.studioAccount === current.dataset.studioAccount) {
    current.dataset.channelHandle = next.dataset.channelHandle;
    current.querySelector('.dashboard-main').replaceWith(next.querySelector('.dashboard-main'));
    const active = next.querySelector('[aria-current="page"]').dataset.studioPage;
    for (const button of current.querySelectorAll('[data-studio-page]')) {
      const selected = button.dataset.studioPage === active;
      button.classList.toggle('active', selected);
      if (selected) button.setAttribute('aria-current', 'page');
      else button.removeAttribute('aria-current');
    }
    return;
  }
  stopStudioTrace?.();
  view.replaceChildren(root);
  stopStudioTrace = next ? initializeDashboardTrace(document) : undefined;
}

function normalizeRoute() {
  const parts = location.hash.slice(1).split('/');
  if (location.pathname === studio + 'index.html') {
    history.replaceState(history.state, '', studio + location.search + location.hash);
  }
  if (location.pathname === studio) {
    return ['studio', parts[0] === 'overview' ? '' : parts[0], ...parts.slice(1)];
  }
  const aliases = { studio: '', 'channel-settings': '', settings: 'customize', upload: 'upload', edit: 'edit' };
  if (Object.hasOwn(aliases, parts[0])) {
    const section = [aliases[parts[0]], ...parts.slice(1)].filter(Boolean).join('/');
    location.replace(studioPath(section, location.search));
    return null;
  }
  return parts;
}

function showError(root, error, route) {
  const signedOut = error.status === 401;
  const missing = error.status === 404;
  const section = el('section', '', { class: 'replay-gate' });
  const content = el('div', '', { class: 'replay-gate-copy' });
  const title = signedOut ? route === 'studio' ? 'Replay Studio' : 'Editing tutorials' :
    missing ? 'Page unavailable' : 'Replay is unavailable';
  const message = signedOut ? 'Sign in with your Delight account to watch tutorials and manage your channel.' :
    missing ? 'This channel or tutorial could not be found.' : error.message;
  content.append(el('h1', title), el('p', message));
  if (signedOut) {
    const back = encodeURIComponent(location.pathname + location.search + location.hash);
    content.append(el('a', 'Sign in to Replay', { href: '/signin/?returnTo=' + back, class: 'replay-gate-action' }));
  } else if (missing) {
    content.append(el('a', 'Browse tutorials', { href: home, class: 'replay-gate-action' }));
  } else {
    const retry = el('button', 'Try again', { type: 'button', class: 'replay-gate-action' });
    retry.addEventListener('click', () => render(true));
    content.append(retry);
  }
  section.append(content);
  if (signedOut) section.append(el('img', '', { src: '/studio/layer-workspace.png', alt: '', class: 'replay-gate-art' }));
  root.replaceChildren(section);
}

async function render(focusHeading = false) {
  currentRender?.abort();
  const controller = new AbortController();
  currentRender = controller;
  const signal = controller.signal;
  const isCurrent = () => !signal.aborted;
  const parts = normalizeRoute();
  if (!parts) return;
  const [route, part, id] = parts;
  const pathHandle = /^\/replay\/@([^/]+)\/?$/.exec(location.pathname)?.[1];
  if (route === 'people') { location.replace('/owner/#replay-access'); return; }
  const root = document.createDocumentFragment();
  view.setAttribute('aria-busy', 'true');
  view.inert = true;
  notice.textContent = '';
  try {
    const access = await request('access', 'GET', undefined, signal);
    if (!isCurrent()) return;
    if (route === 'profile' || route === 'channel') {
      const handle = route === 'profile' ? access.handle :
        (await request('channels/' + encodeURIComponent(decodeURIComponent(part || '')), 'GET', undefined, signal)).channel.handle;
      if (isCurrent()) location.replace(profilePath(handle) + (route === 'channel' ? location.search : ''));
      return;
    }
    if (route === 'studio') {
      if (!['', 'content', 'customize', 'upload', 'edit'].includes(part || '') || (part === 'edit' && !id)) {
        throw Object.assign(new Error(), { status: 404 });
      }
      await renderStudio(root, { access, section: part || '', id, isCurrent, signal });
    } else if (route === 'watch' && part) {
      await renderWatch(root, { id: part, isCurrent, signal });
    } else if (!route || route === 'home' || route === 'tutorial-content') {
      const channel = pathHandle ?
        (await request('profiles/' + encodeURIComponent(decodeURIComponent(pathHandle)), 'GET', undefined, signal)).channel : null;
      await renderFeed(root, { channel, isCurrent, signal });
    } else throw Object.assign(new Error(), { status: 404 });
  } catch (error) {
    if (!isCurrent()) return;
    showError(root, error, route);
  }
  if (!isCurrent()) return;
  commitView(root);
  view.inert = false;
  view.setAttribute('aria-busy', 'false');
  const heading = view.querySelector('h1');
  const siteName = view.querySelector('.replay-studio') ? 'Replay Studio' : 'Delight Replay';
  document.title = heading ? heading.textContent + ' — ' + siteName : siteName;
  if (focusHeading && heading) {
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
}

document.querySelector('.skip-link').addEventListener('click', event => {
  event.preventDefault();
  document.querySelector('#tutorial-content').focus();
});
window.addEventListener('hashchange', () => render(true));
window.addEventListener('pagehide', () => currentRender?.abort());
window.addEventListener('pageshow', event => { if (event.persisted) render(); });
render();
