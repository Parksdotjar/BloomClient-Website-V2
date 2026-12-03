import { Play, createElement } from 'lucide';
import { el, home, profilePath, request } from './replay-shared.js';
import { channelIdentity } from './replay-feed.js';
import { destination, studioLayout, studioOverview, studioPanel as panel } from './replay-studio-layout.js';

const MiB = 1024 ** 2;

function studioLink(label, href, className = 'studio-text-link') {
  return el('a', label, { href, class: className });
}

function message() {
  return el('p', '', { role: 'status', class: 'studio-feedback' });
}

function limitedBeta(access) {
  if (access.ownerSignInRequired) {
    const returnTo = encodeURIComponent(location.pathname + location.search + location.hash);
    return panel('Sign in with your owner Google account',
      studioLink('Open sign-in', '/signin/?switch=1&returnTo=' + returnTo),
      'Choose Google at sign-in to use owner publishing access.');
  }
  return panel('Uploads are in limited beta', null,
    'Parks grants upload access to individual accounts. You can already customize your channel and watch editing tutorials.');
}

function dateLabel(time) {
  const date = new Date(time);
  return el('time', date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }), {
    datetime: date.toISOString(), class: 'studio-date',
  });
}

function contentRow(video) {
  const url = destination('edit/' + encodeURIComponent(video.id));
  const row = el('li');
  const edit = studioLink('', url, 'dashboard-route-row studio-video-row');
  edit.setAttribute('aria-label', video.title);
  const cover = el('span', '', { class: 'studio-thumb', 'aria-hidden': 'true' });
  if (video.thumbnail) {
    cover.append(el('img', '', { src: '/v1/replay/videos/' + video.id + '/thumbnail', alt: '', loading: 'lazy' }));
  } else {
    cover.append(createElement(Play, { 'aria-hidden': 'true', focusable: 'false' }));
  }
  const copy = el('span');
  let status = 'Draft';
  if (video.published) status = 'Published';
  else if (video.received < video.size) status = 'Incomplete upload';
  const meta = el('small', '', { id: 'studio-video-status-' + video.id });
  meta.append(el('span', status, { class: 'studio-visibility' }), ' · ', dateLabel(video.published || video.created));
  edit.setAttribute('aria-describedby', meta.id);
  copy.append(el('strong', video.title), meta);
  const arrow = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  arrow.setAttribute('viewBox', '0 0 24 24');
  arrow.setAttribute('aria-hidden', 'true');
  arrow.classList.add('route-chevron');
  const path = document.createElementNS(arrow.namespaceURI, 'path');
  path.setAttribute('d', 'm9 18 6-6-6-6');
  arrow.append(path);
  edit.append(cover, copy, arrow);
  row.append(edit);
  return row;
}

async function content(isCurrent, signal) {
  const result = await request('videos?mine=1', 'GET', undefined, signal);
  const group = panel('Tutorials', studioLink('Upload a tutorial', destination('upload')));
  if (!result.videos.length) {
    group.append(el('p', 'Your first tutorial will appear here.', { class: 'ticket-empty' }));
    return group;
  }
  const list = el('ul', '', { class: 'studio-library', 'aria-label': 'Your tutorials' });
  list.append(...result.videos.map(contentRow));
  group.append(list);
  if (result.more) {
    let page = 0;
    const controls = el('div', '', { class: 'setting-control studio-form-footer' });
    const more = el('button', 'Load more', { type: 'button' });
    const feedback = message();
    more.onclick = async () => {
      more.disabled = true;
      feedback.textContent = '';
      try {
        const next = await request('videos?mine=1&page=' + (page + 1), 'GET', undefined, signal);
        if (!isCurrent()) return;
        list.append(...next.videos.map(contentRow));
        page++;
        more.hidden = !next.more;
      } catch (error) { feedback.textContent = error.message; }
      finally { more.disabled = false; }
    };
    controls.append(more, feedback);
    group.append(controls);
  }
  return group;
}

function field(label, input, hint = '') {
  const row = el('div', '', { class: 'settings-row studio-field' });
  const copy = el('div');
  const heading = el('h3');
  input.id = 'studio-' + input.name;
  heading.append(el('label', label, { for: input.id }));
  copy.append(heading);
  if (hint) {
    const id = input.id + '-hint';
    copy.append(el('p', hint, { id }));
    input.setAttribute('aria-describedby', id);
  }
  const control = el('div', '', { class: 'setting-control studio-input' });
  control.append(input);
  row.append(copy, control);
  return row;
}

