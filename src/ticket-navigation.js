export const ticketHash = id => `#tickets/${encodeURIComponent(id)}`;
export const ticketHref = id => `/dashboard/${ticketHash(id)}`;
export function ticketFromHash(hash) {
  if (!hash.startsWith('#tickets/')) return null;
  try { return decodeURIComponent(hash.slice(9)) || null; } catch { return null; }
}
