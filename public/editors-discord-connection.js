(() => {
  const row = document.querySelector('[data-editors-connection]');
  if (!row) return;
  const view = row.closest('[data-dashboard-view]');
  const name = row.querySelector('[data-editors-connection-name]');
  let revision = 0;

  async function refresh() {
    const current = ++revision;
    row.hidden = true;
    name.textContent = '';
    if (view.hidden || document.visibilityState === 'hidden') return;
    try {
      const response = await fetch('/v1/editors-verification/status', {
        method: 'POST', credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ view: 'dashboard' }),
      });
      if (!response.ok) return;
      const connection = await response.json();
      if (current !== revision || connection.linked !== true || typeof connection.name !== 'string') return;
      name.textContent = connection.member === false
        ? `Discord · ${connection.name} · Member access needs verification`
        : `Discord · ${connection.name}`;
      row.hidden = false;
    } catch {
      // Keep the connection hidden unless the account service confirms the link.
    }
  }

  const manage = row.querySelector('[data-editors-connection-manage]');
  const legacy = location.hostname === 'bloomclient.org';
  if (legacy) manage.textContent = 'Open Discord';
  manage.addEventListener('click', () => {
    location.assign(legacy ? 'https://discord.com/channels/1574616771330179095' : '/discord/verify/');
  });
  document.addEventListener('bloom:dashboard-view', refresh);
  document.addEventListener('visibilitychange', refresh);
  window.addEventListener('pageshow', (event) => { if (event.persisted) refresh(); });
  if (!view.hidden) refresh();
})();
