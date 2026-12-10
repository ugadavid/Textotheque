import { useEffect, useLayoutEffect, useReducer, useRef, useState, type PointerEvent } from 'react';
import { calculatorInput, currentEntry, displayExpression, initialCalculator } from '../services/calculator-state';
import { boundPanel, type PanelPosition } from '../services/panel-position';

const positionKey = 'textotheque:calculator:v1';
const keys = ['C', 'CE', '⌫', '÷', '(', ')', '√', '×', '7', '8', '9', '−',
  '4', '5', '6', '+', '1', '2', '3', '%', '0', ',', '='];
const labels: Record<string, string> = { C: 'Tout effacer, historique compris', CE: 'Effacer l’entrée',
  '⌫': 'Effacer le dernier caractère', '√': 'Racine carrée', '=': 'Calculer' };
const keyboard: Record<string, string> = { '-': '−', '*': '×', '/': '÷', '.': ',', Enter: '=', Backspace: '⌫', Delete: 'CE' };

function loadPosition(): PanelPosition | null {
  try {
    const value = JSON.parse(localStorage.getItem(positionKey) ?? 'null');
    if (Number.isFinite(value?.x) && Number.isFinite(value?.y)) return { x: value.x, y: value.y };
  } catch { /* La position par défaut reste disponible. */ }
  return null;
}

interface Props {
  blocked: boolean;
  editable: boolean;
  onInsert: (text: string) => boolean;
}

export default function Calculator({ blocked, editable, onInsert }: Props) {
  const [open, setOpen] = useState(false);
  const [state, press] = useReducer(calculatorInput, initialCalculator);
  const [position, setPosition] = useState(loadPosition);
  const panel = useRef<HTMLElement>(null);
  const history = useRef<HTMLOListElement>(null);
  const previous = useRef<HTMLElement | null>(null);
  const drag = useRef<(PanelPosition & { id: number }) | null>(null);
  const visible = open && !blocked;
  const expressionLabel = displayExpression(state.expression);

  useEffect(() => window.textotheque?.onOpenCalculator?.(() => {
    if (blocked) return;
    if (document.activeElement instanceof HTMLElement && !panel.current?.contains(document.activeElement)) {
      previous.current = document.activeElement;
    }
    setOpen(true);
    panel.current?.focus({ preventScroll: true });
  }), [blocked]);

  useLayoutEffect(() => {
    if (!visible || !panel.current) return;
    const element = panel.current;
    element.focus({ preventScroll: true });
    function fit() {
      setPosition(old => {
        if (!old) return old;
        const next = boundPanel(old, element);
        return next.x === old.x && next.y === old.y ? old : next;
      });
    }
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(element);
    window.addEventListener('resize', fit);
    return () => { observer.disconnect(); window.removeEventListener('resize', fit); };
  }, [visible]);

  useLayoutEffect(() => {
    if (history.current) history.current.scrollTop = history.current.scrollHeight;
  }, [state.history, visible]);

  function close() {
    setOpen(false);
    const target = previous.current;
    if (target?.isConnected && target !== document.body) target.focus({ preventScroll: true });
    else document.querySelector<HTMLElement>('.content-editor')?.focus({ preventScroll: true });
  }
  function move(event: PointerEvent<HTMLElement>) {
    if (event.pointerId !== drag.current?.id || !panel.current) return;
    const next = boundPanel({ x: event.clientX - drag.current.x, y: event.clientY - drag.current.y }, panel.current);
    setPosition(next);
    if (event.type === 'pointerup') {
      drag.current = null;
      try { localStorage.setItem(positionKey, JSON.stringify(next)); } catch { /* Profil en lecture seule. */ }
    }
  }

  if (!visible) return null;
  return <aside ref={panel} className="calculator" tabIndex={-1} aria-label="Calculatrice"
    style={position ? { left: position.x, top: position.y, right: 'auto' } : undefined}
    onKeyDown={event => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.nativeEvent.isComposing) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        close();
        return;
      }
      if (event.key === 'Enter' && event.target instanceof Element && event.target.closest('button:not(.calc-key)')) return;
      const key = keyboard[event.key] ?? event.key;
      if (keys.includes(key)) {
        event.preventDefault();
        event.stopPropagation();
        press(key);
      }
    }}>
    <header onPointerDown={event => {
      if (event.button !== 0 || !event.isPrimary || (event.target as Element).closest('button')) return;
      event.preventDefault();
      const bounds = panel.current!.getBoundingClientRect();
      drag.current = { x: event.clientX - bounds.left, y: event.clientY - bounds.top, id: event.pointerId };
      event.currentTarget.setPointerCapture(event.pointerId);
      panel.current!.focus({ preventScroll: true });
    }} onPointerMove={move} onPointerUp={move} onLostPointerCapture={() => { drag.current = null; }}>
      <strong>Calculatrice</strong>
      <button type="button" aria-label="Fermer la calculatrice" onClick={close}>×</button>
    </header>
    <div className="calc-screen">
      <div className="calc-expression" title={expressionLabel}>{expressionLabel}</div>
      <output className={state.error ? 'calc-error' : ''}>{state.error ?? state.result ?? currentEntry(state.expression)}</output>
    </div>
    <div className="calc-keys">{keys.map(key =>
      <button type="button" key={key} className={'calc-key ' + (key === '=' ? 'calc-equals' : /^[0-9,]$/.test(key) ? 'calc-digit' : '')}
        title={labels[key]} onClick={() => press(key)}>{key}</button>)}</div>
    <section className="calc-history"><h2>Historique</h2>
      {state.history.length ? <ol ref={history}>{state.history.map((line, i) => <li key={i}>{line}</li>)}</ol>
        : <small>Aucun calcul validé</small>}
    </section>
    <footer>
      <button type="button" disabled={!editable || state.result === null} onClick={() => state.result !== null && onInsert(state.result)}>Insérer le résultat</button>
      <button type="button" disabled={!editable || !state.history.length} onClick={() => onInsert(state.history.join('\n'))}>Insérer le déroulé</button>
    </footer>
  </aside>;
}
