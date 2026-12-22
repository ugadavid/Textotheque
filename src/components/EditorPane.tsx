import { trackSubstitutions } from '../services/editor-substitutions';
import type { Settings } from '../../electron/substitutions';
import { useImperativeHandle, useLayoutEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type MutableRefObject } from 'react';
import { trackWebLinks } from '../services/editor-web-links';
import { EditorLines } from './EditorLines';
import { useDocumentFind, type DocumentFindHandle } from './DocumentFind';
import type { TextDocument } from '../types/document';
import { persistEditorPositions, type EditorPosition } from '../services/editor-positions';

interface EditorPaneProps {
  substitutions?: Settings;
  lineNumbers: boolean;
  documentFindRef: React.RefObject<DocumentFindHandle>;
  positions: Map<number, EditorPosition>;
  libraryPath?: string;
  capturePositionRef: MutableRefObject<(() => void) | null>;
  insertTextRef: MutableRefObject<((text: string) => boolean) | null>;
  document: TextDocument | null;
  title: string;
  content: string;
  isDirty: boolean;
  error: string | null;
  notice: string | null;
  isDeleted: boolean;
  specialButton: React.ReactNode;
  advancedSearchActive: boolean;
  searchQuery: string;
  navigationVisible: boolean;
  metadataVisible: boolean;
  onTitleChange: (value: string) => void;
  onContentChange: (value: string) => void;
  globalSearchRef: React.RefObject<HTMLInputElement>;
  onSearchChange: (value: string) => void;
  onClearSearch: () => void;
  onToggleNavigation: () => void;
  onToggleMetadata: () => void;
  onOpenAdvancedSearch: () => void;
  onRestore: () => void;
}

interface ContentEditorProps extends Pick<EditorPaneProps, 'title' | 'substitutions' | 'documentFindRef' | 'positions' | 'libraryPath' | 'capturePositionRef' | 'insertTextRef' | 'content' | 'isDeleted' | 'onContentChange'> {
  documentId: number;
  contentEditorRef: React.RefObject<HTMLTextAreaElement>;
}