function artworkControl(channel, route, kind, changed) {
  const isAvatar = kind === 'avatar';
  const name = isAvatar ? 'Profile picture' : 'Channel banner';
  const max = isAvatar ? 2 : 6;
  const row = el('div', '', { class: 'settings-row studio-art-row' });
  const caption = el('div');
  caption.append(el('h3', name), el('p', 'JPG, PNG or WebP · Up to ' + max + ' MiB'));
  const controls = el('div', '', { class: 'setting-control studio-input' });
  const buttons = el('div', '', { class: 'studio-art-actions' });
  const input = el('input', '', { type: 'file', accept: 'image/jpeg,image/png,image/webp', hidden: '' });
  const choose = el('button', '', { type: 'button' });
  const remove = el('button', 'Remove', { type: 'button', 'aria-label': 'Remove ' + name.toLowerCase() });
  const status = message();
  function updateActions() {
    choose.textContent = channel[kind] ? 'Change' : 'Add image';
    choose.setAttribute('aria-label', choose.textContent + ' · ' + name);
    remove.hidden = isAvatar ? !channel.customAvatar : !channel.banner;
  }
  updateActions();
  choose.onclick = () => input.click();
  async function save(method, file) {
    if (choose.disabled) return;
    choose.disabled = remove.disabled = true;
    status.textContent = method === 'PUT' ? 'Uploading image…' : 'Removing image…';
    try {
      if (file && (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > max * MiB)) {
        throw new Error('Choose a JPG, PNG or WebP image up to ' + max + ' MiB.');
      }
      const result = await request(route + '/' + kind, method, file);
      channel[kind] = result.channel[kind];
      if (isAvatar) channel.customAvatar = result.channel.customAvatar;
      changed();
      updateActions();
      status.textContent = name + (method === 'PUT' ? ' saved.' : ' removed.');
    } catch (error) { status.textContent = error.message; }
    finally { choose.disabled = remove.disabled = false; input.value = ''; }
  }
  input.onchange = () => { if (input.files[0]) save('PUT', input.files[0]); };
  remove.onclick = () => save('DELETE');
  buttons.append(input, choose, remove);
  controls.append(buttons, status);
  row.append(caption, controls);
  return row;
}

