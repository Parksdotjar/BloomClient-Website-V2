import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { JSDOM } from 'jsdom';
import { bindTicketDraft, clearTicketDrafts } from '../src/ticket-drafts.js';
import { windowsRelease } from '../src/release-download.js';
import { ticketFromHash, ticketHref } from '../src/ticket-navigation.js';
import { metadataTags, pages } from '../scripts/site-metadata.mjs';
const read = path => readFile(new URL('../' + path, import.meta.url), 'utf8');
const flush = () => new Promise(resolve => setImmediate(resolve));
const memory = () => { const data = new Map(); return { getItem: key => data.get(key) || null, setItem: (key, value) => data.set(key, value), removeItem: key => data.delete(key), key: i => [...data.keys()][i], get length() { return data.size; } }; };

test('drafts survive navigation, are account/ticket scoped, expire and clear only after the submitted text succeeds', () => {
  const dom = new JSDOM('<form><textarea name="message"></textarea></form>');
  const form = dom.window.document.querySelector('form'), storage = memory();
  const options = { userId: 'alice', scope: 'reply:one', fields: ['message'], storage };
  let draft = bindTicketDraft(form, options);
  form.elements.message.value = 'Unfinished reply'; draft.save(); draft.dispose(); form.reset();
  draft = bindTicketDraft(form, { ...options, userId: 'bob' });
  assert.equal(draft.restored, false); assert.equal(form.elements.message.value, ''); draft.dispose();
  draft = bindTicketDraft(form, { ...options, scope: 'reply:two' });
  assert.equal(draft.restored, false); draft.dispose();
  draft = bindTicketDraft(form, options); assert.equal(form.elements.message.value, 'Unfinished reply');
  const submitted = draft.snapshot(); form.elements.message.value = 'A newer draft'; draft.save();
  assert.equal(draft.clear(submitted), false); assert.equal(storage.length, 1);
  assert.equal(draft.clear(draft.snapshot()), true); assert.equal(storage.length, 0);
  draft.save(); const key = storage.key(0); const saved = JSON.parse(storage.getItem(key)); saved.at = Date.now() - 8 * 86400000; storage.setItem(key, JSON.stringify(saved));
  draft.dispose(); form.reset(); draft = bindTicketDraft(form, options); assert.equal(draft.restored, false); assert.equal(storage.length, 0);
  form.elements.message.value = 'Private'; draft.save(); storage.setItem('unrelated', 'keep'); clearTicketDrafts('alice', storage);
  assert.equal(storage.length, 1); assert.equal(storage.getItem('unrelated'), 'keep');
  assert.doesNotThrow(() => { const blocked = bindTicketDraft(form, { ...options, storage: null }); blocked.save(); blocked.clear(); blocked.dispose(); });
  dom.window.close();
});

test('ticket links preserve identifiers and reject malformed hashes', () => {
  for (const id of ['fixture-1', 'id with / punctuation?']) assert.equal(ticketFromHash(new URL(ticketHref(id), 'https://bloomclient.org').hash), id);
  assert.equal(ticketFromHash('#profile'), null); assert.equal(ticketFromHash('#tickets/%ZZ'), null);
});

test('installer selection only accepts a matching published Windows asset from Bloom', () => {
  const release = { tag_name: 'v1.1.11', published_at: '2026-11-07T04:22:10Z', draft: false, prerelease: false, assets: [{ name: 'Bloom.Client_1.1.11_x64-setup.exe', state: 'uploaded', size: 18902161, browser_download_url: 'https://github.com/Parksdotjar/BloomClient-V2/releases/download/v1.1.11/Bloom.Client_1.1.11_x64-setup.exe' }] };
  assert.equal(windowsRelease(release).version, '1.1.11');
  const name = 'Delight.Client_1.3.0_x64-setup.exe';
  const url = 'https://github.com/Parksdotjar/BloomClient-V2/releases/download/v1.3.0/' + name;
  const current = { ...release, tag_name: 'v1.3.0', assets: [{ ...release.assets[0], name, browser_download_url: url }] };
  assert.equal(windowsRelease(current).url, url);
  for (const patch of [{ draft: true }, { prerelease: true }, { tag_name: 'v1.1.12' }, { published_at: 'invalid' }, { assets: [] }, { assets: {} }, { assets: [{ ...release.assets[0], browser_download_url: 'https://example.com/malware.exe' }] }]) assert.equal(windowsRelease({ ...release, ...patch }), null);
});

