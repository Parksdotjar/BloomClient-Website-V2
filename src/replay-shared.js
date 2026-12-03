export const home = '/replay/home/';
export const studio = '/replay/studio/';
export const studioPath = (section = '', search = '') => studio + search + (section ? '#' + section : '');
export const profilePath = handle => '/replay/@' + encodeURIComponent(handle) + '/';

export function el(tag, text = '', attrs = {}) {
  const node = document.createElement(tag);
  node.textContent = text;
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  return node;
}

export async function request(route, method = 'GET', body, signal) {
  const options = { method, signal, cache: 'no-store', credentials: 'same-origin' };
  if (body instanceof Blob) options.body = body;
  else if (body !== undefined) {
    options.headers = { 'Content-Type': 'application/json' };
    options.body = JSON.stringify(body);
  }
  const response = await fetch('/v1/replay/' + route, options);
  const result = await response.json().catch(() => null);
  if (!response.ok || !result) {
    const error = new Error(result?.error || 'Replay could not complete the request.');
    error.status = response.status;
    throw error;
  }
  return result;
}
