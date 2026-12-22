import { attachSubstitutionPanel } from '../services/substitution-panel';
import { useLayoutEffect, useRef, useState } from 'react';
import { expand, positions, ruleErrors, validSettings, type Rule, type Settings } from '../../electron/substitutions';
import './substitutions.css';

export function useSubstitutions() {
  const [loaded, setLoaded] = useState<{ settings: Settings; id?: string }>();
  const [unreadable, setUnreadable] = useState(false);
  useLayoutEffect(() => {
    let current = true;
    window.textotheque?.readSubstitutions?.().then(settings => {
      if (!validSettings(settings)) throw Error();
      if (current) setLoaded({settings});
    }).catch(() => { if (current) setUnreadable(true); });
    return () => { current = false; };
  }, []);
  useLayoutEffect(() => {
    if (loaded?.id) window.textotheque.substitutionResult('active',loaded.id);
  },[loaded]);
  return {active: loaded?.settings, setLoaded, unreadable};
}

interface Props { state: ReturnType<typeof useSubstitutions>; title?: string; blocked: boolean }

export function SubstitutionDialog({state, title, blocked}: Props) {
  const [open,setOpen] = useState(false);
  const [dismissed,setDismissed] = useState(false);
  useLayoutEffect(() => window.textotheque?.onSubstitutions?.(() => {
    if (!blocked && !document.querySelector('dialog[open], .go-to-line')) setOpen(true);
  }),[blocked]);
  if (open && (state.active || state.unreadable)) return <Panel title={title} state={state} close={() => setOpen(false)} />;
  if (state.unreadable && !dismissed) return <button className="substitution-warning" onClick={() => setDismissed(true)}>
    Réglages des substitutions illisibles. Moteur suspendu. ×</button>;
  return null;
}

