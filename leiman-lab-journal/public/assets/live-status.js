const label = document.querySelector('[data-live-status]');
if (label) {
  async function update() {
    try {
      const response = await fetch('/api/live/state', { signal: AbortSignal.timeout(5_000) });
      if (!response.ok) return;
      const { id } = await response.json();
      label.classList.toggle('is-live', Boolean(id));
      label.textContent = document.documentElement.lang === 'en'
        ? (id ? 'Live now' : 'Off air')
        : (id ? 'В эфире' : 'Вне эфира');
    } catch { /* The link remains available during a connection failure. */ }
  }
  update();
  setInterval(() => { if (!document.hidden) update(); }, 20_000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) update(); });
}