test('each page has one canonical, descriptive share metadata and private pages stay unindexed', () => {
  for (const [path, page] of Object.entries(pages)) {
    const tags = metadataTags(path + 'index.html');
    assert.equal(tags.filter(t => t.attrs.rel === 'canonical').length, 1);
    assert.equal(tags.find(t => t.attrs.rel === 'canonical').attrs.href, 'https://delightproductions.org' + path);
    assert.equal(tags.find(t => t.attrs.property === 'og:title').attrs.content, page[0]);
    assert.equal(tags.find(t => t.attrs.name === 'twitter:card').attrs.content, 'summary_large_image');
    assert.equal(tags.some(t => t.attrs.name === 'robots'), !!page[2]);
  }
});

async function dashboardFixture() {
  const dom = new JSDOM(await read('dashboard/index.html'), { url: 'https://bloomclient.org/dashboard/#tickets/first', runScripts: 'outside-only', pretendToBeVisual: true });
  const w = dom.window, polls = [];
  w.notify = () => {}; w.userId = 'alice';
  w.setInterval = fn => { polls.push(fn); return polls.length; }; w.clearInterval = () => {};
  w.ticketStatus = { waiting_on_support: 'Waiting for Delight' }; w.formatTicketDate = value => value;
  w.listTickets = async () => ({ tickets: [] });
  let resolveFirst;
  w.getTicket = id => id === 'first' ? new Promise(resolve => { resolveFirst = resolve; }) : Promise.resolve({ ticket: { id, subject: 'Second ticket', category: 'other', status: 'waiting_on_support' }, messages: [{ authorRole: 'user', createdAt: '2026-11-09', body: 'Second conversation' }] });
  const modules = await Promise.all(['src/ticket-drafts.js', 'src/ticket-navigation.js', 'src/retry-state.js', 'src/dashboard-tickets.js'].map(read));
  w.eval(modules.map(source => source.replace(/^import .*$/gm, '').replace(/export /g, '')).join('\n'));
  w.initializeDashboardTickets({ notify: w.notify, userId: 'alice' });
  w.document.dispatchEvent(new w.CustomEvent('bloom:dashboard-view')); await flush();
  return { dom, w, polls, resolveFirst: () => resolveFirst({ ticket: { id: 'first', subject: 'Old request', category: 'other', status: 'waiting_on_support' }, messages: [] }) };
}
test('deep-linked conversations ignore old requests, preserve polling drafts and recover after a failed send', async () => {
  const { dom, w, polls, resolveFirst } = await dashboardFixture();
  w.history.pushState(null, '', '#tickets/second'); w.document.dispatchEvent(new w.CustomEvent('bloom:dashboard-view')); await flush();
  resolveFirst(); await flush();
  assert.equal(w.document.querySelector('[data-ticket-subject]').textContent, 'Second ticket');
  const form = w.document.querySelector('[data-ticket-reply-form]'), input = form.elements.message;
  input.value = 'Keep this reply'; input.dispatchEvent(new w.Event('input', { bubbles: true }));
  for (const poll of polls) poll(); await flush();
  assert.equal(input.value, 'Keep this reply');
  w.replyToTicket = async () => { throw Error('offline'); };
  form.dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true })); await flush();
  assert.equal(input.value, 'Keep this reply');
  w.replyToTicket = async () => ({});
  form.dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true })); await flush();
  assert.equal(input.value, ''); assert.equal(w.localStorage.length, 0);
  dom.window.close();
});

