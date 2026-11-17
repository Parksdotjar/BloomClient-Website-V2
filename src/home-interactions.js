import { animate } from "motion";

const clamp = value => Math.max(0, Math.min(1, value));
const easeOut = value => 1 - (1 - value) ** 3;
const colors = { changelog: [145, 200, 179], tickets: [223, 187, 134], community: [219, 160, 183] };
const mix = (from, to, value) => `rgb(${from.map((c, i) => Math.round(c + (to[i] - c) * value)).join(',')})`;

/** Home-only, progressive enhancement. Native links and page navigation remain untouched. */
export function initializeHomeInteractions(doc, { animateValue = animate } = {}) {
  const section = doc.querySelector('.home-capabilities'), project = doc.querySelector('.home-project');
  if (!section || !project || section.classList.contains('is-enhanced')) return () => {};
  const win = doc.defaultView, reduced = win.matchMedia?.('(prefers-reduced-motion: reduce)');
  const narrow = win.matchMedia?.('(max-width:800px)');
  const cleanups = [], jobs = new Map(), letterGroups = [];
  const listen = (target, event, handler) => { target.addEventListener(event, handler); cleanups.push(() => target.removeEventListener(event, handler)); };
  const cancel = key => { const job = jobs.get(key); if (job) { jobs.delete(key); job.play?.stop(); } };
  const tween = (key, from, to, draw, duration = .48, ease = [.65, 0, .35, 1]) => {
    cancel(key);
    if (reduced?.matches || from === to) { draw(to); return; }
    const job = {}; jobs.set(key, job);
    job.play = animateValue(from, to, { duration, ease, onUpdate: value => { if (jobs.get(key) === job) draw(value); }, onComplete: () => { if (jobs.get(key) === job) { draw(to); jobs.delete(key); } } });
  };
  function lettering(title, base, ink) {
    const original = title.textContent, visual = doc.createElement('span');
    visual.setAttribute('aria-hidden', 'true');
    const accessible = doc.createElement('span'); accessible.className = 'sr-only'; accessible.textContent = original;
    const letters = [];
    for (const word of original.split(/(\s+)/)) {
      if (/^\s+$/.test(word)) { visual.append(doc.createTextNode(word)); continue; }
      const span = doc.createElement('span'); span.className = 'home-letter-word';
      for (const char of word) { const letter = doc.createElement('span'); letter.className = 'home-letter'; letter.textContent = char; span.append(letter); letters.push(letter); }
      visual.append(span);
    }
    title.replaceChildren(accessible, visual);
    const group = { letters, values: letters.map(() => 0), active: false, title, original };
    const paint = (letter, value) => { letter.style.fontWeight = String(base + (760 - base) * value); letter.style.color = mix([238, 238, 237], ink, value * .8); };
    group.measure = () => {
      letters.forEach(letter => { letter.style.width = ''; letter.style.fontWeight = String(base); });
      const widths = letters.map(letter => letter.getBoundingClientRect().width);
      letters.forEach((letter, i) => { if (widths[i]) letter.style.width = `${widths[i]}px`; paint(letter, group.values[i]); });
    };
    group.set = (active, immediate = false) => {
      if (group.active === active && !immediate) return;
      group.active = active; const from = [...group.values], to = active ? 1 : 0;
      const draw = progress => letters.forEach((letter, i) => {
        // One left-to-right sweep. Each letter starts fast and settles softly.
        const delay = active ? i / Math.max(1, letters.length - 1) * .32 : 0;
        const amount = easeOut(clamp((progress - delay) / (1 - delay)));
        group.values[i] = from[i] + (to - from[i]) * amount; paint(letter, group.values[i]);
      });
      if (immediate) { cancel(group); draw(1); } else tween(group, 0, 1, draw, active ? .58 : .32, 'linear');
    };
    letterGroups.push(group); return group;
  }

  const rows = [...section.querySelectorAll('.product-details-list article')];
  const list = section.querySelector('.product-details-list');
  let active = 0, rowValues = rows.map((_, i) => i ? 0 : 1), closed = [], extra = 0;
  const controls = rows.map((row, index) => {
    const heading = row.querySelector('h3'), content = row.querySelector('p');
    const button = doc.createElement('button'); button.type = 'button'; button.className = 'capability-toggle';
    button.textContent = heading.textContent; button.setAttribute('aria-label', heading.textContent); heading.replaceChildren(button);
    content.id = `capability-description-${index + 1}`; button.setAttribute('aria-controls', content.id);
    const pressure = lettering(button, 550, [155, 196, 228]);
    listen(button, 'click', () => select(index));
    listen(button, 'focus', () => { if (button.matches(':focus-visible')) select(index); });
    return { row, heading, content, button, pressure };
  });
  section.classList.add('is-enhanced');
  function paintRows() {
    controls.forEach(({ row, content }, i) => {
      row.style.height = `${closed[i] + extra * rowValues[i]}px`;
      row.style.backgroundColor = mix([12, 12, 12], [18, 26, 32], rowValues[i] * .7);
      content.style.opacity = String(clamp((rowValues[i] - .15) / .65));
    });
  }
  function select(index, immediate = false) {
    if (index === active && !immediate) return;
    active = index;
    const from = [...rowValues];
    controls.forEach(({ button, content, pressure }, i) => {
      button.setAttribute('aria-expanded', String(i === index)); content.hidden = i !== index;
      pressure.set(i === index, immediate);
    });
    const draw = value => { rowValues = from.map((v, i) => v + ((i === index ? 1 : 0) - v) * value); paintRows(); };
    if (immediate) { cancel(list); draw(1); } else tween(list, 0, 1, draw);
  }
  function measureRows() {
    controls.forEach(({ content }) => { content.hidden = false; });
    closed = controls.map(({ button }) => Math.ceil(button.getBoundingClientRect().height) + 1);
    extra = Math.max(72, ...controls.map(({ content }) => content.scrollHeight + 32));
    controls.forEach(({ content }, i) => { content.style.top = `${closed[i]}px`; });
    select(active, true);
  }
  let pointer = null;
  // Moving row boundaries must not activate a neighbor under a stationary cursor.
  listen(list, 'pointermove', event => {
    if (event.pointerType === 'touch' || (pointer?.x === event.clientX && pointer?.y === event.clientY)) return;
    pointer = { x: event.clientX, y: event.clientY };
    const row = event.target.closest('article'), index = rows.indexOf(row);
    if (index >= 0 && !(list.contains(doc.activeElement) && doc.activeElement.matches(':focus-visible'))) select(index);
  });
  listen(list, 'pointerleave', () => { pointer = null; });

  const inner = project.querySelector('.project-links-inner'), links = [...project.querySelectorAll('nav a')];
  let selected = -1, partition = 0, amounts = links.map(() => 0), hovering = -1, focused = -1;
  const resourceLetters = links.map(link => lettering(link.querySelector('.resource-title'), 450, colors[link.dataset.resource]));
  project.classList.add('is-enhanced');
  function paintProject() {
    const width = inner.clientWidth;
    // The header keeps a readable minimum width; narrow screens keep their stacked layout.
    const start = width * .4, end = Math.max(240, width * .31);
    inner.style.gridTemplateColumns = narrow?.matches ? '' : `${start + (Math.min(start, end) - start) * partition}px minmax(0, 1fr)`;
    links.forEach((link, i) => {
      const amount = amounts[i], color = colors[link.dataset.resource];
      link.style.backgroundColor = mix([12, 12, 12], color, amount * .045);
      const small = link.querySelector('small'), detail = link.querySelector('.resource-details');
      small.style.opacity = String(1 - amount);
      detail.style.opacity = String(clamp((amount - .2) / .65));
      detail.style.transform = `translateX(${12 * (1 - amount)}px)`;
      const icon = link.querySelector('svg'); if (icon) icon.style.color = mix([238, 238, 237], color, amount);
    });
  }
  function choose(index, immediate = false) {
    if (selected === index && !immediate) return;
    selected = index;
    const before = [...amounts], start = partition, to = index < 0 ? 0 : 1;
    links.forEach((link, i) => {
      link.dataset.resourceActive = String(i === index);
      link.querySelector('.resource-details').setAttribute('aria-hidden', String(i !== index));
      resourceLetters[i].set(i === index, immediate);
    });
    const draw = value => { partition = start + (to - start) * value; amounts = before.map((v, i) => v + ((i === index ? 1 : 0) - v) * value); paintProject(); };
    if (immediate) { cancel(inner); draw(1); } else tween(inner, 0, 1, draw, index < 0 ? .38 : .5);
  }
  links.forEach((link, index) => {
    listen(link, 'pointerenter', event => { if (event.pointerType !== 'touch') { hovering = index; choose(focused >= 0 ? focused : hovering); } });
    listen(link, 'pointerleave', () => { hovering = -1; choose(focused); });
    listen(link, 'focus', () => { if (link.matches(':focus-visible')) { focused = index; choose(index); } });
    listen(link, 'blur', () => { focused = -1; choose(hovering); });
    // Never intercept clicks: touch, modifiers, downloads and page transitions stay native.
  });
  let lastWidth = 0;
  const measure = () => { letterGroups.forEach(group => group.measure()); measureRows(); choose(selected, true); };
  const observer = win.ResizeObserver && new win.ResizeObserver(() => {
    const width = section.clientWidth; if (width === lastWidth) return; lastWidth = width; measure();
  });
  observer?.observe(section);
  let disposed = false;
  doc.fonts?.ready.then(() => { if (!disposed) measure(); });
  if (reduced) listen(reduced, 'change', () => { select(active, true); choose(selected, true); });
  listen(win, 'pagehide', () => { for (const key of jobs.keys()) cancel(key); });
  listen(win, 'pageshow', () => { if (!disposed) { hovering = focused = -1; measure(); choose(-1, true); } });
  measure();
  return () => { disposed = true; observer?.disconnect(); cleanups.forEach(fn => fn()); for (const key of jobs.keys()) cancel(key); };
}

if (typeof document !== 'undefined') initializeHomeInteractions(document);
