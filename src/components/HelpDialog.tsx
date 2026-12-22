import { useLayoutEffect, useRef, useState } from 'react';
import { releaseDate } from '../app-release';
import { logRendererError } from '../services/errors';
import type { HelpRequest, HelpTab } from '../types/help';

const tabs: { id: HelpTab; label: string }[] = [
  { id: 'presentation', label: 'Présentation' }, { id: 'shortcuts', label: 'Raccourcis' },
  { id: 'version', label: 'Version' }, { id: 'tools', label: 'Outils' },
];

const shortcuts = {
  'Documents et édition': [
    ['Ctrl+N', 'Créer un document dans le contexte courant.'],
    ['Ctrl + clic gauche', 'Ouvrir une adresse web dans le navigateur par défaut.'],
    ['Ctrl+S', 'Sauvegarder le document.'],
    ['F2', 'Sélectionner le titre du document pour le renommer.'],
    ['Tab', 'Insérer une tabulation dans le texte.'],
    ['Ctrl+↑ / Ctrl+↓', 'Faire défiler le texte d’une rangée en gardant la sélection.'],
  ],
  'Recherche': [
    ['Ctrl+F', 'Rechercher dans toute la bibliothèque.'],
    ['Ctrl+Shift+F', 'Rechercher dans le document ouvert.'],
    ['Entrée / Maj+Entrée', 'En recherche locale, passer à l’occurrence suivante ou précédente.'],
  ],
  'Navigation et affichage': [
    ['Ctrl+Shift+T', 'Ouvrir le TODO historique, quel que soit le choix du bouton.'],
    ['Ctrl+Shift+L', 'Afficher ou masquer les numéros de ligne.'],
    ['Ctrl+Shift+G', 'Saisir un numéro de ligne pour y placer le curseur.'],
  ],
  'Outils et commandes contextuelles': [
    ['F1', 'Ouvrir l’aide.'],
    ['Ctrl+Shift+C', 'Ouvrir la calculatrice.'],
    ['Ctrl+Shift+U', 'Ouvrir ou fermer la palette de caractères spéciaux.'],
    ['Entrée', 'Ouvrir le résultat sélectionné, valider un numéro de ligne ou le nom d’un dossier.'],
    ['Échap', 'Quitter la recherche, fermer un panneau ou annuler la saisie ou le dialogue en cours.'],
  ],
};

const tools = [
  ['Electron', 'electron', 'Ouvre la fenêtre de bureau et relie l’interface aux menus de Windows.'],
  ['React', 'react', 'Affiche l’éditeur, les volets et les résultats de recherche.'],
  ['TypeScript', 'typescript', 'Vérifie les types du code de l’application à la compilation.'],
  ['Vite', 'vite', 'Sert l’interface en développement et prépare ses fichiers pour la distribution.'],
  ['SQLite', 'sqlite', 'Conserve les textes dans une bibliothèque locale et assure la recherche plein texte.'],
  ['better-sqlite3', 'better-sqlite3', 'Permet au processus principal de lire et d’écrire la bibliothèque SQLite.'],
  ['Electron Forge', '@electron-forge/cli', 'Assemble l’application et ses composants pour la distribution.'],
  ['Squirrel.Windows', '@electron-forge/maker-squirrel', 'Le maker Squirrel de Forge produit l’installateur Windows.'],
];

