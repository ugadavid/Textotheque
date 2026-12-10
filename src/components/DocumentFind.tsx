import { useImperativeHandle, useLayoutEffect, useMemo, useRef, useState, type RefObject } from 'react';

export interface DocumentFindHandle {
  open(): void;
  close(): boolean;
  step(direction: number): boolean;
}

// Keep offsets in the original UTF-16 text, including after characters such as ß.
function fold(text: string): string {
  const lower = text.toLowerCase();
  const upper = lower.toUpperCase();
  if (lower.length === text.length && upper.length === text.length) return upper;
  return Array.from(text, char => {
    const lowerChar = char.toLowerCase();
    if (lowerChar.length !== char.length) return char;
    const folded = lowerChar.toUpperCase();
    return folded.length === char.length ? folded : lowerChar;
  }).join('');
}

function occurrences(content: string, query: string): number[] {
  const offsets: number[] = [];
  if (!query) return offsets;
  const haystack = fold(content);
  const needle = fold(query);
  for (let at = haystack.indexOf(needle); at !== -1; at = haystack.indexOf(needle, at + needle.length)) {
    offsets.push(at);
  }
  return offsets;
}

// A textarea does not expose rectangles for its text. Measure the same wrapped
// text offscreen, then scroll the real control only when the match is clipped.
function revealMatch(area: HTMLTextAreaElement, offset: number, length: number) {
  if (area.scrollHeight <= area.clientHeight) return;
  const mirror = document.createElement('div');
  const css = getComputedStyle(area);
  Object.assign(mirror.style, {
    position: 'fixed', visibility: 'hidden', pointerEvents: 'none', top: '0', left: '0',
    boxSizing: 'border-box', width: area.clientWidth + 'px', padding: css.padding,
    font: css.font, lineHeight: css.lineHeight, letterSpacing: css.letterSpacing,
    whiteSpace: css.whiteSpace, overflowWrap: css.overflowWrap, tabSize: css.tabSize,
    direction: css.direction,
  });
  const text = document.createTextNode(area.value);
  mirror.append(text);
  document.body.append(mirror);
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

interface Props {
  handle: RefObject<DocumentFindHandle>;
  editor: RefObject<HTMLTextAreaElement>;
  content: string;
}

export default function DocumentFind({ handle, editor, content }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState<string | null>(null);
  const [anchor, setAnchor] = useState(0);
  const matches = useMemo(() => occurrences(content, query ?? ''), [content, query]);
  const index = Math.max(0, matches.findIndex(offset => offset >= anchor));
  const offset = matches[index];

  function close() {
    if (query === null) return false;
    setQuery(null);
    editor.current?.focus({ preventScroll: true });
    return true;
  }

  useImperativeHandle(handle, () => ({
    open() {
      const area = editor.current;
      if (!area) return;
      if (query !== null) {
        input.current?.focus();
        input.current?.select();
        return;
      }
      const start = area.selectionStart;
      const end = area.selectionEnd;
      const selection = end - start <= 120 ? area.value.slice(start, end) : '';
      setAnchor(start);
      setQuery(selection.includes('\n') ? '' : selection);
    },
    close,
    step,
  }));

  const open = query !== null;
  useLayoutEffect(() => {
    if (open) {
      input.current?.focus();
      input.current?.select();
    }
  }, [open]);

  useLayoutEffect(() => {
    const area = editor.current;
    if (!area || offset === undefined || !query) return;
    area.setSelectionRange(offset, offset + query.length);
    revealMatch(area, offset, query.length);
  }, [editor, offset, query]);

  function step(direction: number) {
    if (query === null) return false;
    if (matches.length && editor.current) {
      const next = matches[(index + direction + matches.length) % matches.length];
      editor.current.focus({ preventScroll: true });
      editor.current.setSelectionRange(next, next + query.length);
      setAnchor(next);
    }
    return true;
  }

  if (!open) return null;
  return <div className="document-find" role="search" aria-label="Recherche dans le document">
    <input ref={input} value={query} aria-label="Rechercher dans le document"
      placeholder="Rechercher dans ce document…" onChange={event => {
        setAnchor(editor.current?.selectionStart ?? 0);
        setQuery(event.target.value);
      }} onKeyDown={event => {
        if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
          event.preventDefault();
          step(event.shiftKey ? -1 : 1);
        }
      }} />
    <output>{matches.length ? index + 1 : 0} / {matches.length}</output>
    <button type="button" disabled={!matches.length} onClick={() => step(-1)} aria-label="Occurrence précédente" title="Occurrence précédente">↑</button>
    <button type="button" disabled={!matches.length} onClick={() => step(1)} aria-label="Occurrence suivante" title="Occurrence suivante">↓</button>
    <button type="button" onClick={close} aria-label="Fermer la recherche locale" title="Fermer (Échap)">×</button>
  </div>;
}