function ContentEditor({ title, substitutions, contentEditorRef, documentFindRef, documentId, positions, libraryPath, capturePositionRef, insertTextRef, content, isDeleted, onContentChange }: ContentEditorProps) {
  const pendingCaretPositionRef = useRef<number | null>(null);
  const initialPosition = useRef<EditorPosition>();
  const links = useRef<ReturnType<typeof trackWebLinks>>();
  const currentTitle = useRef(title);
  currentTitle.current = title;
  const [substitutionError, setSubstitutionError] = useState(false);
  useLayoutEffect(() => {
    if (!substitutions?.enabled || isDeleted) return;
    return trackSubstitutions(contentEditorRef.current!, substitutions, () => currentTitle.current, () => {
      setSubstitutionError(true);
      window.textotheque.substitutionResult('failed');
    });
  }, [substitutions, isDeleted, contentEditorRef, documentId, libraryPath]);
  useLayoutEffect(() => {
    if (!substitutionError) return;
    const timer = window.setTimeout(() => setSubstitutionError(false), 5000);
    return () => window.clearTimeout(timer);
  }, [substitutionError]);
  const [webError, setWebError] = useState(false);

  useLayoutEffect(() => {
    setWebError(false);
    const tracker = trackWebLinks(contentEditorRef.current!, setWebError);
    links.current = tracker;
    return () => tracker.dispose();
  }, [contentEditorRef, documentId, libraryPath]);
  useLayoutEffect(() => links.current?.invalidate(), [content]);
  useLayoutEffect(() => {
    if (!webError) return;
    const timeout = window.setTimeout(() => setWebError(false), 5000);
    return () => window.clearTimeout(timeout);
  }, [webError]);

  // On departure the keyed textarea still contains this document's text.
  useLayoutEffect(() => {
    const editor = contentEditorRef.current!;
    initialPosition.current = positions.get(documentId);
    function capture() {
      positions.set(documentId, {
        start: editor.selectionStart,
        end: editor.selectionEnd,
        direction: editor.selectionDirection,
        scrollTop: editor.scrollTop,
        scrollLeft: editor.scrollLeft,
      });
      persistEditorPositions(libraryPath, positions);
    }
    capturePositionRef.current = capture;
    return () => {
      capture();
      capturePositionRef.current = null;
    };
  }, [positions, documentId, libraryPath, capturePositionRef]);

  useLayoutEffect(() => {
    const caretPosition = pendingCaretPositionRef.current;
    const editor = contentEditorRef.current!;
    const saved = initialPosition.current;
    if (caretPosition !== null) {
      editor.focus();
      editor.setSelectionRange(caretPosition, caretPosition);
      pendingCaretPositionRef.current = null;
    } else if (saved) {
      const length = editor.value.length;
      editor.setSelectionRange(Math.min(saved.start, length), Math.min(saved.end, length), saved.direction);
      editor.scrollTop = saved.scrollTop;
      editor.scrollLeft = saved.scrollLeft;
      initialPosition.current = undefined;
    }
  }, [content, positions]);

  function insertText(text: string): boolean {
    const editor = contentEditorRef.current;
    if (!editor || isDeleted) return false;
    const start = editor.selectionStart;
    const caret = start + text.length;
    const next = content.slice(0, start) + text + content.slice(editor.selectionEnd);
    if (next !== content) {
      pendingCaretPositionRef.current = caret;
      onContentChange(next);
    } else {
      editor.focus();
      editor.setSelectionRange(caret, caret);
    }
    return true;
  }
  useImperativeHandle(insertTextRef, () => insertText);

  function handleContentKeyDown(event: ReactKeyboardEvent<HTMLTextAreaElement>): void {
    if (event.key === 'Enter' && !event.nativeEvent.isComposing && !event.ctrlKey && !event.altKey && !event.metaKey &&
        documentFindRef.current?.step(event.shiftKey ? -1 : 1)) {
      event.preventDefault();
      return;
    }
    if (isDeleted || event.shiftKey || event.altKey || event.metaKey) return;
    if (event.ctrlKey && (event.key === 'ArrowUp' || event.key === 'ArrowDown')) {
      event.preventDefault();
      const editor = event.currentTarget;
      const lineHeight = Number.parseFloat(getComputedStyle(editor).lineHeight);
      editor.scrollTop += event.key === 'ArrowDown' ? lineHeight : -lineHeight;
      return;
    }
    if (event.key !== 'Tab' || event.ctrlKey) return;

    event.preventDefault();
    insertText('\t');
  }

  return <>
    {substitutionError && <span className="web-open-error" role="alert">Substitution impossible. Saisie conservée.</span>}
    {webError && <span className="web-open-error" role="alert">Impossible d’ouvrir cette adresse dans le navigateur.</span>}
    <textarea
      ref={contentEditorRef}
      className="content-editor"
      data-document-id={documentId}
      value={content}
      onChange={(event) => onContentChange(event.target.value)}
      onKeyDown={handleContentKeyDown}
      placeholder="Ecrire ici..."
      spellCheck="true"
      readOnly={isDeleted}
    />
  </>;
}

