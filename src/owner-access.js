import { notify } from './notification-bar.js';
import { authClient } from './auth-client.js';

const panel = document.querySelector('[data-owner-panel="replay-access"]');
const search = panel.querySelector('[data-replay-search]');
const count = panel.querySelector('[data-replay-count]');
const list = panel.querySelector('[data-replay-directory]');
const previous = panel.querySelector('[data-replay-prev]');
const next = panel.querySelector('[data-replay-next]');
const roles = { viewer: 'Viewer', creator: 'Beta creator' };
let page = 0;
let query = '';
let generation = 0;
const grants = panel.querySelector('[data-replay-grants]');
const verify = panel.querySelector('[data-replay-verify]');
const googleButton = panel.querySelector('[data-replay-google]');

export async function checkReplayOwner() {
  const response = await fetch('/v1/replay/access', { cache:'no-store', credentials:'same-origin' });
  if (!response.ok) return false;
  const access = await response.json();
  grants.hidden = access.role !== 'owner';
  verify.hidden = !access.ownerSignInRequired;
  return !grants.hidden || !verify.hidden;
}

googleButton.addEventListener('click', async () => {
  googleButton.disabled = true;
  try {
    const result = await authClient.signIn.social({ provider:'google', callbackURL:'/owner/#replay-access' });
    if (result.error) throw new Error(result.error.message);
  } catch {
    notify('Google sign-in could not be opened. Try again.', 'error');
    googleButton.disabled = false;
  }
});

async function api(path, options = {}) {
  const res = await fetch('/v1/replay/people' + path, { cache: 'no-store', credentials: 'same-origin', ...options });
  const result = await res.json();
  if (!res.ok) throw new Error(result.error || 'Unable to load Replay accounts.');
  return result;
}
function row(person) {
  const item = document.createElement('div');
  item.className = 'owner-access-row';
  const identity = document.createElement('div');
  const name = document.createElement('strong');
  name.textContent = person.name;
  const email = document.createElement('span');
  email.textContent = person.email;
  const session = document.createElement('small');
  session.textContent = person.signedIn ? 'Active sign-in session' : 'No active session';
  identity.append(name, email, session);
  item.append(identity);
  if (person.role === 'owner') {
    const owner = document.createElement('span');
    owner.textContent = 'Owner';
    item.append(owner);
    return item;
  }
  const select = document.createElement('select');
  select.setAttribute('aria-label', 'Replay role for ' + person.email);
  for (const [key, label] of Object.entries(roles)) select.add(new Option(label, key));
  select.value = person.role;
  select.addEventListener('change', async () => {
    select.disabled = true;
    try {
      const saved = await api('/' + encodeURIComponent(person.id), {
        method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ role: select.value }),
      });
      person.role = saved.role;
      notify(person.name + ' · ' + roles[saved.role], 'success');
    } catch (error) {
      notify(error.message, 'error');
    } finally {
      select.value = person.role;
      select.disabled = false;
    }
  });
  item.append(select);
  return item;
}
export async function loadPeople(nextPage = page) {
  if (grants.hidden) return;
  const sequence = ++generation;
  count.textContent = 'Loading accounts…';
  list.replaceChildren();
  previous.hidden = true;
  next.hidden = true;
  try {
    const result = await api('?' + new URLSearchParams({ page: String(nextPage), q: query }));
    if (sequence !== generation) return;
    page = nextPage;
    count.textContent = result.total ? result.total + (result.total === 1 ? ' account' : ' accounts') : 'No matching accounts.';
    list.replaceChildren(...result.people.map(row));
    previous.hidden = page === 0;
    next.hidden = (page + 1) * 40 >= result.total;
  } catch (error) {
    if (sequence !== generation) return;
    count.textContent = error.message;
    const retry = document.createElement('button');
    retry.type = 'button';
    retry.textContent = 'Try again';
    retry.addEventListener('click', () => loadPeople(nextPage));
    list.append(retry);
  }
}
search.addEventListener('submit', event => {
  event.preventDefault();
  query = search.elements.query.value.trim();
  loadPeople(0);
});
previous.addEventListener('click', () => loadPeople(page - 1));
next.addEventListener('click', () => loadPeople(page + 1));
window.addEventListener('pagehide', () => {
  ++generation;
  list.replaceChildren();
  count.textContent = '';
});
window.addEventListener('pageshow', event => { if (event.persisted && !panel.hidden) loadPeople(); });

