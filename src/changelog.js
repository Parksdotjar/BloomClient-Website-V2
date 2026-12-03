import { releaseHtml } from "../shared/render.js";
import { initializeReleaseProgress } from './changelog-progress.js';
import { notify } from './notification-bar.js';

const timeline = document.querySelector('.release-timeline');
const status = document.querySelector('.filter-status');
const search = document.querySelector('[data-release-search]');
const jump = document.querySelector('[data-release-jump]');
const count = document.querySelector('[data-release-count]');
const state = document.querySelector('[data-release-state]');
const stateText = state.querySelector('p'), retry = state.querySelector('button');
const progress = initializeReleaseProgress(timeline, document.querySelector('[data-release-progress]'));
let filter = 'all', revision = -1, etag = '', busy = false, stream, initialHash = true;
const articles = () => [...timeline.querySelectorAll('[data-release]')];
function applyFilter() {
  const query = search.value.trim().toLocaleLowerCase();
  let visible = 0;
  for (const release of articles()) {
    for (const group of release.querySelectorAll('[data-change-type]')) group.hidden = filter !== 'all' && group.dataset.changeType !== filter;
    release.hidden = !release.querySelector('[data-change-type]:not([hidden])') || (query && !release.dataset.search.includes(query));
    if (!release.hidden) visible++;
  }
  count.textContent = `${visible} of ${articles().length} releases`;
  if (revision >= 0 && !state.dataset.error) {
    state.hidden = visible > 0;
    stateText.textContent = articles().length ? 'No releases match these filters.' : 'No published updates yet.';
    retry.hidden = true;
  }
  status.textContent = `${count.textContent}. ${filter === 'all' ? 'Showing all change categories.' : `Showing ${filter} changes.`}`;
  progress.rebuild(articles());
}
for (const button of document.querySelectorAll('[data-filter]')) button.addEventListener('click', () => {
  filter = button.dataset.filter;
  for (const item of document.querySelectorAll('[data-filter]')) { item.classList.toggle('active', item === button); item.setAttribute('aria-pressed', String(item === button)); }
  applyFilter();
});
search.addEventListener('input', applyFilter);
function followHash() {
  if (document.documentElement.dataset.bloomNavigation) return;
  let id;
  try { id = decodeURIComponent(location.hash.slice(1)); } catch { return; }
  const target = articles().find(article => article.id === id);
  if (!target) return;
  if (target.hidden) {
    search.value = ''; filter = 'all';
    for (const button of document.querySelectorAll('[data-filter]')) { const active = button.dataset.filter === 'all'; button.classList.toggle('active', active); button.setAttribute('aria-pressed', String(active)); }
    applyFilter();
  }
  jump.value = id;
  target.scrollIntoView({ block: 'start', behavior: 'instant' });
  const heading = target.querySelector('h2'); heading.tabIndex = -1; heading.focus({ preventScroll: true });
  progress.measure();
  document.dispatchEvent(new CustomEvent('bloom:anchor-arrived', { detail: { heading } }));
}
jump.addEventListener('change', () => { if (jump.value) { history.pushState(null, '', '#' + encodeURIComponent(jump.value)); followHash(); } });
window.addEventListener('hashchange', followHash);
window.addEventListener('popstate', followHash);
document.addEventListener('bloom:navigation-settled', followHash);
// Keep the published release records intact while displaying current website terminology.
function displayRelease(entry) {
  const copy = text => text
    .replace("New data folders are named Delight Client. ", "")
    .replace("**Delight Client rebrand.** Bloom Client is now Delight Client to avoid confusion with an unrelated hacked Minecraft client using the Bloom name.", "**Launcher branding.** This release introduced the Delight name.")
    .replace(/\b(?:Bloom|Delight) Client\b/g, "Delight Launcher")
    .replace("client/server environment", "installation environment")
    .replace("Client settings", "Launcher settings")
    .replace(/\bClient-wide\b/g, "Launcher-wide")
    .replace(/\b(the|The|next|a|managed) client\b/g, "$1 launcher");
  return { ...entry, title: copy(entry.title), markdown: copy(entry.markdown) };
}
async function refresh() {
  if (busy || document.hidden) return;
  busy = true; retry.disabled = true; timeline.setAttribute('aria-busy', 'true');
  try {
    const res = await fetch('/v1/content/changelog', { headers: etag ? { 'If-None-Match': etag } : {}, cache: 'no-cache' });
    if (res.status === 304) { if (state.dataset.error) { delete state.dataset.error; applyFilter(); } return; }
    if (!res.ok) throw Error('unavailable');
    const data = await res.json();
    data.entries = data.entries.map(displayRelease);
    if (data.revision === revision) { if (state.dataset.error) { delete state.dataset.error; applyFilter(); } return; }
    const anchor = articles().find(el => !el.hidden && el.getBoundingClientRect().bottom > 0), before = anchor?.getBoundingClientRect().top;
    const keep = new Set();
    for (const [index, entry] of data.entries.entries()) {
      keep.add(entry.id);
      let el = articles().find(article => article.dataset.id === entry.id);
      if (!el) { el = document.createElement('article'); el.className = 'timeline-release'; el.dataset.release = ''; el.dataset.id = entry.id; }
      el.id = `release-${entry.id}`; el.dataset.ordinal = String(index + 1);
      const key = `${entry.revision}:${index}`;
      if (el.dataset.revision !== key) {
        el.innerHTML = releaseHtml(entry, index === 0); el.dataset.revision = key;
        el.dataset.search = `${entry.version} ${entry.title} ${entry.date} ${el.textContent}`.toLocaleLowerCase();
        const permalink = document.createElement('a'); permalink.className = 'release-permalink';
        permalink.href = '#' + encodeURIComponent(el.id); permalink.textContent = 'Copy link';
        permalink.setAttribute('aria-label', `Copy link to ${entry.title}`);
        permalink.addEventListener('click', async event => {
          if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
          event.preventDefault();
          const url = new URL(location.pathname, location.origin); url.hash = el.id;
          try { await navigator.clipboard.writeText(url.href); notify(`Link to ${entry.title} copied.`, 'success'); permalink.textContent = 'Copied'; setTimeout(() => { if (permalink.isConnected) permalink.textContent = 'Copy link'; }, 1800); }
          catch { history.pushState(null, '', url.hash); followHash(); permalink.textContent = 'Copy from address bar'; status.textContent = 'Copy this release link from the address bar.'; }
        });
        el.querySelector('.release-heading').append(permalink);
      }
      if (timeline.children[index] !== el) timeline.insertBefore(el, timeline.children[index] || null);
    }
    for (const el of articles()) if (!keep.has(el.dataset.id)) el.remove();
    const selected = jump.value;
    jump.replaceChildren(new Option('Choose a version', ''));
    data.entries.forEach(entry => jump.add(new Option(`${entry.title} · ${entry.date}`, `release-${entry.id}`)));
    jump.value = selected; revision = data.revision; etag = res.headers.get('etag') || '';
    delete state.dataset.error; applyFilter();
    if (anchor?.isConnected && !anchor.hidden && before !== undefined) window.scrollBy(0, anchor.getBoundingClientRect().top - before);
    if (initialHash) { initialHash = false; followHash(); }
  } catch {
    state.hidden = false; state.dataset.error = 'true'; retry.hidden = false;
    stateText.textContent = revision < 0 ? 'Release notes could not be loaded.' : 'Showing the last received updates. The connection was interrupted.';
  } finally { busy = false; retry.disabled = false; timeline.setAttribute('aria-busy', 'false'); }
}
retry.addEventListener('click', refresh);
function connect() {
  stream?.close(); if (document.hidden) return;
  stream = new EventSource('/v1/content/events');
  stream.onmessage = event => { try { if (JSON.parse(event.data).revision !== revision) refresh(); } catch {} };
}
document.addEventListener('visibilitychange', () => { connect(); refresh(); });
window.addEventListener('online', () => { connect(); refresh(); });
window.addEventListener('focus', refresh);
setInterval(refresh, 15000);
connect(); refresh();