function HelpContent({ tab, schema, packaged }: HelpRequest) {
  switch (tab) {
    case 'presentation': return <>
      <h2>Écrire et retrouver ses textes</h2>
      <p>Textothèque réunit vos textes dans une bibliothèque SQLite sur votre ordinateur. Vous pouvez écrire et consulter cette bibliothèque hors ligne. Les modifications du document sont sauvegardées automatiquement.</p>
      <p>Dans Affichage → Thème, choisissez Clair, Sombre ou Noël. Votre choix est conservé pour toutes les bibliothèques de ce profil.</p>
      <p>Classez vos documents par dossier, suivez leur statut et ajoutez des favoris ou des notes internes. La flèche permet de choisir entre Me rappeler, Envie, Idées, TODO et TODO NOW! Chaque bibliothèque conserve ses cinq textes. Le bouton rouvre le dernier texte spécial utilisé et garde le nom de sa fonction, même si vous renommez le texte. Fichier → Ouvrir le TODO ouvre toujours le TODO historique.</p>
      <p>La recherche parcourt toute la bibliothèque. Ses critères avancés permettent, par exemple, de limiter les résultats à un dossier ou à un statut. Dans un document ouvert, vous pouvez parcourir directement les occurrences d’un mot.</p>
      <p>Dans le corps du texte, maintenez Ctrl au-dessus d’une adresse HTTP, HTTPS ou commençant par www. Quand la main apparaît, cliquez pour ouvrir la page dans le navigateur par défaut.</p>
      <p>Dans Fichier, Récents reprend les 15 derniers documents ouverts dans la bibliothèque active. Favoris retrouve tous les textes marqués avec l’étoile du volet Info. Les deux listes excluent la Corbeille.</p>
      <p>Dans Dossiers, le chevron du bandeau déplie ou replie tout l’arbre. Faites un clic droit sur un dossier ou sur un de ses textes pour y créer un dossier. « Nouveau dossier racine » crée au premier niveau, même depuis une branche. Au clavier, placez le focus sur Dossiers ou une ligne, utilisez Maj+F10, les flèches puis Entrée. Échap ferme le menu.</p>
      <h2>Substitutions pendant la frappe</h2>
      <p>Dans Outils → Substitutions…, ajoutez ou modifiez une règle pour toutes les bibliothèques de ce profil. Choisissez le début d’un mot, la première colonne après Entrée ou une position quelconque. Décochez « Règle active » puis validez pour désactiver une règle.</p>
      <p>Pour déplacer le panneau, faites glisser son titre. Tirez un bord ou un angle pour le redimensionner. Double-cliquez sur le titre pour retrouver la taille initiale et le centrage.</p>
      <p>Tapez --- en début de ligne pour insérer un en-tête. Les boutons du modèle insèrent {'{titre}'}, {'{date}'} et {'{heure}'} à la position du curseur. Le titre et l’heure locale restent ceux de la frappe. Doublez les accolades pour les écrire littéralement.</p>
      <p>Les ligatures agissent partout, même dans « coexister » qui devient « cœxister ». Ctrl+Z restitue immédiatement la saisie originale, y compris les quatre lettres de oeoe après Œ.</p>
      <p>Dans Outils → Diagnostic…, ouvrez le dossier des logs ou dépliez une opération pour en copier le détail. « Quelque chose n’a pas fonctionné » fige les deux minutes précédant le clic. Relisez votre description et retirez les traces si besoin. La copie reste locale, sans envoi. En mode dégradé, les nouvelles traces disparaissent à la fermeture.</p>
      <p>Le menu Fichier permet d’exporter le texte courant. Pour sauvegarder toute la bibliothèque, utilisez « Sauvegarder une copie… » dans le menu Bibliothèque.</p>
    </>;
    case 'shortcuts': return <>{Object.entries(shortcuts).map(([group, entries]) => <section key={group}>
      <h2>{group}</h2><dl className="help-list">{entries.map(([key, action]) =>
        <div key={key}><dt><kbd>{key}</kbd></dt><dd>{action}</dd></div>)}</dl>
    </section>)}</>;
    case 'version': return <>
      <h2>Textothèque {__APP_VERSION__}</h2>
      <dl className="help-list">
        <div><dt>Date de la version</dt><dd><time dateTime={releaseDate}>{new Intl.DateTimeFormat('fr-FR', {
          dateStyle: 'long', timeZone: 'UTC',
        }).format(new Date(releaseDate))}</time></dd></div>
        <div><dt>Schéma de bibliothèque</dt><dd>{schema}</dd></div>
        <div><dt>Environnement</dt><dd>{packaged ? 'STABLE' : 'DEV'}</dd></div>
      </dl>
    </>;
    case 'tools': return <><h2>Outils et composants</h2><dl className="help-list">{tools.map(([name, key, role]) =>
      <div key={key}><dt>{name}<small>{key === '@electron-forge/maker-squirrel' ? 'Maker ' : ''}{__TOOL_VERSIONS__[key]}</small></dt><dd>{role}</dd></div>)}</dl></>;
  }
}

export default function HelpDialog({ blocked }: { blocked: boolean }) {
  const [request, setRequest] = useState<HelpRequest | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const isOpen = request !== null;
  useLayoutEffect(() => window.textotheque?.onOpenHelp?.(next => {
    // Moving focus out of the go-to field would cancel the pending line number.
    if (!blocked && !document.querySelector('.go-to-line')) setRequest(next);
  }), [blocked]);
  useLayoutEffect(() => {
    if (!isOpen) return;
    const element = dialog.current!;
    const previous = document.activeElement;
    element.showModal();
    const menuState = (open: boolean) => {
      void window.textotheque.setHelpOpen(open).catch(error => logRendererError('help-menu', error));
    };
    menuState(true);
    return () => {
      element.close();
      menuState(false);
      if (previous instanceof HTMLElement && previous !== document.body && previous.isConnected) {
        previous.focus({ preventScroll: true });
      } else {
        const fallback = document.querySelector<HTMLElement>('.content-editor') ?? document.querySelector<HTMLElement>('.toolbar-search input');
        fallback?.focus({ preventScroll: true });
      }
    };
  }, [isOpen]);
  useLayoutEffect(() => {
    if (!request) return;
    if (blocked) setRequest(null);
    else dialog.current?.querySelector<HTMLButtonElement>('[aria-selected="true"]')?.focus();
  }, [request, blocked]);

  if (!request) return null;
  function select(tab: HelpTab) {
    setRequest(current => current && { ...current, tab });
  }
  return <dialog ref={dialog} className="help-dialog" aria-labelledby="help-title"
    onCancel={event => { event.preventDefault(); setRequest(null); }}
    onKeyDown={event => {
      event.stopPropagation();
      if (event.key === 'Escape') { event.preventDefault(); setRequest(null); }
    }}>
    <header><img src={new URL('../../installer/Noisette/Windows/Noisette-64.png', import.meta.url).href} alt="" width="34" height="34" />
      <h1 id="help-title">Aide de Textothèque</h1>
      <button type="button" className="secondary-button" aria-label="Fermer l’aide" onClick={() => setRequest(null)}>×</button>
    </header>
    <div role="tablist" aria-label="Rubriques">{tabs.map(({ id, label }, index) =>
      <button type="button" role="tab" id={'help-' + id} key={id} aria-controls="help-content"
        aria-selected={request.tab === id} tabIndex={request.tab === id ? 0 : -1}
        onClick={() => select(id)} onKeyDown={event => {
          const next = { ArrowRight: (index + 1) % tabs.length, ArrowLeft: (index + tabs.length - 1) % tabs.length,
            Home: 0, End: tabs.length - 1 }[event.key];
          if (next !== undefined) { event.preventDefault(); select(tabs[next].id); }
        }}>{label}</button>)}</div>
    <div key={request.tab} role="tabpanel" tabIndex={0} id="help-content" aria-labelledby={'help-' + request.tab}>
      <HelpContent {...request} />
    </div>
  </dialog>;
}
