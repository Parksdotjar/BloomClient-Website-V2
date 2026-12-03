(() => {
  const host = document.querySelector('[data-account-control]');
  if (!host) return;
  const origin = location.hostname === 'bloomclient.org' ? 'https://delightproductions.org' : '';
  const home = origin + '/replay/home/';

  function item(label, href, path) {
    const link = document.createElement('a');
    link.href = href;
    link.tabIndex = -1;
    link.dataset.replayMenu = '';
    link.setAttribute('role', 'menuitem');
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    const shape = document.createElementNS(svg.namespaceURI, 'path');
    shape.setAttribute('d', path);
    svg.append(shape);
    link.append(svg, label);
    link.addEventListener('click', event => {
      const url = new URL(link.href);
      if (url.origin === location.origin && url.pathname === location.pathname && url.search === location.search && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
        const openTrigger = host.querySelector('[aria-controls="header-account-menu"][aria-expanded="true"]');
        openTrigger?.click();
      }
    });
    return link;
  }

  function refresh() {
    const group = host.querySelector('#header-account-menu .account-menu-group');
    if (!group || group.querySelector('[data-replay-menu]')) return;
    const library = item('Tutorial library', home, 'M3 4h4v16H3z M10 4h3v16h-3z M15 5l3-1 4 15-3 1z');
    const studio = item('Replay Studio', origin + '/replay/studio/', 'M3 5h18v14H3z M3 10h18 M7 5l3 5m3-5 3 5 M10 13l4 2-4 2z');
    group.querySelector('a[href="/dashboard/"]')?.after(library, studio);
  }

  new MutationObserver(refresh).observe(host, { childList: true });
  refresh();
})();
