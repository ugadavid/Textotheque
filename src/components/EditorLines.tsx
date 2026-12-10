import { memo, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from 'react';
import { revealTextRange } from '../services/textarea-geometry';

interface Props {
  editor: RefObject<HTMLTextAreaElement>;
  content: string;
  visible: boolean;
  children: ReactNode;
}

const LineGutter = memo(function LineGutter({ editor, lines }: { editor: Props['editor']; lines: string[] }) {
  const mirror = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const area = editor.current!;
    const track = mirror.current!;
    function syncScroll() {
      track.style.transform = 'translateY(' + -area.scrollTop + 'px)';
    }
    const css = getComputedStyle(area);
    track.style.width = (area.clientWidth - parseFloat(css.paddingLeft) - parseFloat(css.paddingRight)) + 'px';
    syncScroll();
    const observer = new ResizeObserver(([entry]) => {
      track.style.width = entry.contentRect.width + 'px';
      syncScroll();
    });
    observer.observe(area);
    area.addEventListener('scroll', syncScroll);
    return () => {
      observer.disconnect();
      area.removeEventListener('scroll', syncScroll);
    };
  }, [editor]);

  return <div className="line-gutter" aria-hidden="true" style={{ '--line-digits': String(lines.length).length + 'ch' } as CSSProperties}>
    <div ref={mirror} className="line-track">
      {lines.map((line, index) => <div key={index} data-line={index + 1}>{line || '\u200b'}</div>)}
    </div>
  </div>;
});

export function EditorLines({ editor, content, visible, children }: Props) {
  const [target, setTarget] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const previous = useRef({ top: 0, left: 0, start: 0, end: 0, direction: 'none' as HTMLTextAreaElement['selectionDirection'] });
  const open = target !== null;
  const needsLines = visible || open;
  // The DOM textarea normalizes CRLF and CR to LF for its selection offsets.
  const lines = useMemo(() => needsLines ? content.split(/\r\n|\r|\n/) : [], [content, needsLines]);
  useLayoutEffect(() => window.textotheque?.onGoToLine(() => {
    if (input.current) {
      input.current.focus();
      input.current.select();
      return;
    }
    const area = editor.current;
    if (!area) return;
    previous.current = { top: area.scrollTop, left: area.scrollLeft, start: area.selectionStart,
      end: area.selectionEnd, direction: area.selectionDirection };
    setTarget('');
  }), [editor]);
  useLayoutEffect(() => { if (open) input.current?.focus(); }, [open]);

  function cancel() {
    const area = editor.current!;
    const position = previous.current;
    setTarget(null);
    area.focus({ preventScroll: true });
    area.setSelectionRange(position.start, position.end, position.direction);
    area.scrollTop = position.top;
    area.scrollLeft = position.left;
  }
  const number = Number(target);
  const valid = number >= 1 && number <= lines.length;
  return <div className="editor-body">
    {children}
    {visible && <LineGutter editor={editor} lines={lines} />}
    {open && <form className="go-to-line" onBlur={event => {
      if (!event.currentTarget.contains(event.relatedTarget)) setTarget(null);
    }} onSubmit={event => {
      event.preventDefault();
      if (!valid) return;
      let offset = 0;
      for (let i = 0; i < number - 1; i++) offset += lines[i].length + 1;
      const area = editor.current!;
      setTarget(null);
      area.focus({ preventScroll: true });
      area.setSelectionRange(offset, offset);
      revealTextRange(area, offset, 0);
    }} onKeyDown={event => {
      if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
        event.preventDefault();
        event.currentTarget.requestSubmit();
      }
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        cancel();
      }
    }}>
      <label>Aller à la ligne <input ref={input} inputMode="numeric" value={target}
        onChange={event => setTarget(event.target.value.replace(/[^0-9]/g, ''))} /></label>
      <span>1–{lines.length}</span>
      <button type="submit" className="secondary-button" disabled={!valid}>Aller</button>
    </form>}
  </div>;
}
