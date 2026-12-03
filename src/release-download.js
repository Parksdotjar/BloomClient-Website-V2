export const releaseApi = 'https://api.github.com/repos/Parksdotjar/BloomClient-V2/releases/latest';
const repository = 'https://github.com/Parksdotjar/BloomClient-V2/releases/';
// Only public, complete Windows x64 installers from the real Bloom repository.
export function windowsRelease(release) {
  if (!release || release.draft || release.prerelease || !/^v?\d+\.\d+\.\d+(?:[.-][\w.-]+)?$/.test(release.tag_name || '') || !Number.isFinite(Date.parse(release.published_at))) return null;
  const version = release.tag_name.replace(/^v/, '');
  const installerNames = ['Delight.Client', 'Bloom.Client'].map(name => `${name}_${version}_x64-setup.exe`);
  const asset = Array.isArray(release.assets) && release.assets.find(asset => installerNames.includes(asset.name) && asset.state === 'uploaded' && asset.size > 0);
  if (!asset) return null;
  const prefix = repository + 'download/' + encodeURIComponent(release.tag_name) + '/';
  try { if (!asset.browser_download_url?.startsWith(prefix) || decodeURIComponent(asset.browser_download_url.slice(prefix.length)) !== asset.name) return null; } catch { return null; }
  return { version: release.tag_name.replace(/^v/, ''), date: release.published_at, url: asset.browser_download_url };
}
export async function initializeDownloads(doc = document) {
  const links = [...doc.querySelectorAll('[data-windows-download]')];
  if (!links.length) return;
  const key = 'delight.public-release.v2';
  const apply = release => {
    const selected = windowsRelease(release); if (!selected) return false;
    links.forEach(link => { link.href = selected.url; });
    const date = new Date(selected.date).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' });
    doc.querySelectorAll('[data-download-details]').forEach(node => { node.textContent = `v${selected.version} · Windows x64 · ${date}`; });
    return true;
  };
  try {
    const cached = JSON.parse(localStorage.getItem(key) || 'null');
    if (cached && Date.now() - cached.at < 600000 && cached.at <= Date.now() && apply(cached.release)) return;
  } catch {}
  try {
    const response = await fetch(releaseApi, { credentials: 'omit', headers: { Accept: 'application/vnd.github+json' }, signal: AbortSignal.timeout(5000) });
    if (!response.ok) return;
    const release = await response.json();
    if (apply(release)) { try { localStorage.setItem(key, JSON.stringify({ at: Date.now(), release })); } catch {} }
  } catch { /* The verified installer bundled in the HTML remains available. */ }
}
