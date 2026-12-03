import { ArrowLeftRight, ChevronRight, Clapperboard, LayoutDashboard, LibraryBig, LogOut, PanelsTopLeft, Settings2, ShieldCheck, Upload, createElement } from 'lucide';
import { addAnotherAccount, safeAvatar, signOutCurrentAccount } from './auth-client.js';
import { notify } from './notification-bar.js';
import { el, home, profilePath, studioPath } from './replay-shared.js';

const pages = [
  ['', 'Overview', LayoutDashboard],
  ['content', 'Content', Clapperboard],
  ['customize', 'Customize', Settings2],
  ['upload', 'Upload', Upload],
];

export const destination = section => studioPath(section, location.search);
const icon = shape => createElement(shape, { 'aria-hidden': 'true', focusable: 'false', 'stroke-width': '1.7' });

function railButton(label, shape, action) {
  const button = el('button', label, { type: 'button' });
  button.prepend(icon(shape));
  button.addEventListener('click', action);
  return button;
}

function openPage(url) {
  if (window.bloomNavigate) window.bloomNavigate(url);
  else location.assign(url);
}

function sidebar(active, userId) {
  const rail = el('aside', '', { class: 'dashboard-sidebar' });
  const nav = el('nav', '', { 'aria-label': 'Replay Studio' });
  for (const [key, label, shape] of pages) {
    const button = railButton(label, shape, () => { location.hash = key || 'overview'; });
    button.dataset.studioPage = key;
    if (key === active) {
      button.classList.add('active');
      button.setAttribute('aria-current', 'page');
    }
    nav.append(button);
  }
  nav.append(
    railButton('Channel', PanelsTopLeft, event => openPage(profilePath(event.currentTarget.closest('.replay-studio').dataset.channelHandle))),
    railButton('Library', LibraryBig, () => openPage(home)),
  );

  const footer = el('div', '', { class: 'dashboard-sidebar-footer' });
  const actions = el('div', '', { class: 'dashboard-sidebar-actions' });
  const signOut = railButton('Sign out', LogOut, async () => {
    signOut.disabled = true;
    try {
      await signOutCurrentAccount(userId);
      location.assign('/');
    } catch {
      notify('Sign-out failed. Try again.', 'error');
      signOut.disabled = false;
    }
  });
  actions.append(railButton('Switch account', ArrowLeftRight, addAnotherAccount), signOut);
  footer.append(actions);
  rail.append(nav, footer);
  return rail;
}

export function studioLayout(section, userId, channelHandle) {
  const shell = el('div', '', { class: 'dashboard-workspace replay-studio' });
  shell.dataset.studioAccount = userId;
  shell.dataset.channelHandle = channelHandle;
  const active = section === 'edit' ? 'content' : section;
  const title = section === 'edit' ? 'Edit tutorial' : pages.find(([key]) => key === section)[1];
  const workspace = el('section', '', { class: 'dashboard-main', 'data-dashboard-view': section || 'overview', 'aria-labelledby': 'studio-title' });
  const heading = el('header', '', { class: 'dashboard-heading' });
  heading.append(el('h1', title, { id: 'studio-title', tabindex: '-1' }));
  workspace.append(heading);
  shell.append(sidebar(active, userId), workspace);
  return { shell, workspace };
}

export function studioPanel(title, action, description = '') {
  const section = el('section', '', { class: 'dashboard-section studio-panel' });
  const header = el('header');
  const copy = el('div');
  copy.append(el('h2', title));
  if (description) copy.append(el('p', description));
  header.append(copy);
  if (action) header.append(action);
  section.append(header);
  return section;
}

function routeRow(label, description, shape, href) {
  const row = el('a', '', { class: 'dashboard-route-row', href });
  const mark = el('span', '', { class: 'route-icon' });
  mark.append(icon(shape));
  const copy = el('span');
  copy.append(el('strong', label), el('small', description));
  const chevron = icon(ChevronRight);
  chevron.classList.add('route-chevron');
  row.append(mark, copy, chevron);
  return row;
}

export function studioOverview(channel, access) {
  const identity = studioPanel('Channel', null, 'Your public name, handle, and picture.');
  const summary = el('div', '', { class: 'account-summary-row' });
  const photo = el('div');
  photo.append(safeAvatar(channel.avatar, channel.name, '', 'dashboard-avatar-image'));
  const details = el('div');
  details.append(el('strong', channel.name), el('span', '@' + channel.handle));
  const customize = el('button', 'Customize channel', { type: 'button' });
  customize.onclick = () => location.assign(destination('customize'));
  summary.append(photo, details, customize);
  identity.append(summary);

  const publishing = studioPanel('Publishing', null, 'Manage your tutorials and review your upload access.');
  const uploadStatus = access.ownerSignInRequired ? 'Sign in with your owner Google account to upload.' :
    access.role === 'viewer' ? 'Uploads are in limited beta.' : 'Your channel has upload access.';
  publishing.append(
    routeRow('Channel content', 'Drafts and published tutorials', Clapperboard, destination('content')),
    routeRow('Upload a tutorial', uploadStatus, Upload, destination('upload')),
    access.role === 'owner'
      ? routeRow('Creator invitations', 'Manage beta upload access', ShieldCheck, '/owner/#replay-access')
      : routeRow('View channel', '@' + channel.handle, PanelsTopLeft, profilePath(channel.handle)),
  );
  return [identity, publishing];
}
