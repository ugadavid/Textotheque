import { webLinks, type WebLink } from '../../electron/web-url';
import { createTextareaMirror } from './textarea-geometry';

function measureLinks(area: HTMLTextAreaElement) {
  const value = area.value;
  const links = webLinks(value);
  if (!links.length) return { hit: () => undefined, dispose: () => {} };

  // Layout once per text/width. Measure only the ranges needed for this row.
  const { mirror, text } = createTextareaMirror(area, value);
  const range = document.createRange();
  const cache = new Map<WebLink, DOMRect[]>();
  function fragments(link: WebLink) {
    let rects = cache.get(link);
    if (!rects) {
      range.setStart(text, link.start);
      range.setEnd(text, link.end);
      rects = Array.from(range.getClientRects());
      cache.set(link, rects);
    }
    return rects;
  }
  function hit(x: number, y: number) {
    let low = 0, high = links.length;
    while (low < high) {
      const mid = Math.floor((low + high) / 2);
      const rects = fragments(links[mid]);
      if (rects[rects.length - 1]?.bottom <= y) low = mid + 1;
      else high = mid;
    }
    for (let i = low; i < links.length; i++) {
      const rects = fragments(links[i]);
      if (rects[0]?.top > y) break;
      if (rects.some(r => x >= r.left && x < r.right && y >= r.top && y < r.bottom)) return links[i];
    }
  }
  return { hit, dispose: () => mirror.remove() };
}

function ctrlOnly(e: MouseEvent | KeyboardEvent) {
  return e.ctrlKey && !e.shiftKey && !e.altKey && !e.metaKey;
}

export function trackWebLinks(area: HTMLTextAreaElement, report: (failed: boolean) => void) {
  let layout: ReturnType<typeof measureLinks> | undefined;
  let point: { x: number; y: number } | undefined;
  let pressed: { x: number; y: number; link: WebLink } | undefined;
  let control = false;
  let attempt = 0;
  const controller = new AbortController();
  const options = { signal: controller.signal };

  function target() {
    if (!control || !point || document.elementFromPoint(point.x, point.y) !== area ||
        document.querySelector('dialog[open], .confirm-dialog, .go-to-line')) return;
    const rect = area.getBoundingClientRect();
    const x = point.x - rect.left - area.clientLeft;
    const y = point.y - rect.top - area.clientTop;
    if (x < 0 || y < 0 || x >= area.clientWidth || y >= area.clientHeight) return;
    layout ??= measureLinks(area);
    return layout.hit(x + area.scrollLeft, y + area.scrollTop);
  }

  function refresh() {
    const link = target();
    area.style.cursor = link ? 'pointer' : '';
    if (pressed && pressed.link !== link) pressed = undefined;
    return link;
  }

  function reset() {
    control = false;
    pressed = point = undefined;
    area.style.cursor = '';
  }

  function invalidate() {
    layout?.dispose();
    layout = undefined;
    pressed = undefined;
    if (control) refresh();
  }

  function mouse(e: MouseEvent) {
    point = { x: e.clientX, y: e.clientY };
    control = ctrlOnly(e);
    if (pressed && Math.hypot(point.x - pressed.x, point.y - pressed.y) > 4) pressed = undefined;
    return refresh();
  }

  area.addEventListener('mousemove', mouse, options);
  area.addEventListener('mouseleave', reset, options);
  area.addEventListener('blur', reset, options);
  window.addEventListener('blur', reset, options);
  for (const type of ['keydown', 'keyup'] as const) {
    window.addEventListener(type, event => {
      control = ctrlOnly(event);
      if (event.key !== 'Control' || !control) pressed = undefined;
      refresh();
    }, options);
  }
  area.addEventListener('scroll', () => { pressed = undefined; refresh(); }, options);
  area.addEventListener('mousedown', event => {
    pressed = undefined;
    if (!event.isTrusted || event.button !== 0) return;
    const link = mouse(event);
    if (!link) return;
    event.preventDefault();
    pressed = { x: event.clientX, y: event.clientY, link };
  }, options);
  area.addEventListener('mouseup', event => {
    if (pressed && (event.button !== 0 || !ctrlOnly(event) || mouse(event) !== pressed?.link)) pressed = undefined;
  }, options);
  area.addEventListener('click', event => {
    const link = mouse(event);
    const start = pressed;
    pressed = undefined;
    if (!event.isTrusted || event.button !== 0 || !start || start.link !== link) return;
    event.preventDefault();
    const request = ++attempt;
    void window.textotheque.openWebUrl(link.destination).catch(() => false).then(ok => {
      if (!controller.signal.aborted && request === attempt) report(!ok);
    });
  }, options);

  const observer = new ResizeObserver(invalidate);
  observer.observe(area);
  return {
    invalidate,
    dispose() {
      controller.abort();
      observer.disconnect();
      layout?.dispose();
      reset();
    },
  };
}