function customize(channel) {
  const route = 'channels/' + encodeURIComponent(channel.id);
  const body = document.createDocumentFragment();
  const artwork = panel('Channel artwork');
  const preview = el('div', '', { class: 'studio-preview' });
  const name = el('input', '', { required: '', maxlength: 80, autocomplete: 'off', name: 'name' });
  const handle = el('input', '', { required: '', minlength: 3, maxlength: 32, autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false', name: 'handle' });
  const bio = el('textarea', '', { maxlength: 1200, rows: 4, name: 'bio' });
  name.value = channel.name;
  handle.value = channel.handle;
  bio.value = channel.bio;
  const repaintArtwork = () => preview.replaceChildren(channelIdentity({
    ...channel, name: name.value.trim() || channel.name, handle: handle.value.trim().toLowerCase() || channel.handle,
  }, { compact: true, menu: false }));
  repaintArtwork();
  artwork.append(preview, artworkControl(channel, route, 'banner', repaintArtwork), artworkControl(channel, route, 'avatar', repaintArtwork));
  const details = panel('Channel details');
  const form = el('form', '', { class: 'studio-form' });
  const handleField = field('Handle', handle, '3–32 letters, numbers, hyphens or underscores.');
  const address = el('small', '', { class: 'studio-profile-address' });
  address.id = 'studio-profile-url';
  handleField.querySelector('.setting-control').append(address);
  handle.setAttribute('aria-describedby', handle.getAttribute('aria-describedby') + ' ' + address.id);
  const previewIdentity = () => {
    const display = name.value.trim() || channel.name;
    const slug = handle.value.trim().toLowerCase() || channel.handle;
    preview.querySelector('.replay-channel-name h3').textContent = display;
    preview.querySelector('.replay-channel-name > span').textContent = '@' + slug;
    preview.querySelector('.replay-person-photo > span').textContent = Array.from(display)[0]?.toUpperCase() || '@';
    address.textContent = location.host + profilePath(slug);
  };
  previewIdentity();
  name.oninput = previewIdentity;
  handle.oninput = () => {
    handle.setCustomValidity(/^[a-z0-9][a-z0-9_-]{1,30}[a-z0-9]$/i.test(handle.value.trim()) ? '' :
      'Use 3–32 letters, numbers, hyphens or underscores. Start and end with a letter or number.');
    previewIdentity();
  };
  const actions = el('div', '', { class: 'ticket-form-footer studio-form-footer' });
  const save = el('button', 'Save changes', { type: 'submit' });
  const feedback = message();
  actions.append(save, feedback);
  form.append(field('Display name', name), handleField, field('Description', bio), actions);
  form.onsubmit = async event => {
    event.preventDefault();
    if (save.disabled) return;
    const submitted = { name: name.value, handle: handle.value, bio: bio.value };
    save.disabled = true;
    feedback.textContent = 'Saving…';
    try {
      const result = await request(route, 'PUT', { ...submitted, handle: submitted.handle.trim().toLowerCase() });
      for (const [key, input] of Object.entries({ name, handle, bio })) {
        channel[key] = result.channel[key];
        if (submitted[key] === input.value) input.value = channel[key];
      }
      const shell = form.closest('.replay-studio');
      if (shell) shell.dataset.channelHandle = channel.handle;
      previewIdentity();
      feedback.textContent = 'Channel details saved.';
    } catch (error) { feedback.textContent = error.message; }
    finally { save.disabled = false; }
  };
  details.append(form);
  body.append(artwork, details);
  return body;
}

function videoType(file) {
  if (file.type === 'video/webm' || /\.webm$/i.test(file.name)) return 'video/webm';
  if (file.type === 'video/mp4' || /\.mp4$/i.test(file.name)) return 'video/mp4';
  throw new Error('Choose an MP4 or WebM video.');
}

async function fingerprint(file) {
  // Keep the original sampling scheme so existing unfinished drafts can resume.
  const sample = new Blob([file.slice(0, 65536), file.slice(-65536)]);
  const hash = await crypto.subtle.digest('SHA-256', await sample.arrayBuffer());
  return Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, '0')).join('');
}

