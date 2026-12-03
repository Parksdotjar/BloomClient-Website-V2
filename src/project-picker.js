if (location.pathname === '/' && (location.hostname === 'bloomclient.org' || ['#client', '#features', '#features-title', '#project-links-title', '#rebrand-title'].includes(location.hash))) {
  const origin = location.hostname === 'bloomclient.org' ? 'https://delightproductions.org' : location.origin;
  location.replace(origin + '/projects/delight-launcher/' + location.search + location.hash);
}

const picker = document.querySelector('.project-picker');
if (picker) {
  if (location.hostname === 'bloomclient.org') {
    for (const home of picker.closest('.project-bar').querySelectorAll('a[href="/"]')) {
      home.href = 'https://delightproductions.org/';
    }
  }
  document.addEventListener('pointerdown', event => {
    if (picker.open && !picker.contains(event.target)) picker.open = false;
  });
  picker.addEventListener('keydown', event => {
    if (event.key === 'Escape' && picker.open) {
      picker.open = false;
      picker.querySelector('summary').focus();
    }
  });
}
