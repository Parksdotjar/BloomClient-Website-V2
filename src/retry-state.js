export function retryState(container, message, retry) {
  const state = document.createElement('div');
  state.className = 'request-state';
  const copy = document.createElement('p');
  copy.setAttribute('role', 'status');
  copy.textContent = message;
  const button = document.createElement('button');
  button.type = 'button'; button.textContent = 'Retry';
  button.addEventListener('click', async () => {
    button.disabled = true;
    try { await retry(); } finally { if (button.isConnected) button.disabled = false; }
  });
  state.append(copy, button); container.replaceChildren(state);
}
