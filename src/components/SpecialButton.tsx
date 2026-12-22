import { useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { specialRoles, specialTitles, type SpecialDocumentRole } from '../../electron/special-roles';
import type { TextDocument } from '../types/document';

interface Props {
  documents: TextDocument[];
  role: SpecialDocumentRole;
  active: boolean;
  onOpen: (role: SpecialDocumentRole) => void;
}

export function specialTitle(documents: TextDocument[], role: SpecialDocumentRole) {
  return documents.find(doc => doc.special_role === role)?.title.trim() || specialTitles[role];
}

export default function SpecialButton({ documents, role, active, onOpen }: Props) {
  const title = specialTitle(documents, role);
  const [open, setOpen] = useState(false);
  const group = useRef<HTMLDivElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const previous = useRef<HTMLElement | null>(null);

  function close(restore = true) {
    setOpen(false);
    if (restore) previous.current?.focus({ preventScroll: true });
  }

  useLayoutEffect(() => {
    if (!open) return;
    const popup = menu.current!;
    const anchor = group.current!;
    const rect = anchor.getBoundingClientRect();
    popup.style.left = Math.max(8, Math.min(rect.left, innerWidth - popup.offsetWidth - 8)) + 'px';
    popup.style.top = Math.min(rect.bottom + 5, innerHeight - popup.offsetHeight - 8) + 'px';
    popup.querySelector<HTMLElement>('[aria-checked=true]')?.focus({ preventScroll: true });
    const outside = (event: Event) => {
      if (event.target instanceof Node && !popup.contains(event.target) && !anchor.contains(event.target)) {
        close(event.type === 'pointerdown');
      }
    };
    const dismiss = () => close(false);
    window.addEventListener('pointerdown', outside, true);
    window.addEventListener('focusin', outside);
    window.addEventListener('resize', dismiss);
    window.addEventListener('blur', dismiss);
    return () => {
      window.removeEventListener('pointerdown', outside, true);
      window.removeEventListener('focusin', outside);
      window.removeEventListener('resize', dismiss);
      window.removeEventListener('blur', dismiss);
    };
  }, [open]);

  function choose(choice: SpecialDocumentRole) {
    if (open) close();
    onOpen(choice);
  }

  return <div ref={group} className="special-button" role="group" aria-label="Documents spéciaux">
    <button type="button" className={'secondary-button todo-toolbar-button' + (active ? ' active' : '')}
      data-role={role} aria-pressed={active} title={title} aria-label={'Ouvrir ' + title}
      onMouseDown={event => event.preventDefault()} onClick={() => choose(role)}>{title}</button>
    <button type="button" className="secondary-button special-arrow" aria-label="Choisir un document spécial"
      title="Choisir un document spécial" aria-haspopup="menu" aria-expanded={open}
      onMouseDown={event => event.preventDefault()}
      onClick={() => {
        if (open) return close();
        previous.current = document.activeElement as HTMLElement;
        setOpen(true);
      }}>▾</button>
    {open && createPortal(<div ref={menu} className="special-menu" role="menu" aria-label="Documents spéciaux"
      onKeyDown={event => {
        const buttons = Array.from(event.currentTarget.querySelectorAll('button'));
        const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
        if (event.key === 'Tab') { close(); return; }
        if (!['ArrowDown', 'ArrowUp', 'Home', 'End', 'Escape'].includes(event.key)) return;
        event.preventDefault();
        event.stopPropagation();
        if (event.key === 'Escape') return close();
        const next = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1 :
          (index + (event.key === 'ArrowDown' ? 1 : -1) + buttons.length) % buttons.length;
        buttons[next].focus();
      }}>
      {specialRoles.map(choice => {
        const label = specialTitles[choice];
        const custom = specialTitle(documents, choice);
        return <button key={choice} type="button" role="menuitemradio" aria-checked={role === choice}
          data-role={choice} tabIndex={-1} title={custom} onClick={() => choose(choice)}>
          <span aria-hidden="true">{choice === role ? '✓' : ''}</span>
          <strong>{label}</strong>
          {custom !== label && <span className="special-custom">{custom}</span>}
        </button>;
      })}
    </div>, document.body)}
  </div>;
}
