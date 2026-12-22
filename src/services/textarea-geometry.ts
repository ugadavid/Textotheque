export function createTextareaMirror(area: HTMLTextAreaElement, value: string) {
  const mirror = document.createElement('div');
  const css = getComputedStyle(area);
  Object.assign(mirror.style, {
    position: 'fixed', visibility: 'hidden', pointerEvents: 'none', top: '0', left: '0',
    boxSizing: 'border-box', width: area.clientWidth + 'px', padding: css.padding,
    font: css.font, lineHeight: css.lineHeight, letterSpacing: css.letterSpacing,
    whiteSpace: css.whiteSpace, overflowWrap: css.overflowWrap, tabSize: css.tabSize,
    direction: css.direction,
  });
  const text = document.createTextNode(value);
  mirror.append(text);
  document.body.append(mirror);
  return { mirror, text };
}

// A textarea does not expose rectangles for its text. Measure the same wrapped
// text offscreen, then scroll the real control only when the match is clipped.
export function revealTextRange(area: HTMLTextAreaElement, offset: number, length: number) {
  if (area.scrollHeight <= area.clientHeight) return;
  const { mirror, text } = createTextareaMirror(area, area.value + (offset === area.value.length ? '\u200b' : ''));
  try {
    const range = document.createRange();
    range.setStart(text, offset);
    range.setEnd(text, offset + length);
    const rect = range.getBoundingClientRect();
    const top = rect.top - mirror.getBoundingClientRect().top;
    const bottom = top + rect.height;
    if (top < area.scrollTop || bottom > area.scrollTop + area.clientHeight) {
      area.scrollTop = Math.max(0, top - area.clientHeight / 3);
    }
  } finally {
    mirror.remove();
  }
}
