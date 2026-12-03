import { ArrowLeft, Clapperboard, Ellipsis, Link, Play, Search, createElement } from 'lucide';
import { el, home, profilePath, request } from './replay-shared.js';

const dateFormat = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
const mediaPath = id => '/v1/replay/videos/' + encodeURIComponent(id);
const icon = shape => createElement(shape, { 'aria-hidden': 'true', focusable: 'false' });

function avatar(name, source) {
  const frame = el('span', '', { class: 'replay-person-photo', 'aria-hidden': 'true' });
  const initial = Array.from((name || '').trim())[0]?.toUpperCase() || '@';
  frame.append(el('span', initial));
  if (source) {
    const photo = el('img', '', { src: source, alt: '', decoding: 'async', referrerpolicy: 'no-referrer' });
    photo.addEventListener('error', () => photo.remove(), { once: true });
    frame.append(photo);
  }
  return frame;
}

function channelOptions(channel) {
  const details = el('details', '', { class: 'replay-profile-options' });
  const trigger = el('summary', '', { 'aria-label': 'Channel options', title: 'Channel options' });
  trigger.append(icon(Ellipsis));
  const menu = el('div', '', { class: 'replay-profile-menu' });
  const copy = el('button', '', { type: 'button' });
  copy.append(icon(Link), 'Copy channel link');
  const feedback = el('div', '', { role: 'status' });
  copy.addEventListener('click', async () => {
    const url = new URL(profilePath(channel.handle), location.origin).href;
    try {
      await navigator.clipboard.writeText(url);
      feedback.textContent = 'Channel link copied.';
    } catch {
      const field = el('input', '', { type: 'text', readonly: '', 'aria-label': 'Channel link' });
      field.value = url;
      feedback.replaceChildren(field);
      field.select();
    }
  });
  menu.append(copy, feedback);
  details.append(trigger, menu);
  details.addEventListener('toggle', () => {
    if (!details.open) feedback.replaceChildren();
  });
  details.addEventListener('keydown', event => {
    if (event.key === 'Escape' && details.open) {
      details.open = false;
      trigger.focus();
      event.stopPropagation();
    }
  });
  return details;
}

for (const eventName of ['pointerdown', 'focusin']) {
  document.addEventListener(eventName, event => {
    const menu = document.querySelector('.replay-profile-options[open]');
    if (menu && !menu.contains(event.target)) menu.open = false;
  });
}

export function channelIdentity(channel, { compact = false, menu = true } = {}) {
  const shell = el('div', '', { class: 'replay-channel-identity' + (compact ? ' is-compact' : '') });
  if (channel.banner) {
    const art = el('img', '', { src: channel.banner, alt: '', decoding: 'async', class: 'replay-channel-art' });
    art.addEventListener('error', () => art.remove(), { once: true });
    shell.append(art);
  }
  const panel = el('div', '', { class: 'replay-channel-details' });
  const heading = el('div', '', { class: 'replay-channel-name' });
  heading.append(el(compact ? 'h3' : 'h1', channel.name), el('span', '@' + channel.handle));
  panel.append(avatar(channel.name, channel.avatar), heading);
  if (menu) panel.append(channelOptions(channel));
  shell.append(panel);
  if (channel.bio && !compact) shell.append(el('p', channel.bio, { class: 'replay-channel-bio' }));
  return shell;
}

function searchForm(query, channel) {
  const label = channel ? 'Search this channel' : 'Search tutorials';
  const form = el('form', '', {
    class: 'replay-browse-search', role: 'search', 'aria-label': label,
    action: channel ? profilePath(channel.handle) : home, method: 'get',
  });
  const input = el('input', '', { type: 'search', name: 'q', maxlength: 160, placeholder: label, 'aria-label': label });
  input.value = query;
  const button = el('button', '', { type: 'submit', 'aria-label': label, title: 'Search' });
  button.append(icon(Search));
  form.append(input, button);
  return form;
}

function byline(video) {
  const author = el('a', '', { href: profilePath(video.handle), class: 'replay-tutorial-author' });
  author.append(avatar(video.channel, video.avatar), el('span', video.channel));
  return author;
}

function publishedDate(timestamp) {
  const date = new Date(timestamp);
  return el('time', dateFormat.format(date), { datetime: date.toISOString() });
}

function videoCard(video, channel, observer) {
  const item = el('article', '', { class: 'replay-tutorial-card' });
  const destination = home + '#watch/' + encodeURIComponent(video.id);
  const cover = el('a', '', { href: destination, class: 'replay-tutorial-cover', 'aria-label': 'Watch ' + video.title, tabindex: '-1' });
  cover.append(icon(Play));
  if (video.thumbnail) {
    const photo = el('img', '', { src: mediaPath(video.id) + '/thumbnail', alt: '', loading: 'lazy', decoding: 'async' });
    photo.addEventListener('error', () => photo.remove(), { once: true });
    cover.append(photo);
  } else {
    const preview = el('video', '', { muted: '', playsinline: '', preload: 'metadata', 'aria-hidden': 'true', tabindex: '-1' });
    const source = mediaPath(video.id) + '/media#t=0.1';
    preview.addEventListener('error', () => preview.remove(), { once: true });
    if (observer) {
      preview.dataset.preview = source;
      observer.observe(preview);
    } else {
      preview.src = source;
    }
    cover.append(preview);
  }
  const title = el('h3');
  title.append(el('a', video.title, { href: destination }));
  const details = el('div', '', { class: 'replay-tutorial-info' });
  details.append(title);
  const meta = el('div', '', { class: 'replay-tutorial-meta' });
  if (!channel) meta.append(byline(video));
  if (video.published) meta.append(publishedDate(video.published));
  details.append(meta);
  item.append(cover, details);
  return item;
}

