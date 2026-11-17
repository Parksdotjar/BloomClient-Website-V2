export function initializeReleaseProgress(timeline, rail) {
  const track = rail.querySelector('[data-progress-track]'), fill = rail.querySelector('[data-progress-fill]'), list = rail.querySelector('ol');
  let releases = [], points = [], frame = 0, suspended = false, layoutNeeded = true;
  const observer = new ResizeObserver(() => schedule(true));
  function update() {
    frame = 0;
    if (suspended || document.documentElement.dataset.bloomNavigation || !releases.length) return;
    if (layoutNeeded) {
      const base = timeline.getBoundingClientRect().top;
      points = releases.map(article => { const heading = article.querySelector('h2').getBoundingClientRect(); return heading.top - base + heading.height / 2; });
      [...list.children].forEach((item, index) => { item.style.top = `${points[index]}px`; });
      track.style.top = `${points[0]}px`;
      track.style.height = `${Math.max(0, points.at(-1) - points[0])}px`;
      layoutNeeded = false;
    }
    const readingLine = innerHeight * .5 - timeline.getBoundingClientRect().top;
    const length = points.at(-1) - points[0];
    const progress = length > 0 ? Math.max(0, Math.min(1, (readingLine - points[0]) / length)) : 0;
    fill.style.transform = `scaleY(${progress})`;
    let current = -1;
    points.forEach((point, index) => { if (point <= readingLine) current = index; });
    [...list.children].forEach((item, index) => {
      item.dataset.reached = String(index <= current);
      if (index === Math.max(0, current)) item.firstElementChild.setAttribute('aria-current', 'location');
      else item.firstElementChild.removeAttribute('aria-current');
    });
  }
  function schedule(layout = false) { layoutNeeded ||= layout; if (!frame) frame = requestAnimationFrame(update); }
  window.addEventListener('scroll', () => schedule(), { passive: true });
  window.addEventListener('resize', () => schedule(true));
  window.addEventListener('pageswap', () => { suspended = true; });
  window.addEventListener('pageshow', () => { suspended = false; schedule(true); });
  document.addEventListener('bloom:navigation-settled', () => schedule(true));
  document.fonts?.ready.then(() => schedule(true));
  return {
    rebuild(all) {
      observer.disconnect(); releases = all.filter(article => !article.hidden);
      rail.hidden = !releases.length; list.replaceChildren();
      for (const article of releases) {
        const item = document.createElement('li'), link = document.createElement('a');
        link.href = '#' + encodeURIComponent(article.id); link.textContent = article.dataset.ordinal;
        link.setAttribute('aria-label', `Release ${article.dataset.ordinal} of ${all.length}: ${article.querySelector('h2').textContent}`);
        link.title = article.querySelector('h2').textContent;
        item.append(link); list.append(item); observer.observe(article);
      }
      schedule(true);
    },
    measure: () => schedule(true),
  };
}