test('progress fills reached numbered markers and remeasures dynamic release counts', async () => {
  const dom = new JSDOM('<div id="timeline"></div><nav id="rail"><span data-progress-track><span data-progress-fill></span></span><ol></ol></nav>', { runScripts: 'outside-only', pretendToBeVisual: true });
  const w = dom.window; let origin = 0, callback;
  w.requestAnimationFrame = fn => { callback = fn; return 1; }; w.ResizeObserver = class { observe() {} disconnect() {} };
  w.eval((await read('src/changelog-progress.js')).replace('export ', ''));
  const timeline = w.document.querySelector('#timeline'), rail = w.document.querySelector('#rail');
  timeline.getBoundingClientRect = () => ({ top: origin });
  const entries = [0, 1, 2].map((i) => { const article = w.document.createElement('article'); article.id = `version-${i}`; article.dataset.ordinal = i + 1; article.innerHTML = `<h2>Version ${i}</h2>`; article.querySelector('h2').getBoundingClientRect = () => ({ top: origin + i * 400, height: 30 }); timeline.append(article); return article; });
  const progress = w.initializeReleaseProgress(timeline, rail); progress.rebuild(entries); callback();
  assert.deepEqual([...rail.querySelectorAll('[data-reached=true]')].map(n => n.textContent), ['1']);
  origin = -32; progress.measure(); callback();
  assert.deepEqual([...rail.querySelectorAll('[data-reached=true]')].map(n => n.textContent), ['1', '2']);
  entries[1].hidden = true; progress.rebuild(entries); callback();
  assert.deepEqual([...rail.querySelectorAll('a')].map(n => n.textContent), ['1', '3']);
  assert.match(rail.querySelector('a').getAttribute('aria-label'), /of 3/);
  progress.rebuild([]); assert.equal(rail.hidden, true); dom.window.close();
});

test('owner polling preserves the actual composer, selection and focused send button when messages change', async () => {
  const dom = new JSDOM(await read('owner/index.html'), { url: 'https://bloomclient.org/owner/', runScripts: 'outside-only', pretendToBeVisual: true });
  const w = dom.window; let poll, version = 1;
  const ticket = { id: 'fixture', subject: 'Support conversation', category: 'other', status: 'waiting_on_support', updatedAt: '2026-11-09', user: { name: 'Member' } };
  w.notify = () => {}; w.getAccount = async () => ({ user: { id: 'owner' } }); w.getAccountCapabilities = async () => ({ owner: true });
  w.checkReplayOwner = async () => false;
  w.ticketStatus = { waiting_on_support: 'Waiting for Delight' }; w.formatTicketDate = value => value;
  w.listOwnerTickets = async () => ({ tickets: [ticket] });
  w.getTicket = async () => ({ ticket, messages: [{ authorRole: 'user', createdAt: '2026-11-09', body: 'Message ' + version }] });
  w.setInterval = fn => { poll = fn; return 1; }; w.clearInterval = () => {};
  const sources = await Promise.all(['src/ticket-drafts.js', 'src/retry-state.js', 'src/owner.js'].map(read));
  w.eval(sources.map(source => source.replace(/^import .*$/gm, '').replace(/export /g, '')).join('\n')); await flush();
  assert.equal(w.document.querySelector('[data-owner-view="replay-access"]').hidden,true);
  w.document.querySelector('[data-owner-recent-list] button').click(); await flush();
  const input = w.document.querySelector('.owner-ticket-reply textarea');
  input.value = 'Unfinished support reply'; input.dispatchEvent(new w.Event('input', { bubbles: true })); input.focus(); input.setSelectionRange(4, 9);
  version++; await poll();
  assert.equal(w.document.querySelector('.owner-ticket-reply textarea'), input);
  assert.equal(input.value, 'Unfinished support reply'); assert.equal(input.selectionStart, 4); assert.equal(input.selectionEnd, 9);
  const button = w.document.querySelector('.owner-ticket-reply button'); button.focus(); version++; await poll();
  assert.equal(w.document.activeElement, button); assert.match(w.document.querySelector('.ticket-message p').textContent, /Message 3/);
  dom.window.close();
});