function emptyFeed(query, channel) {
  const box = el('div', '', { class: 'replay-browse-empty' });
  const mark = el('div', '', { class: 'replay-browse-mark' });
  mark.append(icon(query ? Search : Clapperboard));
  const title = query ? 'No matching tutorials' : 'No tutorials published yet';
  box.append(mark, el('h3', title));
  if (query) box.append(el('a', 'Clear search', { href: channel ? profilePath(channel.handle) : home }));
  return box;
}

export async function renderFeed(root, { channel = null, isCurrent = () => true, signal }) {
  const query = (new URLSearchParams(location.search).get('q') || '').trim().slice(0, 160);
  const params = new URLSearchParams();
  if (query) params.set('q', query);
  if (channel) params.set('channel', channel.id);
  const first = await request('videos?' + params, 'GET', undefined, signal);
  if (!isCurrent()) return;

  if (channel) root.append(channelIdentity(channel));
  const section = el('section', '', { class: 'replay-browse', 'aria-labelledby': 'replay-feed-title' });
  const header = el('header', '', { class: 'replay-browse-head' });
  header.append(el(channel ? 'h2' : 'h1', channel ? 'Tutorials' : 'Editing tutorials', { id: 'replay-feed-title' }), searchForm(query, channel));
  section.append(header);
  if (query) {
    const filter = el('div', '', { class: 'replay-query' });
    filter.append(el('span', 'Results for “' + query + '”'));
    if (first.videos.length) filter.append(el('a', 'Clear search', { href: channel ? profilePath(channel.handle) : home }));
    section.append(filter);
  }
  root.append(section);
  if (!first.videos.length) {
    section.append(emptyFeed(query, channel));
    return;
  }

  // A tutorial without a cover uses its first frame. Open media streams only near the viewport.
  const observer = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver(entries => {
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting) continue;
      observer.unobserve(target);
      target.src = target.dataset.preview;
      delete target.dataset.preview;
    }
  }, { rootMargin: '160px' });
  signal?.addEventListener('abort', () => observer?.disconnect(), { once: true });
  const grid = el('div', '', { class: 'replay-tutorial-grid' });
  const more = el('button', 'Load more', { type: 'button', class: 'replay-secondary replay-browse-more' });
  const feedback = el('p', '', { class: 'replay-browse-status', role: 'status' });
  let page = 0;
  const shown = new Set();
  function append(result) {
    const fresh = result.videos.filter(video => !shown.has(video.id));
    for (const video of fresh) {
      grid.append(videoCard(video, channel, observer));
      shown.add(video.id);
    }
    more.hidden = !result.more;
    return fresh.length;
  }
  more.addEventListener('click', async () => {
    if (more.disabled) return;
    const restoreFocus = document.activeElement === more;
    more.disabled = true;
    more.textContent = 'Loading…';
    try {
      params.set('page', String(page + 1));
      const next = await request('videos?' + params, 'GET', undefined, signal);
      if (!isCurrent()) return;
      page++;
      const firstNew = grid.childElementCount;
      const count = append(next);
      if (restoreFocus && count && (document.activeElement === document.body || document.activeElement === more)) {
        grid.children[firstNew].querySelector('h3 a').focus({ preventScroll: true });
      }
      feedback.textContent = count ? count + (count === 1 ? ' tutorial loaded.' : ' tutorials loaded.') : 'All tutorials loaded.';
    } catch (error) {
      if (isCurrent()) feedback.textContent = error.message;
    } finally {
      more.disabled = false;
      more.textContent = 'Load more';
    }
  });
  append(first);
  section.append(grid, more, feedback);
}

export async function renderWatch(root, { id, isCurrent = () => true, signal }) {
  const { video } = await request('videos/' + encodeURIComponent(id), 'GET', undefined, signal);
  if (!isCurrent()) return;
  const page = el('article', '', { class: 'replay-watch' });
  const back = el('a', '', { href: home, class: 'replay-watch-back' });
  back.append(icon(ArrowLeft), 'Tutorial feed');
  const player = el('video', '', {
    controls: '', playsinline: '', preload: 'metadata', class: 'replay-watch-player',
    src: mediaPath(video.id) + '/media', 'aria-label': video.title,
  });
  if (video.thumbnail) player.poster = mediaPath(video.id) + '/thumbnail';
  const failure = el('p', '', { role: 'status', class: 'replay-browse-status' });
  player.addEventListener('error', () => { failure.textContent = 'This video could not be played.'; });
  const details = el('div', '', { class: 'replay-watch-details' });
  const meta = el('div', '', { class: 'replay-watch-byline' });
  meta.append(byline(video));
  if (video.published) meta.append(publishedDate(video.published));
  else meta.append(el('span', 'Private draft'));
  details.append(el('h1', video.title), meta);
  if (video.description) details.append(el('p', video.description, { class: 'replay-watch-description' }));
  page.append(back, player, failure, details);
  root.append(page);
}