export default function EditorPane({
  lineNumbers, substitutions,
  documentFindRef,
  positions,
  libraryPath,
  capturePositionRef,
  insertTextRef,
  document,
  title,
  content,
  isDirty,
  error,
  notice,
  isDeleted,
  specialButton,
  advancedSearchActive,
  searchQuery,
  navigationVisible,
  metadataVisible,
  onTitleChange,
  onContentChange,
  globalSearchRef,
  onSearchChange,
  onClearSearch,
  onToggleNavigation,
  onToggleMetadata,
  onOpenAdvancedSearch,
  onRestore,
}: EditorPaneProps) {
  const contentEditorRef = useRef<HTMLTextAreaElement>(null);
  const local = useDocumentFind({ handle: documentFindRef, editor: contentEditorRef, input: globalSearchRef, content });
  const localActive = local.query !== null;
  const searchLabel = localActive ? 'Rechercher dans ce document' : 'Rechercher dans Textothèque';
  return (
    <section className="pane editor-pane">
      <header className="editor-toolbar">
        <button
          className={navigationVisible ? 'pane-toggle-button toggle-navigation-button active' : 'pane-toggle-button toggle-navigation-button'}
          type="button"
          onClick={onToggleNavigation}
          title={navigationVisible ? 'Masquer la navigation' : 'Afficher la navigation'}
          aria-label={navigationVisible ? 'Masquer la navigation' : 'Afficher la navigation'}
          aria-pressed={navigationVisible}
        >
          <span className="navigation-toggle-icon" aria-hidden="true" />
        </button>
        {specialButton}
        <div className="title-row">
          {document ? <>
            {isDirty ? <span className="title-dirty-marker" aria-label="Modifications non sauvegardées">*</span> : null}
            <input
              className="title-input"
              value={title}
              onChange={(event) => onTitleChange(event.target.value)}
              placeholder="Sans titre"
              aria-label="Titre du document"
              disabled={isDeleted}
            />
          </> : <span className="toolbar-empty-title">Aucun document sélectionné</span>}
        </div>
        <div className="toolbar-search search-input-row">
          <span className="search-icon" aria-hidden="true">⌕</span>
          <input
            type="text"
            ref={globalSearchRef}
            inputMode="search"
            value={local.query ?? searchQuery}
            onChange={(event) => (localActive ? local.changeQuery : onSearchChange)(event.target.value)}
            onKeyDown={(event) => {
              if (localActive && event.key === 'Enter' && !event.nativeEvent.isComposing) {
                event.preventDefault();
                local.step(event.shiftKey ? -1 : 1);
              }
            }}
            placeholder={searchLabel + '…'}
            aria-label={searchLabel}
            title={localActive ? 'Rechercher dans ce document — Ctrl+Shift+F' : 'Rechercher - Ctrl+F'}
          />
          {!localActive && searchQuery.trim() ? <button className="clear-search-button" type="button" onClick={onClearSearch} title="Vider la recherche" aria-label="Vider la recherche">×</button> : null}
        </div>
        {localActive ? <div className="document-find-actions" role="group" aria-label="Recherche dans le document">
          <output>{local.current} / {local.total}</output>
          <button type="button" disabled={!local.total} onClick={() => local.step(-1)} aria-label="Occurrence précédente" title="Occurrence précédente">↑</button>
          <button type="button" disabled={!local.total} onClick={() => local.step(1)} aria-label="Occurrence suivante" title="Occurrence suivante">↓</button>
          <button type="button" onClick={local.close} aria-label="Fermer la recherche locale" title="Fermer (Échap)">×</button>
        </div> : <button
          className={advancedSearchActive ? 'primary-button advanced-search-button active' : 'primary-button advanced-search-button'}
          type="button"
          onClick={onOpenAdvancedSearch}
        >
          Recherche avancée
        </button>}
        {document && isDeleted && (
          <button className="primary-button restore-button" type="button" onClick={onRestore}>Restaurer</button>
        )}
        <button
          className={metadataVisible ? 'pane-toggle-button toggle-metadata-button active' : 'pane-toggle-button toggle-metadata-button'}
          type="button"
          onClick={onToggleMetadata}
          title={metadataVisible ? 'Masquer les métadonnées' : 'Afficher les métadonnées'}
          aria-label={metadataVisible ? 'Masquer les métadonnées' : 'Afficher les métadonnées'}
          aria-pressed={metadataVisible}
        >
          <span className="metadata-toggle-icon" aria-hidden="true" />
        </button>
      </header>

      {error ? <p className="error-message">{error}</p> : null}
      {notice ? <p className="success-message" role="status">{notice}</p> : null}
      {document ? <EditorLines visible={lineNumbers} content={content} editor={contentEditorRef}>
        <ContentEditor title={title} substitutions={substitutions}
          contentEditorRef={contentEditorRef}
          documentFindRef={documentFindRef}
          documentId={document.id}
          positions={positions}
          libraryPath={libraryPath}
          capturePositionRef={capturePositionRef}
          insertTextRef={insertTextRef}
          content={content}
          isDeleted={isDeleted}
          onContentChange={onContentChange}
        />
      </EditorLines> : <div className="empty-editor-content">
          <h2>Aucun document sélectionné</h2>
          <p>Créez un texte ou choisissez-en un dans la bibliothèque.</p>
        </div>}
    </section>
  );
}