function Panel({title,state,close}: Omit<Props,'blocked'> & {close: () => void}) {
  const [draft,setDraft] = useState(state.active);
  const [index,select] = useState(() => Math.max(0,draft?.rules.findIndex(r => r.trigger === '---') ?? 0));
  const [saving,setSaving] = useState(false);
  const [error,setError] = useState('');
  const dialog = useRef<HTMLDialogElement>(null);
  const model = useRef<HTMLTextAreaElement>(null);
  const trigger = useRef<HTMLInputElement>(null);
  const api = window.textotheque;
  useLayoutEffect(() => {
    const element = dialog.current!;
    const previous = document.activeElement;
    const field = previous instanceof HTMLTextAreaElement || previous instanceof HTMLInputElement ? previous : null;
    const range = field && field.selectionStart !== null ?
      [field.selectionStart,field.selectionEnd!,field.selectionDirection!,field.scrollTop,field.scrollLeft] as const : null;
    element.showModal();
    const detach = attachSubstitutionPanel(element);
    element.querySelector('.rule-list [aria-pressed=true]')?.scrollIntoView({block:'center'});
    const modal = (open: boolean) => void api.substitutionsModal(open).catch(() => api.diagnosticEvent('interface'));
    modal(true);
    return () => {
      detach();
      element.close();
      modal(false);
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus({preventScroll:true});
      if (field && range && field.isConnected) {
        field.setSelectionRange(range[0],range[1],range[2]);
        field.scrollTop = range[3];
        field.scrollLeft = range[4];
      }
    };
  },[api]);

  function cancel() {
    if (saving) return;
    api.substitutionResult('cancel');
    close();
  }
  const rules = draft?.rules ?? [];
  const rule = rules[index];
  const errors = rules.map((r,i) => ruleErrors(r,rules,i));
  const invalid = errors.findIndex(e => e.trigger || e.template);
  function update(patch: Partial<Rule>) {
    if (draft) setDraft({...draft,rules:rules.map((r,i) => i === index ? {...r,...patch} : r)});
  }
  function insert(token: string) {
    const field = model.current!;
    field.focus();
    field.setRangeText(token,field.selectionStart,field.selectionEnd,'end');
    update({template:field.value});
  }
  async function save() {
    if (!draft || !state.active || saving || invalid >= 0) return;
    setSaving(true);
    setError('');
    try {
      const result = await api.writeSubstitutions(state.active,draft);
      if (!result) throw Error();
      if (!validSettings(result.settings) || JSON.stringify(result.settings) !== JSON.stringify(draft)) {
        api.substitutionResult('mismatch',result.id);
        throw Error();
      }
      state.setLoaded(result);
      close();
    } catch {
      setError('Enregistrement non confirmé. Les règles actives restent inchangées. Corrigez le problème et réessayez.');
      setSaving(false);
    }
  }
  return <dialog className="substitutions" ref={dialog} aria-labelledby="sub-heading"
    onCancel={event => {event.preventDefault(); cancel();}} onKeyDown={event => event.stopPropagation()}>
    <header><h1 id="sub-heading">Substitutions</h1>
      <button disabled={saving} onClick={cancel} aria-label="Fermer">×</button></header>
    <p>Ces règles s’appliquent à toutes les bibliothèques de ce profil local, dans le corps des textes.</p>
    {!draft ? <p role="alert">Réglages illisibles. Le fichier est conservé. Vérifiez-le avant de relancer Textothèque.</p> :
    <fieldset disabled={saving}>
      <section>
        <label><input type="checkbox" checked={draft.enabled} onChange={() => setDraft({...draft,enabled:!draft.enabled})}/> Activer les substitutions</label>
        <div className="rule-list">
          {rules.map((item,i) => <button key={i} aria-pressed={i===index} onClick={() => select(i)}>
            <strong>{item.trigger || 'Nouvelle règle'}</strong>
            <small>{errors[i].trigger || errors[i].template ? 'À corriger' : item.enabled ? 'Active' : 'Inactive'} · {positions[item.position]}</small>
            <span>{item.template.replace(/\n/g,' ↵ ')}</span>
          </button>)}
          {!rules.length && <p>Aucune règle</p>}
        </div>
        <button onClick={() => {
          setDraft({...draft,rules:[...rules,{trigger:'',template:'',position:'anywhere',enabled:true}]});
          select(rules.length);
          requestAnimationFrame(() => {trigger.current?.focus(); dialog.current?.querySelector('.rule-list button:last-child')?.scrollIntoView({block:'nearest'});});
        }}>+ Ajouter une règle</button>
      </section>
      {rule && <section className="rule-form">
        <div><label><input type="checkbox" checked={rule.enabled} onChange={() => update({enabled:!rule.enabled})}/> Règle active</label>
          <button onClick={() => {
            setDraft({...draft,rules:rules.filter((_,i) => i!==index)});
            select(Math.max(0,index-1));
          }}>Supprimer</button></div>
        <div><label>Déclencheur<input ref={trigger} type="text" onPaste={event => {
            if (/[\r\n]/.test(event.clipboardData.getData('text'))) {
              event.preventDefault();
              setError('Le déclencheur ne peut pas contenir de saut de ligne.');
            }
          }} value={rule.trigger} onChange={e => { setError(''); update({trigger:e.target.value}); }}/></label>
          <label>Position<select value={rule.position} onChange={e => update({position:e.target.value as Rule['position']})}>
            {Object.entries(positions).map(([id,name]) => <option key={id} value={id}>{name}</option>)}
          </select></label></div>
        {errors[index].trigger && <small role="alert">{errors[index].trigger}</small>}
        <label>Modèle<textarea ref={model} rows={4} value={rule.template} onChange={e => update({template:e.target.value})}/></label>
        {errors[index].template && <small role="alert">{errors[index].template}</small>}
        <div>Insérer {['{titre}','{date}','{heure}'].map(token => <button key={token} onClick={() => insert(token)}>{token}</button>)}</div>
        <strong>Aperçu {title === undefined && '· Titre d’exemple'}</strong>
        <pre>{!errors[index].template && expand(rule.template,title ?? 'Titre d’exemple')}</pre>
      </section>}
    </fieldset>}
    <footer><small role="status">{error || (invalid >= 0 ? 'Corrigez les règles signalées avant de valider.' : '')}</small>
      <button disabled={saving} onClick={cancel}>Annuler</button>
      <button disabled={saving || !draft || invalid >= 0} onClick={save}>Valider</button></footer>
    {['n','s','e','w','ne','nw','se','sw'].map(edge =>
      <span key={edge} aria-hidden="true" data-edge={edge} style={{cursor:edge+'-resize'}} />)}
  </dialog>;
}