async function editor(id, access, isCurrent, signal) {
  let video = id ? (await request('videos/' + encodeURIComponent(id), 'GET', undefined, signal)).video : null;
  if (video && video.author !== access.id) throw new Error('You can edit tutorials on your own channel.');
  const view = panel('Video details',
    video && video.received === video.size ? studioLink('Preview tutorial', home + '#watch/' + video.id) : null);
  const form = el('form', '', { class: 'studio-form' });
  const fields = el('fieldset', '', { class: 'studio-fields' });
  const title = el('input', '', { required: '', maxlength: 140, name: 'title' });
  const description = el('textarea', '', { maxlength: 5000, rows: 4, name: 'description' });
  title.value = video?.title ?? '';
  description.value = video?.description ?? '';
  let media;
  if (!video || video.received < video.size) {
    media = el('input', '', { type: 'file', accept: '.mp4,.webm,video/mp4,video/webm', required: '', name: 'video' });
    media.onchange = () => {
      if (!title.value && media.files[0]) title.value = media.files[0].name.replace(/\.[^.]+$/, '').slice(0, 140);
    };
    fields.append(field(video ? 'Resume with the original video' : 'Video file', media, 'MP4 or WebM · Up to 2 GiB'));
  }
  const cover = el('input', '', { type: 'file', accept: 'image/jpeg', name: 'cover' });
  const visibility = el('select', '', { name: 'visibility' });
  visibility.append(el('option', 'Private draft', { value: 'draft' }), el('option', 'Published to Replay', { value: 'published' }));
  visibility.value = video?.published ? 'published' : 'draft';
  fields.append(field('Title', title), field('Description', description), field('Cover image', cover, 'Optional JPEG · Up to 1 MiB'),
    field('Visibility', visibility));
  const progress = el('progress', '', { max: '100', 'aria-label': 'Upload progress', hidden: '' });
  const feedback = message();
  const actions = el('div', '', { class: 'ticket-form-footer studio-form-footer' });
  const save = el('button', video ? 'Save changes' : 'Save tutorial', { type: 'submit' });
  actions.append(save);
  const remove = el('button', 'Delete tutorial', { type: 'button', class: 'studio-delete' });
  remove.hidden = !video;
  actions.append(remove);
  form.append(fields, progress, actions, feedback);
  view.append(form);

  function pending(value) {
    fields.disabled = save.disabled = remove.disabled = value;
  }

  remove.onclick = async () => {
    if (remove.disabled || !confirm('Permanently delete this tutorial and its video?')) return;
    pending(true);
    try {
      await request('videos/' + video.id, 'DELETE');
      if (isCurrent()) location.hash = 'content';
    } catch (error) { feedback.textContent = error.message; }
    finally { pending(false); }
  };

  form.onsubmit = async event => {
    event.preventDefault();
    if (save.disabled) return;
    pending(true);
    const file = media?.files[0];
    const image = cover.files[0];
    const warnBeforeLeave = event => { event.preventDefault(); event.returnValue = ''; };
    window.addEventListener('beforeunload', warnBeforeLeave);
    try {
      if (image && (image.size > MiB || image.type !== 'image/jpeg')) throw new Error('Choose a JPEG cover up to 1 MiB.');
      if (file && (file.size < 12 || file.size > 2048 * MiB)) throw new Error('Choose a video up to 2 GiB.');
      if (file) {
        feedback.textContent = 'Checking video…';
        const mime = videoType(file);
        const hash = await fingerprint(file);
        if (!isCurrent()) return;
        if (!video) {
          const draft = await request('videos', 'POST', { title: title.value, description: description.value, mime, size: file.size, fingerprint: hash });
          if (!isCurrent()) return;
          video = { id: draft.id };
          history.replaceState(history.state, '', destination('edit/' + draft.id));
          remove.hidden = false;
          save.textContent = 'Save changes';
        }
        video = (await request('videos/' + video.id)).video;
        if (file.size !== video.size || mime !== video.mime || hash !== video.fingerprint) throw new Error('Select the original video to resume this draft.');
        progress.hidden = false;
        progress.value = 100 * video.received / video.size;
        while (video.received < file.size && isCurrent()) {
          const chunk = file.slice(video.received, video.received + 4 * MiB);
          const result = await request('videos/' + video.id + '/chunk?offset=' + video.received, 'PUT', chunk);
          if (result.received !== video.received + chunk.size) throw new Error('Upload interrupted. Reopen this draft to resume.');
          video.received = result.received;
          progress.value = 100 * video.received / video.size;
          feedback.textContent = 'Uploaded ' + Math.round(progress.value) + '%';
        }
      }
      if (!isCurrent()) return;
      if (image) await request('videos/' + video.id + '/thumbnail', 'PUT', image);
      if (!isCurrent()) return;
      feedback.textContent = 'Saving tutorial…';
      await request('videos/' + video.id, 'PATCH', { title: title.value, description: description.value, status: visibility.value });
      if (isCurrent()) location.hash = 'content';
    } catch (error) { feedback.textContent = error.message; }
    finally {
      window.removeEventListener('beforeunload', warnBeforeLeave);
      pending(false);
    }
  };
  return view;
}

export async function renderStudio(root, { access, section = '', id, isCurrent, signal }) {
  const { channel } = await request('channels/' + encodeURIComponent(access.id), 'GET', undefined, signal);
  if (!isCurrent()) return;
  const { shell, workspace } = studioLayout(section, access.id, channel.handle);
  const allowed = ['owner', 'creator'].includes(access.role);
  if (!section) {
    workspace.append(...studioOverview(channel, access));
  } else if (section === 'customize') {
    workspace.append(customize(channel));
  } else if (section === 'upload' || section === 'edit') {
    if (section === 'edit' && !id) throw new Error('Choose a tutorial to edit.');
    workspace.append(allowed ? await editor(section === 'edit' ? id : null, access, isCurrent, signal) : limitedBeta(access));
  } else if (section === 'content') {
    workspace.append(allowed ? await content(isCurrent, signal) : limitedBeta(access));
  } else {
    throw new Error('This Studio section is unavailable.');
  }
  if (isCurrent()) root.append(shell);
}
