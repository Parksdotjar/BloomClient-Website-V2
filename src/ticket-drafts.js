const prefix = 'bloom.ticket-draft.v1:';
const lifetime = 7 * 24 * 60 * 60 * 1000;
const accountPrefix = userId => `${prefix}${encodeURIComponent(userId)}:`;
const draftStorage = () => { try { return localStorage; } catch { return null; } };

export function clearTicketDrafts(userId, storage = draftStorage()) {
  try {
    for (let i = storage.length - 1; i >= 0; i--) {
      const key = storage.key(i);
      if (key?.startsWith(accountPrefix(userId))) storage.removeItem(key);
    }
  } catch { /* Draft storage is optional. */ }
}

// Bind only after the server has verified the account. Never persist credentials.
export function bindTicketDraft(form, { userId, scope, fields, storage = draftStorage() }) {
  const key = accountPrefix(userId) + scope;
  const values = () => Object.fromEntries(fields.map(name => [name, String(form.elements[name]?.value || '').slice(0, name === 'message' ? 5000 : 200)]));
  let restored = false;
  try {
    const saved = JSON.parse(storage.getItem(key) || 'null');
    if (saved && Date.now() - saved.at < lifetime && saved.at <= Date.now()) {
      for (const name of fields) {
        if (typeof saved.values?.[name] === 'string' && form.elements[name]) {
          form.elements[name].value = saved.values[name].slice(0, name === 'message' ? 5000 : 200);
          restored ||= !!form.elements[name].value;
        }
      }
    } else storage.removeItem(key);
  } catch { /* Malformed or blocked storage must not prevent writing. */ }
  const save = () => {
    try {
      const data = values();
      if (Object.values(data).some(value => value.trim())) storage.setItem(key, JSON.stringify({ at: Date.now(), values: data }));
      else storage.removeItem(key);
    } catch { /* Storage is optional. */ }
  };
  form.addEventListener('input', save);
  form.addEventListener('change', save);
  return {
    restored, save, snapshot: values,
    clear(submitted) {
      // A reply typed while a previous send completes belongs to the next draft.
      try {
        const saved = JSON.parse(storage.getItem(key) || 'null');
        if (submitted && saved && JSON.stringify(saved.values) !== JSON.stringify(submitted)) return false;
        storage.removeItem(key);
      } catch { if (submitted && JSON.stringify(values()) !== JSON.stringify(submitted)) return false; }
      return true;
    },
    dispose() { form.removeEventListener('input', save); form.removeEventListener('change', save); },
  };
}
