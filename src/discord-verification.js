const page = '/discord/verify/';
const endpoint = '/v1/editors-verification/';
const storageKey = 'delight.editors.verification';
const status = document.querySelector('[data-status]');
const detail = document.querySelector('[data-connection-detail]');
const link = document.querySelector('[data-link]');
const unlink = document.querySelector('[data-unlink]');
const approval = document.querySelector('[data-approval]');
const complete = document.querySelector('[data-complete]');
const fragment = location.hash.slice(1);

document.querySelector('[data-return-to-discord]').addEventListener('click', () => {
  location.assign('https://discord.com/channels/1574616771330179095/1574641134959988818');
});

function pendingToken() {
  try { return sessionStorage.getItem(storageKey) || ''; } catch { return ''; }
}

function clearPending() {
  try { sessionStorage.removeItem(storageKey); } catch { /* Private storage may be disabled. */ }
}

if (fragment) {
  history.replaceState(null, '', page);
  clearPending();
}

let token = fragment || pendingToken();
let signedIn = false;

async function request(action, body = {}) {
  const response = await fetch(endpoint + action, {
    method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const result = await response.json();
  if (!response.ok) {
    const error = new Error(result.error || 'Discord verification is unavailable.');
    error.status = response.status;
    throw error;
  }
  return result;
}

function showConnection(connection) {
  unlink.hidden = !connection?.linked;
  if (connection?.member) return `Discord account ${connection.name} is verified. Your Member role is active.`;
  if (connection?.linked) return `Discord account ${connection.name} is linked. Get a new verification link in Discord to restore Member access.`;
  return 'Open the Verify channel in Delight Editors and select Verify with Delight to get your link.';
}

function showIdentity(name) {
  const accountName = name?.trim();
  document.querySelector('[data-identity]').hidden = !accountName;
  if (!accountName) return;
  document.querySelector('[data-account-name]').textContent = accountName;
  document.querySelector('[data-account-initials]').textContent = accountName.split(/\s+/).slice(0, 2)
    .map((word) => Array.from(word)[0]).join('').toUpperCase();
}

async function completeLink() {
  link.disabled = true;
  status.textContent = 'Linking your Discord and Delight accounts…';
  try {
    const connection = await request('link', { token });
    clearPending();
    token = '';
    link.hidden = true;
    status.textContent = showConnection(connection);
    document.querySelector('[data-complete-copy]').textContent = status.textContent;
    approval.hidden = true;
    complete.hidden = false;
    complete.querySelector('h1').focus();
  } catch (error) {
    status.textContent = error.message;
    if (error.status === 410) {
      clearPending();
      token = '';
      link.hidden = true;
    }
    if (error.status === 401) {
      signedIn = false;
      link.textContent = 'Sign in and link';
    }
  } finally {
    link.disabled = false;
  }
}

link.addEventListener('click', () => {
  if (signedIn) {
    completeLink();
    return;
  }
  try {
    sessionStorage.setItem(storageKey, token);
    location.assign('/signin/?returnTo=' + encodeURIComponent(page));
  } catch {
    status.textContent = 'Allow this site to store session data, then get a new link from Discord.';
  }
});

unlink.addEventListener('click', async () => {
  if (!window.confirm('Disconnect Discord and remove your Delight Editors Member role?')) return;
  unlink.disabled = true;
  try {
    await request('unlink');
    status.textContent = showConnection({ linked: false });
    if (token) await initialize();
  } catch (error) {
    status.textContent = error.message;
  } finally {
    unlink.disabled = false;
  }
});

async function initialize() {
  try {
    const connection = await request('status').catch((error) => {
      if (error.status !== 401) throw error;
      return null;
    });
    signedIn = Boolean(connection);
    showIdentity(connection?.accountName);
    const connectionText = showConnection(connection);
    if (!token) {
      status.textContent = connectionText;
      return;
    }
    const challenge = await request('inspect', { token });
    detail.textContent = `Link Discord account ${challenge.name} to receive the Member role.`;
    status.textContent = connection?.linked ? connectionText : '';
    link.hidden = false;
    link.textContent = signedIn ? 'Approve' : 'Sign in and link';
    if (signedIn && !fragment && pendingToken() === token) await completeLink();
  } catch (error) {
    if (error.status === 410) clearPending();
    status.textContent = error.message || 'Could not reach Discord verification. Try again shortly.';
  }
}

initialize();