test('changelog search, category filters, permalinks, live insertions and retry states work together', async () => {
  const dom = new JSDOM(await read('changelog/index.html'), { url: 'https://bloomclient.org/changelog/#release-two', runScripts: 'outside-only', pretendToBeVisual: true });
  const w = dom.window; let fail = false, revision = 1, eventStream;
  const entries = [{ id: 'one', title: 'Version 2', version: '2', date: '2026-11-09', revision: 1, markdown: 'new' }, { id: 'two', title: 'Version 1', version: '1', date: '2026-11-08', revision: 1, markdown: 'fixed' }];
  w.fetch = async () => { if (fail) throw Error('offline'); return { ok: true, headers: new Map([['etag', String(revision)]]), json: async () => ({ revision, entries }) }; };
  w.releaseHtml = e => `<header class="release-heading"><h2>${e.title}</h2></header><section data-change-type="${e.markdown}">${e.markdown === 'fixed' ? 'Crash repaired' : 'New launcher'}</section>`;
  w.initializeReleaseProgress = () => ({ rebuild() {}, measure() {} });
  let notice, arrived;
  w.notify = (text, kind) => { notice = { text, kind }; };
  w.document.addEventListener('bloom:anchor-arrived', event => { arrived = event.detail.heading; });
  w.EventSource = class { constructor() { eventStream = this; } close() {} }; w.setInterval = () => 1;
  w.HTMLElement.prototype.scrollIntoView = function() { this.dataset.scrolled = 'true'; }; w.scrollBy = () => {};
  w.eval((await read('src/changelog.js')).replace(/^import .*$/gm, '')); await flush();
  assert.equal(w.document.querySelector('#release-two').dataset.scrolled, 'true');
  assert.equal(arrived, w.document.querySelector('#release-two h2'));
  let copied;
  Object.defineProperty(w.navigator, 'clipboard', { configurable: true, value: { writeText: async value => { copied = value; } } });
  w.document.querySelector('#release-two .release-permalink').click(); await flush();
  assert.equal(copied, 'https://bloomclient.org/changelog/#release-two');
  assert.deepEqual(notice, { text: 'Link to Version 1 copied.', kind: 'success' });
  const search = w.document.querySelector('[data-release-search]'); search.value = 'crash'; search.dispatchEvent(new w.Event('input'));
  assert.equal(w.document.querySelector('#release-one').hidden, true); assert.equal(w.document.querySelector('#release-two').hidden, false);
  w.document.querySelector('[data-filter=new]').click(); assert.match(w.document.querySelector('[data-release-state]').textContent, /No releases match/);
  const jump = w.document.querySelector('[data-release-jump]'); jump.value = 'release-two'; jump.dispatchEvent(new w.Event('change'));
  assert.equal(search.value, ''); assert.equal(w.document.querySelector('#release-two').hidden, false);
  entries.unshift({ id: 'three', title: 'Version 3', version: '3', date: '2026-11-10', revision: 1, markdown: 'new' }); revision++;
  eventStream.onmessage({ data: JSON.stringify({ revision }) }); await flush();
  assert.equal(w.document.querySelector('#release-three').dataset.ordinal, '1'); assert.equal(w.document.querySelector('#release-two').dataset.ordinal, '3');
  fail = true; w.dispatchEvent(new w.Event('online')); await flush();
  const state = w.document.querySelector('[data-release-state]'); assert.equal(state.hidden, false); assert.equal(state.querySelector('button').hidden, false);
  assert.equal(w.document.querySelectorAll('[data-release]').length, 3, 'retain readable cached releases while offline');
  fail = false; state.querySelector('button').click(); await flush(); assert.equal(state.hidden, true);
  dom.window.close();
});
