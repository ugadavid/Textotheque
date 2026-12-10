import { revealTextRange } from '../services/textarea-geometry';
import { useImperativeHandle, useLayoutEffect, useMemo, useState, type RefObject } from 'react';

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

interface Props {
  handle: RefObject<DocumentFindHandle>;
  editor: RefObject<HTMLTextAreaElement>;
  input: RefObject<HTMLInputElement>;
  content: string;
}

export function useDocumentFind({ handle, editor, input, content }: Props) {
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
  }, [open, input]);

  useLayoutEffect(() => {
    const area = editor.current;
    if (!area || offset === undefined || !query) return;
    area.setSelectionRange(offset, offset + query.length);
    revealTextRange(area, offset, query.length);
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

  function changeQuery(value: string) {
    setAnchor(editor.current?.selectionStart ?? 0);
    setQuery(value);
  }

  return { query, changeQuery, step, close, current: matches.length ? index + 1 : 0, total: matches.length };
}
