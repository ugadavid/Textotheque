const key = 'textotheque:substitutions-panel:v1';
type Box = { left: number; top: number; width: number; height: number };
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const minWidth = 720;
const minHeight = 480;

function load(): Box | null {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return null;
    const { left, top, width, height } = JSON.parse(raw);
    if ([left, top, width, height].every(Number.isFinite) && width > 0 && height > 0) {
      return { left, top, width, height };
    }
  } catch { window.textotheque.diagnosticEvent('preferences'); }
  return null;
}

function persist(box: Box | null) {
  try {
    const raw = box && JSON.stringify(box);
    if (raw === null) localStorage.removeItem(key);
    else localStorage.setItem(key, raw);
    if (localStorage.getItem(key) !== raw) throw Error();
  } catch { window.textotheque.diagnosticEvent('preferences'); }
}

// Keep the requested geometry independent of temporary viewport constraints.
export function attachSubstitutionPanel(panel: HTMLDialogElement) {
  let preferred = load();
  const controller = new AbortController();
  const options = { signal: controller.signal };
  const header = panel.querySelector('header')!;
  let gesture: { target: HTMLElement; id: number; x: number; y: number; edge: string; box: DOMRect } | undefined;

  function display(box: Box | null) {
    if (!box) {
      panel.removeAttribute('style');
      return;
    }
    const width = clamp(box.width, minWidth, innerWidth);
    const height = clamp(box.height, minHeight, innerHeight);
    const left = clamp(box.left, 0, innerWidth - width);
    const top = clamp(box.top, 0, innerHeight - height);
    Object.assign(panel.style, {
      margin: '0', inset: 'auto', left: left+'px', top: top+'px', width: width+'px', height: height+'px',
    });
    panel.style.setProperty('--model-growth', Math.max(0, height-640)/2+'px');
  }

  function interrupt() {
    if (!gesture) return;
    const { target, id } = gesture;
    gesture = undefined;
    if (target.hasPointerCapture(id)) target.releasePointerCapture(id);
    display(preferred);
  }

  function move(event: PointerEvent) {
    if (!gesture || event.pointerId !== gesture.id) return;
    const { box, edge, x, y } = gesture;
    const dx = event.clientX-x, dy = event.clientY-y;
    if (!edge) {
      display({ left: box.left+dx, top: box.top+dy, width: box.width, height: box.height });
      return;
    }
    const left = edge.includes('w') ? clamp(box.left+dx, 0, Math.max(0,box.right-minWidth)) : box.left;
    const top = edge.includes('n') ? clamp(box.top+dy, 0, Math.max(0,box.bottom-minHeight)) : box.top;
    const right = edge.includes('e') ? clamp(box.right+dx, box.left+minWidth, innerWidth) : box.right;
    const bottom = edge.includes('s') ? clamp(box.bottom+dy, box.top+minHeight, innerHeight) : box.bottom;
    display({left, top, width:right-left, height:bottom-top});
  }

  panel.addEventListener('pointerdown', event => {
    if (gesture || event.button !== 0 || !event.isPrimary || !(event.target instanceof Element)) return;
    const target = event.target.closest<HTMLElement>('header, [data-edge]');
    if (!target || event.target.closest('button')) return;
    event.preventDefault();
    target.setPointerCapture(event.pointerId);
    gesture = {target, id:event.pointerId, x:event.clientX, y:event.clientY,
      edge:target.dataset.edge ?? '', box:panel.getBoundingClientRect()};
  }, options);
  panel.addEventListener('pointermove', move, options);
  panel.addEventListener('pointerup', event => {
    if (!gesture || gesture.id !== event.pointerId) return;
    const {box} = gesture;
    move(event);
    gesture = undefined;
    const {left,top,width,height} = panel.getBoundingClientRect();
    if (left === box.left && top === box.top && width === box.width && height === box.height) {
      display(preferred);
      return;
    }
    preferred = {left,top,width,height};
    persist(preferred);
  }, options);
  for (const name of ['pointercancel','lostpointercapture'] as const) {
    panel.addEventListener(name, event => {
      if (event.pointerId === gesture?.id) interrupt();
    }, options);
  }
  header.addEventListener('dblclick', event => {
    if (event.target instanceof Element && event.target.closest('button')) return;
    interrupt();
    preferred = null;
    display(null);
    persist(null);
  }, options);
  window.addEventListener('blur', interrupt, options);
  window.addEventListener('resize', () => { interrupt(); display(preferred); }, options);
  display(preferred);
  return () => { controller.abort(); interrupt(); };
}
