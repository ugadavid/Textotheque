import { useLayoutEffect, useRef, useState } from 'react';
import type { DiagnosticView } from '../types/diagnostic';

const api = () => window.textotheque;

export default function DiagnosticDialog({ blocked }: { blocked: boolean }) {
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => api()?.onDiagnostic?.(() => {
    if (blocked || document.querySelector('.go-to-line,.help-dialog:not(.diagnostic)')) return;
    if (dialog.current) dialog.current.querySelector<HTMLElement>('.diagnostic-body textarea, .diagnostic-body button')?.focus();
    else setOpen(true);
  }), [blocked]);
  useLayoutEffect(() => {
    if (!open) return;
    const element = dialog.current!;
    const previous = document.activeElement;
    element.showModal();
    void api().diagnosticModal(true).catch(() => {});
    return () => {
      element.close();
      void api().diagnosticModal(false).catch(() => {});
      if (previous instanceof HTMLElement && previous.isConnected && previous !== document.body) {
        previous.focus({preventScroll:true});
      } else document.querySelector<HTMLElement>('.content-editor')?.focus({preventScroll:true});
    };
  }, [open]);
  useLayoutEffect(() => { if (blocked) setOpen(false); }, [blocked]);
  if (!open) return null;
  return <dialog ref={dialog} aria-labelledby="diagnostic-title" className="help-dialog diagnostic"
    onKeyDown={event => event.stopPropagation()}>
    <DiagnosticBody close={() => setOpen(false)} />
  </dialog>;
}

function DiagnosticBody({ close }: { close: () => void }) {
  const [view, setView] = useState<DiagnosticView>();
  const [screen, setScreen] = useState<'home' | 'journal' | 'report'>('home');
  const [expected, setExpected] = useState('');
  const [actual, setActual] = useState('');
  const [include, setInclude] = useState(true);
  const [message, setMessage] = useState('');
  const copied = useRef(false);
  const section = useRef<HTMLDivElement>(null);
  const request = useRef(0);

  async function load(next: typeof screen) {
    copied.current = false;
    const cutoff = next === 'report' ? Date.now() : undefined;
    const id = ++request.current;
    setMessage('');
    try {
      const result = await api().diagnosticView(cutoff);
      if (id !== request.current) return;
      setView(result);
      setScreen(next);
    } catch { setMessage('Journal indisponible.'); }
  }
  useLayoutEffect(() => { void load('home'); }, []);
  useLayoutEffect(() => {
    const element = section.current!.closest('dialog')!;
    const cancel = (event: Event) => {
      event.preventDefault();
      if (screen === 'report' && !copied.current) api().diagnosticEvent('cancel-report');
      close();
    };
    element.addEventListener('cancel', cancel);
    return () => element.removeEventListener('cancel', cancel);
  }, [screen, close]);
  useLayoutEffect(() => {
    section.current?.querySelector<HTMLElement>('textarea,button')?.focus();
  }, [screen]);

  async function copy(text: string) {
    setMessage('');
    try {
      await navigator.clipboard.writeText(text);
      if (screen === 'report') copied.current = true;
      setMessage('Copie effectuée.');
    } catch { setMessage('Copie impossible. Sélectionnez le texte et utilisez Ctrl+C.'); }
  }
  const events = view?.events ?? [];
  const operations = new Map<string, typeof events>();
  if (screen === 'journal') {
    for (const event of events) {
      const group = operations.get(event.operation);
      if (group) group.push(event);
      else operations.set(event.operation, [event]);
    }
  }
  const preview = screen !== 'report' ? '' : ['Textothèque ' + __APP_VERSION__, 'Résultat attendu : ' + expected, 'Résultat constaté : ' + actual,
    ...(include && events.length ? ['Journal technique', ...events.map(event => JSON.stringify(event))] : [])].join('\n');
  return <>
    <header><h1 id="diagnostic-title">Diagnostic</h1>
      <button className="secondary-button" aria-label="Fermer le diagnostic" onClick={() => {
        if (screen === 'report' && !copied.current) api().diagnosticEvent('cancel-report');
        close();
      }}>×</button></header>
    <div className="diagnostic-body" ref={section}>
      {view?.degraded && <p role="alert">Journal en mode dégradé. Les nouvelles traces restent en mémoire et seront perdues à la fermeture.</p>}
      {screen === 'home' && <>
        <button className="secondary-button" onClick={async () => {
          if (!await api().diagnosticFolder().catch(() => false)) setMessage('Dossier inaccessible. Vous pouvez copier son chemin.');
        }}>Ouvrir le dossier des logs</button>
        <div className="diagnostic-path"><code>{view?.directory}</code>
          <button className="secondary-button" disabled={!view} onClick={() => view && copy(view.directory)}>Copier le chemin</button></div>
        <button className="secondary-button" onClick={() => load('journal')}>Consulter le journal technique</button>
        <button className="primary-button" onClick={() => load('report')}>Quelque chose n’a pas fonctionné</button>
        <small>Décrivez le problème et vérifiez les deux minutes de traces précédant votre clic avant de copier.</small>
      </>}
      {screen === 'journal' && <>
        <button className="secondary-button" onClick={() => load('home')}>Retour</button>
        <h2>Journal technique · heure locale</h2>
        {!events.length && <p>Aucune trace disponible.</p>}
        {Array.from(operations.values(), ([event, ...steps]) => <details key={event.operation}>
          <summary data-result={event.result}><time>{new Date(event.utc).toLocaleString('fr-FR')}</time> · {event.severity} · {event.component} · {event.action} · {event.step} · <strong>{event.result}</strong></summary>
          <p>{event.observed}</p>
          {steps.length > 0 && <p>{[...new Set([...steps.reverse(), event].map(item => item.step))].join(' → ')}</p>}
          <pre>{JSON.stringify(event, null, 2)}</pre>
          <button className="secondary-button" onClick={() => copy(JSON.stringify(event, null, 2))}>Copier le détail</button>
        </details>)}
      </>}
      {screen === 'report' && <>
        <h2>Quelque chose n’a pas fonctionné</h2>
        <label>Résultat attendu<textarea rows={2} value={expected} onChange={event => { copied.current = false; setMessage(''); setExpected(event.target.value); }} /></label>
        <label>Résultat constaté<textarea rows={2} value={actual} onChange={event => { copied.current = false; setMessage(''); setActual(event.target.value); }} /></label>
        {events.length ? <label><input type="checkbox" checked={include} onChange={event => { copied.current = false; setMessage(''); setInclude(event.target.checked); }} /> Inclure les traces des deux minutes précédant le clic ({events.length})</label>
          : <small>Aucune trace dans les deux minutes précédant le clic.</small>}
        <label>Aperçu de la copie<textarea readOnly rows={5} value={preview} /></label>
        <div className="diagnostic-actions">
          <button className="secondary-button" onClick={() => {
            if (!copied.current) api().diagnosticEvent('cancel-report');
            setExpected(''); setActual(''); setInclude(true); setScreen('home'); setMessage('');
          }}>Annuler</button>
          <button className="primary-button" onClick={() => copy(preview)}>Copier</button>
        </div>
      </>}
    </div>
    <footer><span role="status">{message}</span>Copie locale uniquement · aucun envoi à My Tickets</footer>
  </>;
}
