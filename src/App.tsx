import { useSubstitutions, SubstitutionDialog } from './components/Substitutions';
import { isSpecialRole, specialTitles, type SpecialDocumentRole } from '../electron/special-roles';
import SpecialButton from './components/SpecialButton';
import { flushSync } from 'react-dom';
import type { FileMenuAction } from './types/text-export';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import type { DocumentFindHandle } from './components/DocumentFind';
import { useLineNumbers } from './services/line-numbers';
import EditorPane from './components/EditorPane';
import DiagnosticDialog from './components/DiagnosticDialog';
import HelpDialog from './components/HelpDialog';
import Calculator from './components/Calculator';
import CharacterPalette from './components/CharacterPalette';
import { loadEditorPositions } from './services/editor-positions';
import DocumentCatalog from './components/DocumentCatalog';
import MetadataPane from './components/MetadataPane';
import NavigationPane from './components/NavigationPane';
import { useExplorerOrder } from './services/explorer-order';
import StatusBar from './components/StatusBar';
import {
  createFolder,
  createDocument,
  deleteEmptyFolder,
  emptyTrash,
  getDocument,
  beginSpecial,
  getOrCreateSpecialDocument,
  listDeletedDocuments,
  listFolders,
  listDocuments,
  renameFolder,
  restoreDocument,
  saveDocument,
  selectDocument,
  trashDocument,
} from './services/documents';
import { getErrorMessage, logRendererError } from './services/errors';
import {
  backupLibrary,
  chooseCreateLibrary,
  chooseOpenLibrary,
  createLibrary,
  getLibraryInfo,
  getLibraryStartupNotice,
  inspectLibrary,
  openLibrary,
} from './services/library';
import { exportTextDocument, setDocumentExportAvailable } from './services/text-export';
import { listDocumentCatalog } from './services/catalog';
import { searchDocuments } from './services/search';
import {
  createSavedSearch,
  deleteSavedSearch,
  getSavedSearch,
  listSavedSearches,
  renameSavedSearch,
  setSearchMenuState,
  updateSavedSearch,
} from './services/saved-searches';
import type { CatalogDocument, CatalogSortDirection, CatalogSortField, DocumentCatalogOptions } from './types/catalog';
import type { DocumentInput, DocumentStatus, Folder, TextDocument } from './types/document';
import type { LibraryInfo, LibraryInspection, LibraryMenuAction, LibraryOpenResult } from './types/library';
import type { TextExportDraft } from './types/text-export';
import type {
  DatePeriod,
  SearchDateFilter,
  SearchDocument,
  SearchFolderSelection,
  SearchMatchMode,
  SearchSortField,
  SearchTextField,
  SearchDocumentsOptions,
} from './types/search';
import type { SavedSearchDefinition, SavedSearchSummary, SearchMenuAction } from './types/saved-search';

import type { EditTarget } from './types/edit-menu';

type SaveState = 'idle' | 'dirty' | 'saving' | 'saved' | 'error';
type LibraryBackupState = 'idle' | 'saving' | 'success';
type LibraryOpenState = 'idle' | 'choosing' | 'opening';
type ResizeTarget = 'left' | 'right';
type DocumentView = 'navigation' | 'all' | 'unfiled' | 'folder' | 'trash';

const UNSAVED_CHANGES_MESSAGE =
  'Ce document contient des modifications non sauvegardées. Voulez-vous vraiment continuer sans sauvegarder ?';
const LEGACY_PANE_STORAGE_KEY = 'textotheque:pane-widths:v1';
const PANE_LAYOUT_STORAGE_KEY = 'textotheque:pane-layout:v2';
const EXPANDED_FOLDERS_STORAGE_KEY = 'textotheque:expanded-folders:v2';
const UNTITLED_FALLBACK = 'Sans titre';
const AUTOSAVE_DELAY_MS = 1500;
const SEARCH_DEBOUNCE_MS = 250;

function emptyDateFilter(): SearchDateFilter {
  return { period: 'all', from: null, to: null };
}

function isDateFilterActive(filter: SearchDateFilter): boolean {
  return filter.period !== 'all';
}

function validateDateRange(filter: SearchDateFilter): string | null {
  if (filter.period !== 'custom' || !filter.from || !filter.to) return null;
  return filter.from > filter.to ? 'La date de début doit précéder la date de fin.' : null;
}

interface DocumentSaveSnapshot {
  requestContext: number;
  documentId: number;
  libraryPath: string;
  persistedFolderId: number | null;
  input: DocumentInput;
}

interface PaneLayout {
  left: number;
  right: number;
  leftVisible: boolean;
  rightVisible: boolean;
}

type SaveTarget = Pick<DocumentSaveSnapshot, 'documentId' | 'libraryPath' | 'requestContext'>;

interface ConfirmDialogState {
  title: string;
  message: string;
  confirmLabel: string;
  danger?: boolean;
  focusAfterCancel?: boolean;
  guard?: SaveTarget & {
    question: string;
    verified?: boolean;
  };
  resolve: (confirmed: boolean) => void;
}

interface SavedSearchNameDialogState {
  mode: 'save-as' | 'rename';
  title: string;
  confirmLabel: string;
  value: string;
  submitting: boolean;
}

const SEARCH_FIELD_ORDER: SearchTextField[] = ['title', 'content', 'notes'];
const SEARCH_STATUS_ORDER: DocumentStatus[] = ['draft', 'active', 'to_review', 'final', 'archived'];

function normalizeSearchCriteria(criteria: SearchDocumentsOptions): SearchDocumentsOptions {
  const normalizeDate = (filter: SearchDateFilter): SearchDateFilter => filter.period === 'custom'
    ? { ...filter }
    : { period: filter.period, from: null, to: null };
  return {
    query: criteria.query.trim(),
    fields: SEARCH_FIELD_ORDER.filter((field) => criteria.fields.includes(field)),
    matchMode: criteria.matchMode,
    folderSelection: {
      folderIds: [...new Set(criteria.folderSelection.folderIds)].sort((left, right) => left - right),
      includeUnclassified: criteria.folderSelection.includeUnclassified,
    },
    statuses: SEARCH_STATUS_ORDER.filter((status) => criteria.statuses.includes(status)),
    favoriteOnly: criteria.favoriteOnly,
    created: normalizeDate(criteria.created),
    modified: normalizeDate(criteria.modified),
    sortBy: criteria.sortBy,
    direction: criteria.direction,
  };
}

function criteriaFromSavedSearch(definition: SavedSearchDefinition): SearchDocumentsOptions {
  return normalizeSearchCriteria(definition);
}

function searchCriteriaSignature(criteria: SearchDocumentsOptions): string {
  return JSON.stringify(normalizeSearchCriteria(criteria));
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function loadPaneLayout(): PaneLayout {
  const fallback = { left: 22, right: 24, leftVisible: true, rightVisible: true };

  try {
    const storedLayout = window.localStorage.getItem(PANE_LAYOUT_STORAGE_KEY);
    if (storedLayout) {
      const parsed = JSON.parse(storedLayout) as Partial<PaneLayout>;
      if (
        typeof parsed.left === 'number' &&
        typeof parsed.right === 'number' &&
        typeof parsed.leftVisible === 'boolean' &&
        typeof parsed.rightVisible === 'boolean'
      ) {
        return {
          left: clamp(parsed.left, 8, 34),
          right: clamp(parsed.right, 8, 34),
          leftVisible: parsed.leftVisible,
          rightVisible: parsed.rightVisible,
        };
      }
    }

    const legacyWidths = window.localStorage.getItem(LEGACY_PANE_STORAGE_KEY);
    if (legacyWidths) {
      const parsed = JSON.parse(legacyWidths) as Partial<PaneLayout>;
      if (typeof parsed.left === 'number' && typeof parsed.right === 'number') {
        return {
          ...fallback,
          left: clamp(parsed.left, 8, 34),
          right: clamp(parsed.right, 8, 34),
        };
      }
    }
    return fallback;
  } catch {
    return fallback;
  }
}

function titleForEditing(title: string): string {
  const trimmedTitle = title.trim();
  return trimmedTitle === '' || trimmedTitle === UNTITLED_FALLBACK ? '' : title;
}

function sameDocumentInput(first: DocumentInput, second: DocumentInput): boolean {
  return first.title === second.title &&
    first.content === second.content &&
    first.notes === second.notes &&
    first.status === second.status &&
    first.favorite === second.favorite &&
    first.folder_id === second.folder_id;
}

function focusMountedEditor() {
  document.querySelector<HTMLTextAreaElement>('.content-editor:not([readonly])')?.focus({ preventScroll: true });
}

export default function App() {
  const lineNumbers = useLineNumbers();
  const explorerOrder = useExplorerOrder();
  const [documents, setDocuments] = useState<TextDocument[]>([]);
  const [catalogDocuments, setCatalogDocuments] = useState<CatalogDocument[]>([]);
  const [catalogOptions, setCatalogOptions] = useState<DocumentCatalogOptions>({
    sortBy: 'updated_at',
    direction: 'desc',
  });
  const [catalogVisible, setCatalogVisible] = useState(false);
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [deletedDocuments, setDeletedDocuments] = useState<TextDocument[]>([]);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [documentView, setDocumentView] = useState<DocumentView>('navigation');
  const [selectedFolderId, setSelectedFolderId] = useState<number | null>(null);
  const creatingFolder = useRef(false);
  const [revealRequest, reveal] = useState(0);
  const [branchSelected, setBranchSelected] = useState(false);
  const [editingFolderId, setEditingFolderId] = useState<number | null>(null);
  const [selectedDocument, setSelectedDocument] = useState<TextDocument | null>(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [notes, setNotes] = useState('');
  const [status, setStatus] = useState<DocumentStatus>('draft');
  const [favorite, setFavorite] = useState(false);
  const [folderId, setFolderId] = useState<number | null>(null);
  const [saveState, setSaveState] = useState<SaveState>('idle');
  const [error, setError] = useState<string | null>(null);
  const [libraryInfo, setLibraryInfo] = useState<LibraryInfo | null>(null);
  const editorPositions = useMemo(() => loadEditorPositions(libraryInfo?.path), [libraryInfo?.path]);
  const capturePositionRef = useRef<(() => void) | null>(null);
  const documentFindRef = useRef<DocumentFindHandle>(null);
  const globalSearchRef = useRef<HTMLInputElement>(null);
  const transferGlobalFocus = useRef(false);
  const insertTextRef = useRef<((text: string) => boolean) | null>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const paletteWasOpen = useRef(false);
  useEffect(() => window.textotheque.onToggleCharacters(() => setPaletteOpen(open => !open)), []);
  const [libraryBackupState, setLibraryBackupState] = useState<LibraryBackupState>('idle');
  const [libraryOpenState, setLibraryOpenState] = useState<LibraryOpenState>('idle');
  const [libraryNotice, setLibraryNotice] = useState<string | null>(null);
  const [paneLayout, setPaneLayout] = useState<PaneLayout>(() => loadPaneLayout());
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState | null>(null);
  const [savedSearchNameDialog, setSavedSearchNameDialog] = useState<SavedSearchNameDialogState | null>(null);
  useLayoutEffect(() => {
    if (paletteWasOpen.current && !paletteOpen && !confirmDialog && !savedSearchNameDialog) focusMountedEditor();
    paletteWasOpen.current = paletteOpen;
  }, [paletteOpen, confirmDialog, savedSearchNameDialog]);
  const [savedSearches, setSavedSearches] = useState<SavedSearchSummary[]>([]);
  const [activeSavedSearchId, setActiveSavedSearchId] = useState<number | null>(null);
  const [activeSavedSearchName, setActiveSavedSearchName] = useState<string | null>(null);
  const [savedSearchBaseline, setSavedSearchBaseline] = useState<SearchDocumentsOptions | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFields, setSearchFields] = useState<SearchTextField[]>(['title', 'content', 'notes']);
  const [searchMatchMode, setSearchMatchMode] = useState<SearchMatchMode>('all');
  const [searchFolderSelection, setSearchFolderSelection] = useState<SearchFolderSelection>({
    folderIds: [],
    includeUnclassified: false,
  });
  const [searchStatuses, setSearchStatuses] = useState<DocumentStatus[]>([]);
  const [searchFavoriteOnly, setSearchFavoriteOnly] = useState(false);
  const [createdFilter, setCreatedFilter] = useState<SearchDateFilter>(emptyDateFilter);
  const [modifiedFilter, setModifiedFilter] = useState<SearchDateFilter>(emptyDateFilter);
  const [searchResults, setSearchResults] = useState<SearchDocument[]>([]);
  const [searchResultsVisible, setSearchResultsVisible] = useState(false);
  const searchOrigin = useRef<{ documentId: number | null } | null>(null);
  const [advancedSearchExpanded, setAdvancedSearchExpanded] = useState(false);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchValidationMessage, setSearchValidationMessage] = useState<string | null>(null);
  const [searchSortBy, setSearchSortBy] = useState<SearchSortField>('relevance');
  const [searchDirection, setSearchDirection] = useState<'asc' | 'desc'>('asc');
  const shellRef = useRef<HTMLElement | null>(null);
  const isDirtyRef = useRef(false);
  const libraryOperationRef = useRef(false);
  const autosaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const selectionRequest = useRef(0);
  const libraryGeneration = useRef(0);
  const editorContextRef = useRef(0);
  const nextSaveRequestRef = useRef(0);
  const substitutions = useSubstitutions();
  const latestDraftRef = useRef<DocumentSaveSnapshot | null>(null);
  const latestTextExportRef = useRef<TextExportDraft | null>(null);
  const restoreHiddenNavigationAfterSearchRef = useRef(false);
  const catalogRequestRef = useRef(0);
  const searchRequestRef = useRef(0);
  const activeLibraryPathRef = useRef<string | null>(null);

  useEffect(() => {
    void refreshDocuments().catch((loadError: unknown) => {
      showOperationError('initial-load', loadError, 'Impossible de charger les documents et les dossiers.');
    });
    void getLibraryInfo()
      .then(setLibraryInfo)
      .catch((loadError: unknown) => {
        showOperationError('load-library-info', loadError, 'Impossible de lire les informations de la bibliothèque.');
      });
    void getLibraryStartupNotice()
      .then((notice) => {
        if (notice) setLibraryNotice(notice);
      })
      .catch((loadError: unknown) => {
        logRendererError('load-library-startup-notice', loadError);
      });
  }, []);

  const characterCount = content.length;
  const wordCount = useMemo(() => content.trim().split(/\s+/).filter(Boolean).length, [content]);
  const selectedFolder = useMemo(
    () => folders.find((folder) => folder.id === selectedFolderId) ?? null,
    [folders, selectedFolderId]
  );
  const navigationDocuments = useMemo(
    () => documents.filter((document) => !document.special_role),
    [documents]
  );
  const currentDocuments = useMemo(() => {
    if (documentView === 'trash') {
      return deletedDocuments;
    }
    if (documentView === 'unfiled') {
      return navigationDocuments.filter((document) => document.folder_id === null);
    }
    if (documentView === 'folder') {
      return selectedFolderId === null
        ? []
        : navigationDocuments.filter((document) => document.folder_id === selectedFolderId);
    }
    return documentView === 'all' ? documents : navigationDocuments;
  }, [deletedDocuments, documentView, documents, navigationDocuments, selectedFolderId]);
  const unfiledCount = useMemo(
    () => navigationDocuments.filter((document) => document.folder_id === null).length,
    [navigationDocuments]
  );
  const folderDocumentCounts = useMemo(
    () =>
      navigationDocuments.reduce<Record<number, number>>((counts, document) => {
        if (document.folder_id !== null) {
          counts[document.folder_id] = (counts[document.folder_id] ?? 0) + 1;
        }
        return counts;
      }, {}),
    [navigationDocuments]
  );
  const viewContextLabel = useMemo(() => {
    if (documentView === 'trash') {
      return 'Corbeille';
    }
    if (documentView === 'unfiled') {
      return 'Non classes';
    }
    if (documentView === 'folder') {
      return selectedFolder ? `Dossier: ${selectedFolder.name}` : 'Dossier';
    }
    return documentView === 'all' ? 'Tous les textes' : 'Bibliothèque';
  }, [documentView, selectedFolder]);
  const selectedDocumentIsDeleted = Boolean(selectedDocument?.deleted_at);
  const preferenceKey = 'textotheque:last-special:v1:' + libraryInfo?.path;
  const [specialChoice, setSpecialChoice] = useState<{ key: string; role: SpecialDocumentRole }>();
  const storedSpecial = useMemo(() => {
    try {
      const role = localStorage.getItem(preferenceKey);
      if (isSpecialRole(role)) return role;
    } catch { window.textotheque.diagnosticEvent('special-memory'); }
    return 'todo';
  }, [preferenceKey]);
  const preferred = specialChoice?.key === preferenceKey ? specialChoice.role : storedSpecial;
  const lastSpecial = documents.some(row => row.special_role === preferred) ? preferred : 'todo';
  const hasStructuredSearchFilters =
    searchFolderSelection.folderIds.length > 0 ||
    searchFolderSelection.includeUnclassified ||
    searchStatuses.length > 0 ||
    searchFavoriteOnly ||
    isDateFilterActive(createdFilter) ||
    isDateFilterActive(modifiedFilter);
  const hasActiveSearchCriteria = Boolean(searchQuery.trim() || hasStructuredSearchFilters);
  const currentSearchCriteria = useMemo<SearchDocumentsOptions>(() => normalizeSearchCriteria({
    query: searchQuery,
    fields: searchFields,
    matchMode: searchMatchMode,
    folderSelection: searchFolderSelection,
    statuses: searchStatuses,
    favoriteOnly: searchFavoriteOnly,
    created: createdFilter,
    modified: modifiedFilter,
    sortBy: searchSortBy,
    direction: searchDirection,
  }), [
    createdFilter,
    modifiedFilter,
    searchDirection,
    searchFavoriteOnly,
    searchFields,
    searchFolderSelection,
    searchMatchMode,
    searchQuery,
    searchSortBy,
    searchStatuses,
  ]);
  const savedSearchModified = activeSavedSearchId !== null && savedSearchBaseline !== null &&
    searchCriteriaSignature(currentSearchCriteria) !== searchCriteriaSignature(savedSearchBaseline);
  const savedSearchCanSave = !validateDateRange(createdFilter) && !validateDateRange(modifiedFilter) &&
    (!searchQuery.trim() || searchFields.length > 0) && (searchQuery.trim().length > 0 || searchSortBy !== 'relevance') &&
    (createdFilter.period !== 'custom' || Boolean(createdFilter.from || createdFilter.to)) &&
    (modifiedFilter.period !== 'custom' || Boolean(modifiedFilter.from || modifiedFilter.to));
  const isDirty = Boolean(
    selectedDocument &&
      (saveState === 'saving' || title !== titleForEditing(selectedDocument.title) ||
        content !== selectedDocument.content ||
        notes !== selectedDocument.notes ||
        status !== selectedDocument.status ||
        folderId !== selectedDocument.folder_id ||
        favorite !== (selectedDocument.favorite === 1))
  );
  const displayedSaveState: SaveState =
    saveState === 'saving' || saveState === 'error'
      ? saveState
      : isDirty
        ? 'dirty'
        : saveState === 'dirty'
          ? 'saved'
          : saveState;

  latestDraftRef.current = selectedDocument && libraryInfo ? {
    requestContext: editorContextRef.current,
    documentId: selectedDocument.id,
    libraryPath: libraryInfo.path,
    persistedFolderId: selectedDocument.folder_id,
    input: { title, content, notes, status, favorite, folder_id: folderId },
  } : null;
  latestTextExportRef.current = selectedDocument ? { title, content } : null;

  useEffect(() => {
    isDirtyRef.current = isDirty;
  }, [isDirty]);

  useEffect(() => {
    void setDocumentExportAvailable(Boolean(selectedDocument)).catch((availabilityError: unknown) => {
      logRendererError('set-document-export-available', availabilityError);
    });
  }, [selectedDocument]);

  useEffect(() => {
    window.localStorage.setItem(PANE_LAYOUT_STORAGE_KEY, JSON.stringify(paneLayout));
  }, [paneLayout]);

  useEffect(() => {
    const libraryPath = libraryInfo?.path ?? null;
    activeLibraryPathRef.current = libraryPath;
    setActiveSavedSearchId(null);
    setActiveSavedSearchName(null);
    setSavedSearchBaseline(null);
    if (!libraryPath) {
      setSavedSearches([]);
      return;
    }
    void listSavedSearches().then((items) => {
      if (activeLibraryPathRef.current === libraryPath) setSavedSearches(items);
    }).catch((loadError: unknown) => {
      if (activeLibraryPathRef.current === libraryPath) {
        showOperationError('list-saved-searches', loadError, 'Impossible de charger les recherches enregistrées.');
      }
    });
  }, [libraryInfo?.path]);

  const listVisible = catalogVisible || searchResultsVisible;
  const canFindDocument = Boolean(selectedDocument && !listVisible && !confirmDialog && !savedSearchNameDialog);
  useLayoutEffect(() => {
    if (!transferGlobalFocus.current) return;
    transferGlobalFocus.current = false;
    const field = globalSearchRef.current;
    if (field) {
      field.focus();
      field.setSelectionRange(field.value.length, field.value.length);
    }
  }, [listVisible]);

  useEffect(() => {
    void setSearchMenuState({
      activeSavedSearchId,
      modified: savedSearchModified,
      canSave: savedSearchCanSave,
      canFindDocument,
    }).catch((menuError: unknown) => logRendererError('set-search-menu-state', menuError));
  }, [activeSavedSearchId, savedSearchCanSave, savedSearchModified, canFindDocument]);

  useEffect(() => {
    if (!searchResultsVisible) return;
    const requestId = ++searchRequestRef.current;
    const hasText = searchQuery.trim().length > 0;
    if (hasText && searchFields.length === 0) {
      setSearchResults([]);
      setSearchLoading(false);
      setSearchValidationMessage('Choisissez au moins une zone de recherche.');
      return;
    }
    const dateValidationMessage = validateDateRange(createdFilter) ?? validateDateRange(modifiedFilter);
    if (dateValidationMessage) {
      setSearchResults([]);
      setSearchLoading(false);
      setSearchValidationMessage(dateValidationMessage);
      return;
    }

    setSearchValidationMessage(null);
    setSearchLoading(true);
    const naturalSortBy: CatalogSortField = isDateFilterActive(modifiedFilter)
      ? 'updated_at'
      : isDateFilterActive(createdFilter)
        ? 'created_at'
        : 'updated_at';
    const timer = window.setTimeout(() => {
      void searchDocuments({
        query: searchQuery,
        fields: searchFields,
        matchMode: searchMatchMode,
        folderSelection: searchFolderSelection,
        statuses: searchStatuses,
        favoriteOnly: searchFavoriteOnly,
        created: createdFilter,
        modified: modifiedFilter,
        sortBy: hasText ? searchSortBy : searchSortBy === 'relevance' ? naturalSortBy : searchSortBy,
        direction: hasText ? searchDirection : searchSortBy === 'relevance' ? 'desc' : searchDirection,
      }).then((rows) => {
        if (requestId !== searchRequestRef.current) return;
        setSearchResults(rows);
        setError(null);
      }).catch((searchError: unknown) => {
        if (requestId !== searchRequestRef.current) return;
        showOperationError('search-documents', searchError, 'Impossible d’effectuer la recherche.');
      }).finally(() => {
        if (requestId === searchRequestRef.current) setSearchLoading(false);
      });
    }, SEARCH_DEBOUNCE_MS);

    return () => window.clearTimeout(timer);
  }, [
    createdFilter,
    modifiedFilter,
    searchDirection,
    searchFavoriteOnly,
    searchFields,
    searchFolderSelection,
    searchMatchMode,
    searchQuery,
    searchResultsVisible,
    searchSortBy,
    searchStatuses,
  ]);

  const focusEditor = useCallback(() => {
    window.requestAnimationFrame(focusMountedEditor);
  }, []);

  const focusSearch = useCallback(() => {
    documentFindRef.current?.close();
    setPaneLayout((current) => {
      if (current.leftVisible) {
        return current;
      }
      restoreHiddenNavigationAfterSearchRef.current = true;
      return { ...current, leftVisible: true };
    });
    window.requestAnimationFrame(() => globalSearchRef.current?.focus());
  }, []);

  const focusTitle = useCallback(() => {
    window.requestAnimationFrame(() => {
      const titleInput = document.querySelector<HTMLInputElement>('.title-input:not(:disabled)');
      titleInput?.focus();
      titleInput?.select();
    });
  }, []);

  function showOperationError(operation: string, operationError: unknown, fallback: string): void {
    logRendererError(operation, operationError);
    setError(getErrorMessage(operationError, fallback));
  }

  const confirmAction = useCallback(
    async (dialog: Omit<ConfirmDialogState, 'resolve'>) =>
      new Promise<boolean>((resolve) => {
        setConfirmDialog({ ...dialog, resolve });
      }),
    []
  );

  const confirmDiscardUnsavedChanges = useCallback(async (question: string) => {
    if (document.querySelector('.confirm-dialog')) return false;
    if (!isDirtyRef.current) {
      return true;
    }

    const draft = latestDraftRef.current;
    if (!draft) return false;
    return confirmAction({
      guard: { documentId: draft.documentId, libraryPath: draft.libraryPath, requestContext: draft.requestContext, question },
      title: 'Modifications non sauvegardées',
      message: UNSAVED_CHANGES_MESSAGE,
      confirmLabel: 'Continuer sans sauvegarder',
      danger: true,
      focusAfterCancel: true,
    });
  }, [confirmAction]);

  async function confirmMoveToTrash() {
    return new Promise<boolean>((resolve) => {
      setConfirmDialog({
        title: 'Deplacer vers la corbeille',
        message: 'Deplacer ce document vers la corbeille ? Vous pourrez le restaurer ensuite.',
        confirmLabel: 'Deplacer',
        danger: true,
        resolve,
      });
    });
  }

  async function confirmEmptyTrash(count: number) {
    return confirmAction({
      title: 'Vider la corbeille',
      message: `Vider la corbeille ? ${count} document(s) seront supprimes definitivement.`,
      confirmLabel: 'Vider',
      danger: true,
    });
  }

  const verifiedGuard = confirmDialog?.guard?.verified && !isDirty && saveState === 'saved' &&
    snapshotStillTargetsCurrentContext(confirmDialog.guard) ? confirmDialog.guard : null;

  function resolveConfirmation(confirmed: boolean) {
    const dialog = confirmDialog;
    const resolve = dialog?.resolve;
    setConfirmDialog(null);
    resolve?.(confirmed);

    if (!confirmed && dialog?.focusAfterCancel) {
      focusEditor();
    }
  }

  useEffect(() => {
    const removeCloseListener = window.textotheque.onCloseRequested(() => {
      void (async () => {
        try {
          if (await confirmDiscardUnsavedChanges('Fermer Textothèque ?')) {
            setError(null);
            capturePositionRef.current?.();
            await window.textotheque.approveClose();
          }
        } catch (closeError: unknown) {
          showOperationError('approve-close', closeError, "Impossible de fermer l'application.");
        }
      })();
    });

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!isDirtyRef.current) {
        return;
      }

      event.preventDefault();
      event.returnValue = '';
    };

    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      removeCloseListener();
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [confirmDiscardUnsavedChanges]);

  function documentsForView(
    activeDocuments: TextDocument[],
    trashDocuments: TextDocument[],
    view: DocumentView,
    targetFolderId: number | null
  ) {
    if (view === 'trash') {
      return trashDocuments;
    }
    if (view === 'unfiled') {
      return activeDocuments.filter((document) => !document.special_role && document.folder_id === null);
    }
    if (view === 'folder') {
      return targetFolderId === null
        ? []
        : activeDocuments.filter(
            (document) => !document.special_role && document.folder_id === targetFolderId
          );
    }
    return view === 'all'
      ? activeDocuments
      : activeDocuments.filter((document) => !document.special_role);
  }

  function clearAutosaveTimer(): void {
    if (autosaveTimerRef.current) {
      clearTimeout(autosaveTimerRef.current);
      autosaveTimerRef.current = null;
    }
  }

  function invalidateEditorContext(): void {
    clearAutosaveTimer();
    editorContextRef.current += 1;
  }

  async function refreshDocuments(
    nextSelectedId?: number,
    viewOverride: DocumentView = documentView,
    folderOverride: number | null = selectedFolderId
  ) {
    const [nextDocuments, nextDeletedDocuments, nextFolders] = await Promise.all([
      listDocuments(),
      listDeletedDocuments(),
      listFolders(),
    ]);
    setDocuments(nextDocuments);
    setDeletedDocuments(nextDeletedDocuments);
    setFolders(nextFolders);

    const nextCurrentDocuments = documentsForView(nextDocuments, nextDeletedDocuments, viewOverride, folderOverride);

    if (nextCurrentDocuments.length === 0) {
      clearDocument();
      return;
    }

    const targetId = nextSelectedId ?? selectedDocument?.id ?? nextCurrentDocuments[0].id;
    const nextSelected = nextCurrentDocuments.find((document) => document.id === targetId) ?? nextCurrentDocuments[0];
    applyDocument(nextSelected);
  }

  function clearDocument() {
    invalidateEditorContext();
    setSelectedDocument(null);
    setTitle('');
    setContent('');
    setNotes('');
    setStatus('draft');
    setFavorite(false);
    setFolderId(null);
    setSaveState('idle');
  }

  function applyDocument(document: TextDocument) {
    invalidateEditorContext();
    setBranchSelected(false);
    setSelectedDocument(document);
    setTitle(titleForEditing(document.title));
    setContent(document.content);
    setNotes(document.notes);
    setStatus(document.status);
    setFavorite(document.favorite === 1);
    setFolderId(document.folder_id);
    setSaveState('saved');
    setError(null);
  }

  function markDirty() {
    if (selectedDocument) {
      setSaveState(current => current === 'error' || current === 'saving' ? current : 'dirty');
    }
  }

  async function refreshCatalog(options: DocumentCatalogOptions = catalogOptions): Promise<void> {
    const requestId = ++catalogRequestRef.current;
    setCatalogLoading(true);
    try {
      const rows = await listDocumentCatalog(options);
      if (requestId !== catalogRequestRef.current) return;
      setCatalogDocuments(rows);
      setError(null);
    } catch (catalogError: unknown) {
      if (requestId !== catalogRequestRef.current) return;
      showOperationError('load-document-catalog', catalogError, 'Impossible de charger le catalogue.');
    } finally {
      if (requestId === catalogRequestRef.current) setCatalogLoading(false);
    }
  }

  function hideSearchResults(): void {
    searchRequestRef.current += 1;
    searchOrigin.current = null;
    setSearchResultsVisible(false);
    setSearchLoading(false);
  }

  function handleCatalogSort(sortBy: CatalogSortField): void {
    if (searchResultsVisible) {
      setSearchSortBy(sortBy);
      setSearchDirection(searchSortBy === sortBy && searchDirection === 'asc' ? 'desc' : 'asc');
      return;
    }
    const nextOptions: DocumentCatalogOptions = {
      sortBy,
      direction: catalogOptions.sortBy === sortBy && catalogOptions.direction === 'asc' ? 'desc' : 'asc',
    };
    setCatalogOptions(nextOptions);
    void refreshCatalog(nextOptions);
  }

  async function handleChangeDocumentView(nextView: DocumentView, nextFolderId: number | null = null) {
    clearSavedSearchAssociation();
    if (nextView === 'all') {
      setBranchSelected(false);
      if (catalogVisible && documentView === 'all') return;
      hideSearchResults();
      setDocumentView('all');
      setSelectedFolderId(null);
      setCatalogVisible(true);
      setError(null);
      void refreshCatalog(catalogOptions);
      return;
    }

    if (nextView === documentView && nextFolderId === selectedFolderId && !catalogVisible && !searchResultsVisible) {
      setBranchSelected(nextView === 'folder' || nextView === 'unfiled');
      return;
    }

    if (!(await confirmDiscardUnsavedChanges('Changer de vue ?'))) {
      return;
    }

    setError(null);
    try {
      await refreshDocuments(undefined, nextView, nextFolderId);
      setBranchSelected(nextView === 'folder' || nextView === 'unfiled');
      setDocumentView(nextView);
      setSelectedFolderId(nextFolderId);
      setCatalogVisible(false);
      hideSearchResults();
    } catch (loadError: unknown) {
      showOperationError('change-view', loadError, 'Impossible de charger cette vue.');
    }
  }

  async function handleCreateDocument() {
    if (!(await confirmDiscardUnsavedChanges('Créer le nouveau texte ?'))) {
      return;
    }

    const targetFolderId =
      documentView === 'folder'
        ? selectedFolderId
        : selectedDocument && !selectedDocumentIsDeleted
          ? selectedDocument.folder_id
          : null;
    const targetView = targetFolderId === null ? 'unfiled' : 'folder';

    setError(null);
    let document: TextDocument;
    try {
      document = await createDocument(targetFolderId);
    } catch (createError: unknown) {
      showOperationError('create-document', createError, 'Impossible de creer le document.');
      return;
    }

    try {
      await refreshDocuments(document.id, targetView, targetFolderId);
      setDocumentView(targetView);
      setSelectedFolderId(targetFolderId);
      setCatalogVisible(false);
      hideSearchResults();
    } catch (loadError: unknown) {
      showOperationError('refresh-after-create-document', loadError, 'Document cree, mais actualisation impossible.');
      return;
    }
    focusEditor();
  }

  const pendingSpecial = useRef<string | null>(null);
  function openSpecial(role: SpecialDocumentRole) {
    if (!libraryInfo || confirmDialog || savedSearchNameDialog || libraryOperationRef.current ||
        document.querySelector('.help-dialog, .go-to-line')) return;
    const key = preferenceKey + ':' + role;
    if (pendingSpecial.current === key) return;
    pendingSpecial.current = key;
    const existing = documents.find(doc => doc.special_role === role);
    void handleSelectDocument(existing?.id ?? null, 'all', null, undefined, role).finally(() => {
      if (pendingSpecial.current === key) pendingSpecial.current = null;
    });
  }

  const specialButton = <SpecialButton role={lastSpecial}
    active={!listVisible && selectedDocument?.special_role === lastSpecial} onOpen={openSpecial} />;

  async function handleCreateFolder(parentId: number | null) {
    const path = libraryInfo?.path;
    if (creatingFolder.current || !path) return;
    creatingFolder.current = true;
    const generation = libraryGeneration.current;
    const context = editorContextRef.current;
    const valid = () => path === activeLibraryPathRef.current && generation === libraryGeneration.current &&
      context === editorContextRef.current && !libraryOperationRef.current;
    try {
      if (!(await confirmDiscardUnsavedChanges('Créer le dossier ?'))) {
        window.textotheque.diagnosticEvent('folder-cancel');
        return;
      }
      if (!valid()) {
        window.textotheque.diagnosticEvent('folder-stale');
        setError('Le contexte a changé. Création annulée.');
        return;
      }
      const draft = latestDraftRef.current;
      setError(null);
      let folder: Folder;
      try {
        folder = await createFolder(parentId, path);
      } catch (failure) {
        showOperationError('create-folder', failure, 'Création impossible. Vérifiez la bibliothèque et le dossier parent.');
        return;
      }
      try {
        const [rows, library] = await Promise.all([listFolders(), getLibraryInfo()]);
        const latest = latestDraftRef.current;
        if (!valid() || library.path !== path || (draft && latest && !sameDocumentInput(draft.input, latest.input)) ||
            folder.parent_id !== parentId || !rows.some(row => row.id === folder.id && row.parent_id === parentId)) {
          throw Error();
        }
        flushSync(() => {
          setFolders(rows);
          clearDocument();
          setBranchSelected(true);
          setDocumentView('folder');
          setSelectedFolderId(folder.id);
          setCatalogVisible(false);
          hideSearchResults();
          reveal(n => n+1);
        });
        const row = document.querySelector('.folder-row[data-folder-id="'+folder.id+'"] .folder-button.selected');
        const viewport = row?.closest('.navigation-scroll-region')?.getBoundingClientRect();
        const bounds = row?.getBoundingClientRect();
        if (!row || !bounds?.width || !viewport || getComputedStyle(row).visibility !== 'visible' ||
            bounds.top < viewport.top-1 || bounds.bottom > viewport.bottom+1) throw Error();
        window.textotheque.diagnosticEvent('folder-created');
      } catch {
        window.textotheque.diagnosticEvent('folder-display');
        setError('Dossier créé, mais affichage impossible. Vérifiez la bibliothèque avant de réessayer.');
      }
    } finally { creatingFolder.current = false; }
  }

  async function handleRenameFolder(id: number, name: string) {
    setError(null);
    try {
      await renameFolder(id, name);
    } catch (renameError: unknown) {
      showOperationError('rename-folder', renameError, 'Impossible de renommer le dossier.');
      return;
    }

    try {
      setFolders(await listFolders());
    } catch (loadError: unknown) {
      showOperationError('refresh-after-rename-folder', loadError, 'Dossier renomme, mais actualisation impossible.');
    }
  }

  async function handleDeleteFolder(folder: Folder) {
    const path = libraryInfo?.path;
    if (!path) return;
    if (folders.some(child => child.parent_id === folder.id) ||
        documents.some(doc => doc.folder_id === folder.id)) {
      setError('Le dossier doit être vide avant d’être supprimé.');
      return;
    }
    if (!(await confirmAction({
      title: 'Supprimer le dossier', message: `Supprimer définitivement le dossier « ${folder.name} » ?`,
      confirmLabel: 'Supprimer', danger: true,
    }))) return;
    try {
      await deleteEmptyFolder(folder.id, path);
      if (activeLibraryPathRef.current !== path) return;
      setFolders(current => current.filter(item => item.id !== folder.id));
      setDeletedDocuments(current => current.map(doc => doc.folder_id === folder.id ? { ...doc, folder_id: null } : doc));
      if (selectedFolderId === folder.id) {
        setBranchSelected(false);
        setSelectedFolderId(null);
        setDocumentView('navigation');
      }
      setError(null);
    } catch (failure) {
      showOperationError('delete-folder', failure, 'Impossible de supprimer le dossier.');
    }
  }

  async function handleDocumentAction(doc: TextDocument, view: DocumentView, action: 'rename' | 'trash' | 'restore') {
    if (!(await handleSelectDocument(doc.id, view, view === 'folder' ? doc.folder_id : null))) return;
    if (action === 'rename' && !doc.deleted_at) focusTitle();
    if (action === 'trash') await handleTrashCurrentDocument(doc, view, doc.folder_id);
    if (action === 'restore') await handleRestoreCurrentDocument(doc);
  }

  async function handleSelectDocument(
    id: number | null,
    nextView?: DocumentView,
    nextFolderId?: number | null,
    command?: Extract<FileMenuAction, { action: 'open-document' }>,
    requestedRole?: SpecialDocumentRole
  ): Promise<boolean> {
    const path = libraryInfo?.path;
    const context = editorContextRef.current;
    const generation = libraryGeneration.current;
    const request = ++selectionRequest.current;
    const valid = () => context === editorContextRef.current && path === activeLibraryPathRef.current &&
      request === selectionRequest.current && !libraryOperationRef.current;
    const current = id !== null && id === selectedDocument?.id;
    const role = requestedRole ?? documents.find(row => row.id === id)?.special_role ?? null;
    let operation = command?.operation;
    const finish = (result: 'visible' | 'failed' | 'cancelled') => {
      if (operation) window.textotheque.finishFileOpen(operation, result);
      return result === 'visible';
    };
    if (!path || (command && command.libraryPath !== path)) {
      setError('Cette entrée ne correspond plus à la bibliothèque active.');
      return finish('failed');
    }
    if (role && !command) {
      try {
        operation = await beginSpecial(role, path, id);
      } catch {
        if (valid()) setError('Impossible de vérifier le document spécial.');
        return false;
      }
      if (!valid()) return finish('failed');
    }
    if (!current && !(await confirmDiscardUnsavedChanges('Continuer vers l’autre document ?'))) return finish('cancelled');
    if (!valid()) return finish('failed');

    const draft = latestDraftRef.current;
    let target: TextDocument | null;
    try {
      if (role && !command && operation) {
        const result = await getOrCreateSpecialDocument(role, path, operation, current);
        target = current ? selectedDocument : result;
      } else if (id === null) {
        return finish('failed');
      } else if (current) {
        // Validate the menu entry without fetching or replacing the live draft.
        if (command) await selectDocument(id, path, command.operation, true);
        target = selectedDocument;
      } else {
        target = nextView === 'trash' ? await getDocument(id) : await selectDocument(id, path, command?.operation);
      }
      const draftChanged = !current && draft && latestDraftRef.current &&
        !sameDocumentInput(draft.input, latestDraftRef.current.input);
      // A newer selection or edit can cancel navigation after SQLite committed.
      // Keep just the new row, never replace an existing row or cross a library switch.
      if (!valid() || draftChanged) {
        if (id === null && target && target.special_role === role && target.deleted_at === null &&
            generation === libraryGeneration.current && path === activeLibraryPathRef.current) {
          const created = target;
          setDocuments(rows => rows.some(row => row.id === created.id || row.special_role === role)
            ? rows : [created, ...rows]);
        }
        if (!valid()) return finish('failed');
        setError('Le texte a changé pendant l’ouverture. Réessayez.');
        return finish('failed');
      }
      if (!target || (id !== null && target.id !== id) || (target.special_role ?? null) !== role || Boolean(target.deleted_at) !== (nextView === 'trash')) {
        throw new Error('Ce document n’est plus disponible.');
      }
    } catch (error) {
      if (valid()) {
        if (command) setError('Impossible d’ouvrir ce document. Vérifiez la bibliothèque et la Corbeille.');
        else showOperationError('select-document', error, 'Impossible de charger le document.');
      }
      return finish('failed');
    }

    const opened = target;
    const show = () => {
      reveal(n => n+1);
      if (role) setSpecialChoice({ key: preferenceKey, role });
      if (command || role) {
        setDocumentView(role ? 'all' : opened.folder_id === null ? 'unfiled' : 'folder');
        setSelectedFolderId(role ? null : opened.folder_id);
      } else if (nextView) {
        setDocumentView(nextView);
        setSelectedFolderId(nextFolderId ?? null);
      }
      setBranchSelected(false);
      setCatalogVisible(false);
      hideSearchResults();
      if (!current) {
        applyDocument(opened);
        if (!opened.deleted_at) setDocuments(rows => id === null ? [opened, ...rows] :
          rows.map(row => row.id === id ? opened : row));
      }
    };
    if (!operation) {
      show();
      if (!current) focusEditor();
      return true;
    }

    // Check the mounted editor and split button before committing the preference.
    flushSync(show);
    const editor = document.querySelector<HTMLTextAreaElement>('.content-editor');
    const active = latestDraftRef.current;
    const button = document.querySelector<HTMLButtonElement>('.todo-toolbar-button');
    const expected = current ? active?.input.content : opened.content;
    const expectedTitle = current ? active?.input.title : titleForEditing(opened.title);
    const titleField = document.querySelector<HTMLInputElement>('.title-input');
    editor?.focus({ preventScroll: true });
    if (!editor?.getClientRects().length || getComputedStyle(editor).visibility !== 'visible' ||
        editor.readOnly || document.activeElement !== editor || editor.dataset.documentId !== String(opened.id) ||
        active?.documentId !== opened.id || active.libraryPath !== path ||
        !titleField || titleField.value !== expectedTitle || active.input.title !== expectedTitle ||
        editor.value !== expected?.replace(/\r\n?/g, '\n') ||
        (role && (!button?.getClientRects().length || getComputedStyle(button).visibility !== 'visible' || button.dataset.role !== role ||
          button.getAttribute('aria-pressed') !== 'true' || button.textContent !== specialTitles[role]))) {
      if (role) setSpecialChoice(specialChoice);
      setError('L’affichage du document n’a pas pu être confirmé.');
      return finish('failed');
    }
    if (role) {
      try {
        localStorage.setItem(preferenceKey, role);
        if (localStorage.getItem(preferenceKey) !== role) throw new Error();
      } catch { window.textotheque.diagnosticEvent('special-memory'); }
    }
    return finish('visible');
  }

  function captureCurrentSaveSnapshot(): DocumentSaveSnapshot | null {
    const draft = latestDraftRef.current;
    return draft ? { ...draft, input: { ...draft.input } } : null;
  }

  function snapshotStillTargetsCurrentContext(snapshot: SaveTarget): boolean {
    return editorContextRef.current === snapshot.requestContext &&
      latestDraftRef.current?.documentId === snapshot.documentId &&
      latestDraftRef.current.libraryPath === snapshot.libraryPath;
  }

  async function persistCurrentDocument(snapshot: DocumentSaveSnapshot) {
    const requestId = ++nextSaveRequestRef.current;
    setSaveState('saving');
    setError(null);

    let saved: TextDocument;
    try {
      saved = await saveDocument(snapshot.documentId, snapshot.input, snapshot.libraryPath);
      if (saved.id !== snapshot.documentId || saved.deleted_at != null || !sameDocumentInput(
        { ...snapshot.input, title: snapshot.input.title.trim() }, { ...saved, favorite: saved.favorite === 1 }
      )) throw new Error('Réponse de sauvegarde non conforme. Brouillon conservé.');
    } catch (saveError: unknown) {
      if (!snapshotStillTargetsCurrentContext(snapshot) || requestId !== nextSaveRequestRef.current) return;
      setSaveState('error');
      showOperationError(
        'save-document',
        saveError,
        snapshot.input.folder_id !== snapshot.persistedFolderId
          ? 'Impossible d’affecter ce document à ce dossier. Vérifiez le dossier puis réessayez avec Ctrl+S.'
          : 'Impossible de sauvegarder le document. Vérifiez le brouillon puis réessayez avec Ctrl+S.'
      );
      return;
    }

    if (!snapshotStillTargetsCurrentContext(snapshot) || requestId !== nextSaveRequestRef.current) return;

    setSelectedDocument(saved);
    setDocuments((current) => current.map((document) => document.id === saved.id ? saved : document));
    setError(null);

    const currentDraft = latestDraftRef.current;
    const currentMatchesSnapshot = Boolean(currentDraft && sameDocumentInput(currentDraft.input, snapshot.input));
    if (currentMatchesSnapshot) {
      setTitle(titleForEditing(saved.title));
      setConfirmDialog(dialog => {
        const guard = dialog?.guard;
        if (!dialog || !guard || guard.requestContext !== snapshot.requestContext ||
            guard.documentId !== snapshot.documentId || guard.libraryPath !== snapshot.libraryPath) return dialog;
        return { ...dialog, guard: { ...guard, verified: true } };
      });
    }

    if (currentMatchesSnapshot && (documentView === 'folder' || documentView === 'unfiled')) {
      if (saved.folder_id === null) {
        setDocumentView('unfiled');
        setSelectedFolderId(null);
      } else {
        setDocumentView('folder');
        setSelectedFolderId(saved.folder_id);
      }
    }

    setSaveState(currentMatchesSnapshot ? 'saved' : 'dirty');
  }

  async function handleSave() {
    clearAutosaveTimer();
    const snapshot = captureCurrentSaveSnapshot();
    if (!snapshot || selectedDocumentIsDeleted) return;
    await persistCurrentDocument(snapshot);
  }

  useEffect(() => {
    clearAutosaveTimer();
    if (!isDirty || !selectedDocument || selectedDocumentIsDeleted || !libraryInfo || saveState === 'saving' || saveState === 'error') {
      return;
    }

    const snapshot = captureCurrentSaveSnapshot();
    if (!snapshot) return;
    autosaveTimerRef.current = setTimeout(() => {
      autosaveTimerRef.current = null;
      void persistCurrentDocument(snapshot);
    }, AUTOSAVE_DELAY_MS);

    return clearAutosaveTimer;
  }, [content, favorite, folderId, isDirty, libraryInfo?.path, notes, saveState, selectedDocument?.id, selectedDocumentIsDeleted, status, title]);

  async function handleBackupLibrary() {
    if (isDirtyRef.current) {
      setError('Sauvegardez le document avant de créer une copie de la bibliothèque.');
      return;
    }
    setError(null);
    setLibraryNotice(null);
    setLibraryBackupState('saving');
    try {
      const result = await backupLibrary();
      if (result.canceled) {
        setLibraryBackupState('idle');
        return;
      }
      if (result.error === 'same-source') {
        setLibraryBackupState('idle');
        setError('La sauvegarde doit utiliser un fichier différent de la bibliothèque courante.');
        return;
      }
      setLibraryBackupState('success');
      setLibraryNotice(`Sauvegarde créée : ${result.fileName ?? 'copie SQLite'}.`);
    } catch (backupError: unknown) {
      setLibraryBackupState('idle');
      showOperationError('backup-library', backupError, 'Impossible de créer la sauvegarde de la bibliothèque.');
    }
  }

  async function handleExportTextDocument(snapshot: TextExportDraft) {
    try {
      const result = await exportTextDocument(snapshot);
      if (result.canceled) return;
      setError(null);
      setLibraryNotice(`Export texte créé : ${result.fileName ?? 'fichier texte'}.`);
    } catch (exportError: unknown) {
      showOperationError('export-text-document', exportError, 'Impossible d’exporter ce document.');
    }
  }

  function migrationMessage(inspection: LibraryInspection): string {
    if (inspection.applicationId === 0 && inspection.userVersion === libraryInfo?.userVersion) {
      return 'Cette ancienne bibliothèque Textothèque doit être adoptée avant ouverture. Une copie de sauvegarde sera créée automatiquement.';
    }
    return 'Cette bibliothèque utilise un ancien format Textothèque et doit être mise à jour avant ouverture. Une copie de sauvegarde sera créée automatiquement.';
  }

  async function confirmLibraryMigration(inspection: LibraryInspection): Promise<boolean> {
    return confirmAction({
      title: inspection.applicationId === 0 ? 'Ancienne bibliothèque Textothèque' : 'Migration nécessaire',
      message: migrationMessage(inspection),
      confirmLabel: 'Migrer et ouvrir',
    });
  }

  function showLibraryOpenResultError(result: LibraryOpenResult): void {
    const messages: Partial<Record<LibraryOpenResult['status'], string>> = {
      'too-new': 'Cette bibliothèque est plus récente que cette version de Textothèque.',
      foreign: 'Cette bibliothèque appartient à une autre application.',
      invalid: 'Ce fichier ne contient pas une bibliothèque Textothèque valide.',
      'backup-failed': 'Impossible de créer la sauvegarde nécessaire à la migration.',
      'migration-failed': 'Impossible de migrer cette bibliothèque.',
      'open-failed': 'Impossible d’ouvrir cette bibliothèque.',
    };
    setError(messages[result.status] ?? 'Impossible d’ouvrir cette bibliothèque.');
  }

  function clearWorkspaceForLibrarySwitch(nextLibrary: LibraryInfo): void {
    libraryGeneration.current += 1;
    invalidateEditorContext();
    setDocuments([]);
    setCatalogDocuments([]);
    setCatalogVisible(false);
    searchRequestRef.current += 1;
    setSearchResults([]);
    searchOrigin.current = null;
    setSearchResultsVisible(false);
    setSearchLoading(false);
    setSearchValidationMessage(null);
    setAdvancedSearchExpanded(false);
    clearSavedSearchAssociation();
    setSavedSearches([]);
    setSavedSearchNameDialog(null);
    setDeletedDocuments([]);
    setFolders([]);
    setBranchSelected(false);
    setEditingFolderId(null);
    setDocumentView('navigation');
    setSelectedFolderId(null);
    setSelectedDocument(null);
    setTitle('');
    setContent('');
    setNotes('');
    setStatus('draft');
    setFavorite(false);
    setFolderId(null);
    setSaveState('idle');
    setSearchQuery('');
    setSearchFields(['title', 'content', 'notes']);
    setSearchMatchMode('all');
    setSearchFolderSelection({ folderIds: [], includeUnclassified: false });
    setSearchStatuses([]);
    setSearchFavoriteOnly(false);
    setCreatedFilter(emptyDateFilter());
    setModifiedFilter(emptyDateFilter());
    setSearchSortBy('relevance');
    setSearchDirection('asc');
    restoreHiddenNavigationAfterSearchRef.current = false;
    window.localStorage.removeItem(EXPANDED_FOLDERS_STORAGE_KEY);
    setLibraryInfo(nextLibrary);
  }

  async function finishLibrarySwitch(result: LibraryOpenResult): Promise<void> {
    if (!result.library) {
      throw new Error('La bibliothèque ouverte ne fournit pas ses informations.');
    }
    clearWorkspaceForLibrarySwitch(result.library);
    const [nextDocuments, nextDeletedDocuments, nextFolders] = await Promise.all([
      listDocuments(),
      listDeletedDocuments(),
      listFolders(),
    ]);
    setDocuments(nextDocuments);
    setDeletedDocuments(nextDeletedDocuments);
    setFolders(nextFolders);
    setLibraryNotice(`Bibliothèque ouverte : ${result.library.fileName}.`);
  }

  async function handleOpenLibrary(knownPath?: string) {
    if (libraryOperationRef.current) return;
    if (!(await confirmDiscardUnsavedChanges('Ouvrir une autre bibliothèque ?'))) {
      return;
    }

    libraryOperationRef.current = true;
    setError(null);
    setLibraryNotice(null);
    setLibraryOpenState('choosing');
    let selection: LibraryOpenResult;
    try {
      selection = knownPath ? await inspectLibrary(knownPath) : await chooseOpenLibrary();
    } catch (openError: unknown) {
      setLibraryOpenState('idle');
      libraryOperationRef.current = false;
      showOperationError('choose-library', openError, 'Impossible d’ouvrir le sélecteur de bibliothèque.');
      return;
    }

    if (selection.status === 'canceled') {
      setLibraryOpenState('idle');
      libraryOperationRef.current = false;
      return;
    }
    if (selection.status === 'same') {
      setLibraryOpenState('idle');
      libraryOperationRef.current = false;
      setLibraryNotice('Cette bibliothèque est déjà ouverte.');
      return;
    }
    if (selection.status === 'too-new' || selection.status === 'foreign' || selection.status === 'invalid') {
      setLibraryOpenState('idle');
      libraryOperationRef.current = false;
      showLibraryOpenResultError(selection);
      return;
    }

    let migrationApproved = false;
    if (selection.status === 'needs-migration') {
      setLibraryOpenState('idle');
      if (!selection.inspection || !(await confirmLibraryMigration(selection.inspection))) {
        libraryOperationRef.current = false;
        return;
      }
      migrationApproved = true;
    }

    setLibraryOpenState('opening');
    try {
      let result = await openLibrary(selection.inspection!.path, migrationApproved);
      if (result.status === 'needs-migration' && !migrationApproved && result.inspection) {
        setLibraryOpenState('idle');
        if (!(await confirmLibraryMigration(result.inspection))) {
          return;
        }
        setLibraryOpenState('opening');
        result = await openLibrary(result.inspection.path, true);
      }
      if (result.status === 'same') {
        setLibraryNotice('Cette bibliothèque est déjà ouverte.');
        return;
      }
      if (result.status !== 'opened') {
        showLibraryOpenResultError(result);
        return;
      }
      await finishLibrarySwitch(result);
    } catch (openError: unknown) {
      showOperationError('open-library', openError, 'Impossible d’ouvrir cette bibliothèque.');
    } finally {
      setLibraryOpenState('idle');
      libraryOperationRef.current = false;
    }
  }

  async function handleNewLibrary() {
    if (libraryOperationRef.current) return;
    if (!(await confirmDiscardUnsavedChanges('Créer une bibliothèque ?'))) return;

    libraryOperationRef.current = true;
    setError(null);
    setLibraryNotice(null);
    setLibraryOpenState('choosing');
    try {
      const selection = await chooseCreateLibrary();
      if (selection.status === 'canceled') return;
      if (selection.status === 'exists' || !selection.path) {
        setError('Ce fichier existe déjà. Utilisez « Ouvrir une bibliothèque… » pour travailler avec cette bibliothèque.');
        return;
      }
      setLibraryOpenState('opening');
      const result = await createLibrary(selection.path);
      if (result.status === 'exists') {
        setError('Ce fichier existe déjà. Utilisez « Ouvrir une bibliothèque… » pour travailler avec cette bibliothèque.');
        return;
      }
      if (result.status !== 'created' || !result.library) {
        setError('Impossible de créer cette bibliothèque.');
        return;
      }
      await finishLibrarySwitch({ status: 'opened', inspection: null, library: result.library, backupPath: null });
      setLibraryNotice(`Bibliothèque créée : ${result.library.fileName}.`);
    } catch (createError: unknown) {
      showOperationError('create-library', createError, 'Impossible de créer cette bibliothèque.');
    } finally {
      setLibraryOpenState('idle');
      libraryOperationRef.current = false;
    }
  }

  useEffect(() => window.textotheque.onLibraryMenuAction((menuAction: LibraryMenuAction) => {
    if (menuAction.action === 'new') void handleNewLibrary();
    if (menuAction.action === 'open') void handleOpenLibrary();
    if (menuAction.action === 'known') void handleOpenLibrary(menuAction.path);
    if (menuAction.action === 'backup') void handleBackupLibrary();
  }));

  useEffect(() => window.textotheque.onFileMenuAction((menuAction) => {
    if (confirmDialog || savedSearchNameDialog || editingFolderId !== null || libraryOperationRef.current ||
        document.querySelector('.help-dialog, .go-to-line')) {
      if (menuAction.action === 'open-document') window.textotheque.finishFileOpen(menuAction.operation, 'failed');
      return;
    }
    switch (menuAction.action) {
      case 'open-todo':
        openSpecial('todo');
        break;
      case 'export-text': {
        const snapshot = latestTextExportRef.current;
        if (snapshot) void handleExportTextDocument({ ...snapshot });
        break;
      }
      case 'open-document':
        if (menuAction.operation && Number.isSafeInteger(menuAction.id)) {
          void handleSelectDocument(menuAction.id, undefined, undefined, menuAction);
        }
        break;
      case 'unavailable':
        setError('Ce document n’est plus disponible dans la bibliothèque active.');
        break;
    }
  }));

  useEffect(() => window.textotheque.onSearchMenuAction((menuAction: SearchMenuAction) => {
    if (menuAction.action === 'find-document' && canFindDocument) documentFindRef.current?.open();
    if (menuAction.action === 'focus') focusSearch();
    if (menuAction.action === 'advanced') showAdvancedSearch();
    if (menuAction.action === 'save-as') showSaveSavedSearchDialog();
    if (menuAction.action === 'update') void handleUpdateSavedSearch();
    if (menuAction.action === 'rename') showRenameSavedSearchDialog();
    if (menuAction.action === 'delete') void handleDeleteSavedSearch();
    if (menuAction.action === 'open') void handleOpenSavedSearch(menuAction.id);
  }));

  const explorerDocument = !listVisible && !branchSelected ? selectedDocument : null;
  function currentEditTarget(): EditTarget {
    if (explorerDocument?.deleted_at) return 'deleted';
    if (explorerDocument?.special_role) return 'special';
    if (explorerDocument) return 'document';
    if (!listVisible && branchSelected && documentView === 'folder' && selectedFolder) return 'folder';
    return 'none';
  }
  const editTarget = confirmDialog || savedSearchNameDialog || libraryOpenState !== 'idle' ? 'none' : currentEditTarget();
  useEffect(() => {
    void window.textotheque.setEditTarget(editTarget).catch(error => logRendererError('edit-menu', error));
  }, [editTarget]);
  useEffect(() => window.textotheque.onEditAction(action => {
    if (editTarget === 'folder' && selectedFolder) {
      if (action === 'rename') {
        setPaneLayout(current => ({ ...current, leftVisible: true }));
        setEditingFolderId(selectedFolder.id);
      }
      if (action === 'delete-folder') void handleDeleteFolder(selectedFolder);
    } else if (editTarget === 'document' || editTarget === 'special') {
      if (action === 'rename') focusTitle();
      if (action === 'trash' && editTarget === 'document') void handleTrashCurrentDocument();
    } else if (editTarget === 'deleted' && action === 'restore') {
      void handleRestoreCurrentDocument();
    }
  }));

  async function handleTrashCurrentDocument(
    target = selectedDocument, view = documentView, contextFolderId = selectedFolderId
  ) {
    if (!target || target.deleted_at) {
      return;
    }
    if (target.special_role) {
      setError('Ce texte est un document permanent et ne peut pas être placé dans la corbeille.');
      return;
    }

    if (target.id === selectedDocument?.id && isDirty) {
      setError('Sauvegardez ou annulez les modifications avant de deplacer ce document vers la corbeille.');
      focusEditor();
      return;
    }

    if (!(await confirmMoveToTrash())) {
      return;
    }

    setError(null);
    try {
      await trashDocument(target.id);
    } catch (trashError: unknown) {
      showOperationError('trash-document', trashError, 'Impossible de deplacer le document vers la corbeille.');
      return;
    }

    try {
      await refreshDocuments(undefined, view, contextFolderId);
    } catch (loadError: unknown) {
      showOperationError('refresh-after-trash-document', loadError, 'Document deplace, mais actualisation impossible.');
    }
  }

  async function handleRestoreCurrentDocument(target = selectedDocument) {
    if (!target?.deleted_at) {
      return;
    }

    setError(null);
    let restored: TextDocument;
    try {
      restored = await restoreDocument(target.id);
    } catch (restoreError: unknown) {
      showOperationError('restore-document', restoreError, 'Impossible de restaurer le document.');
      return;
    }

    try {
      await refreshDocuments(restored.id, 'all', null);
      setDocumentView('all');
      setSelectedFolderId(null);
      setCatalogVisible(false);
      hideSearchResults();
    } catch (loadError: unknown) {
      showOperationError('refresh-after-restore-document', loadError, 'Document restaure, mais actualisation impossible.');
      return;
    }
    focusEditor();
  }

  async function handleEmptyTrash() {
    if (documentView !== 'trash' || deletedDocuments.length === 0) {
      return;
    }

    if (!(await confirmEmptyTrash(deletedDocuments.length))) {
      return;
    }

    setError(null);
    try {
      await emptyTrash();
    } catch (emptyError: unknown) {
      showOperationError('empty-trash', emptyError, 'Impossible de vider la corbeille.');
      return;
    }

    try {
      await refreshDocuments(undefined, 'trash', null);
    } catch (loadError: unknown) {
      showOperationError('refresh-after-empty-trash', loadError, 'Corbeille videe, mais actualisation impossible.');
    }
  }

  function clearSearchAndReturnToNavigation() {
    setBranchSelected(false);
    clearSavedSearchAssociation();
    hideSearchResults();
    setSearchQuery('');
    setSearchFolderSelection({ folderIds: [], includeUnclassified: false });
    setSearchStatuses([]);
    setSearchFavoriteOnly(false);
    setCreatedFilter(emptyDateFilter());
    setModifiedFilter(emptyDateFilter());
    setSearchResults([]);
    setSearchValidationMessage(null);
    setAdvancedSearchExpanded(false);
    setCatalogVisible(false);
    if (!selectedDocument || selectedDocument.deleted_at) {
      setDocumentView('navigation');
      setSelectedFolderId(null);
    } else if (selectedDocument.folder_id === null) {
      setDocumentView('unfiled');
      setSelectedFolderId(null);
    } else {
      setDocumentView('folder');
      setSelectedFolderId(selectedDocument.folder_id);
    }

    restoreNavigationAfterSearch();
  }

  function restoreNavigationAfterSearch(): void {
    if (restoreHiddenNavigationAfterSearchRef.current) {
      restoreHiddenNavigationAfterSearchRef.current = false;
      setPaneLayout((current) => ({ ...current, leftVisible: false }));
    }
  }

  function naturalStructuredSort(
    created: SearchDateFilter = createdFilter,
    modified: SearchDateFilter = modifiedFilter
  ): CatalogSortField {
    if (isDateFilterActive(modified)) return 'updated_at';
    if (isDateFilterActive(created)) return 'created_at';
    return 'updated_at';
  }

  function activateStructuredSearch(): void {
    if (!searchResultsVisible) {
      searchOrigin.current = { documentId: catalogVisible ? null : selectedDocument?.id ?? null };
    }
    setSearchResultsVisible(true);
    setAdvancedSearchExpanded(true);
    setCatalogVisible(false);
  }

  function resetSortForCriteria(created = createdFilter, modified = modifiedFilter): void {
    if (searchQuery.trim()) return;
    setSearchSortBy(naturalStructuredSort(created, modified));
    setSearchDirection('desc');
  }

  function clearSavedSearchAssociation(): void {
    setActiveSavedSearchId(null);
    setActiveSavedSearchName(null);
    setSavedSearchBaseline(null);
  }

  async function refreshSavedSearchList(expectedLibraryPath: string): Promise<void> {
    const items = await listSavedSearches();
    if (activeLibraryPathRef.current === expectedLibraryPath) setSavedSearches(items);
  }

  function applySavedSearchDefinition(definition: SavedSearchDefinition): void {
    const criteria = criteriaFromSavedSearch(definition);
    searchRequestRef.current += 1;
    setSearchQuery(criteria.query);
    setSearchFields(criteria.fields);
    setSearchMatchMode(criteria.matchMode);
    setSearchFolderSelection(criteria.folderSelection);
    setSearchStatuses(criteria.statuses);
    setSearchFavoriteOnly(criteria.favoriteOnly);
    setCreatedFilter(criteria.created);
    setModifiedFilter(criteria.modified);
    setSearchSortBy(criteria.sortBy);
    setSearchDirection(criteria.direction);
    setSearchValidationMessage(null);
    activateStructuredSearch();
    setActiveSavedSearchId(definition.id);
    setActiveSavedSearchName(definition.name);
    setSavedSearchBaseline(criteria);
  }

  async function handleOpenSavedSearch(id: number): Promise<void> {
    const expectedLibraryPath = activeLibraryPathRef.current;
    if (!expectedLibraryPath) return;
    try {
      const definition = await getSavedSearch(id);
      if (activeLibraryPathRef.current !== expectedLibraryPath) return;
      if (!definition) {
        setError('Cette recherche enregistrée est introuvable.');
        await refreshSavedSearchList(expectedLibraryPath);
        return;
      }
      setError(null);
      applySavedSearchDefinition(definition);
    } catch (loadError: unknown) {
      if (activeLibraryPathRef.current === expectedLibraryPath) {
        showOperationError('open-saved-search', loadError, 'Impossible de charger cette recherche enregistrée.');
      }
    }
  }

  function showSaveSavedSearchDialog(): void {
    if (!savedSearchCanSave) {
      setError('Corrigez les critères de recherche avant de les enregistrer.');
      return;
    }
    setSavedSearchNameDialog({
      mode: 'save-as',
      title: activeSavedSearchId === null ? 'Enregistrer la recherche' : 'Enregistrer la recherche sous',
      confirmLabel: 'Enregistrer',
      value: activeSavedSearchId === null ? '' : `${activeSavedSearchName ?? 'Recherche'} — copie`,
      submitting: false,
    });
  }

  function showRenameSavedSearchDialog(): void {
    if (activeSavedSearchId === null || !activeSavedSearchName) return;
    setSavedSearchNameDialog({
      mode: 'rename',
      title: 'Renommer la recherche',
      confirmLabel: 'Renommer',
      value: activeSavedSearchName,
      submitting: false,
    });
  }

  async function submitSavedSearchNameDialog(): Promise<void> {
    const dialog = savedSearchNameDialog;
    const expectedLibraryPath = activeLibraryPathRef.current;
    const name = dialog?.value.trim() ?? '';
    if (!dialog || !expectedLibraryPath || dialog.submitting) return;
    if (name.length < 1 || name.length > 120) {
      setError('Le nom de la recherche doit contenir entre 1 et 120 caractères.');
      return;
    }
    setSavedSearchNameDialog({ ...dialog, submitting: true });
    try {
      const definition = dialog.mode === 'save-as'
        ? await createSavedSearch({ ...currentSearchCriteria, name }, expectedLibraryPath)
        : activeSavedSearchId === null
          ? null
          : await renameSavedSearch(activeSavedSearchId, name, expectedLibraryPath);
      if (activeLibraryPathRef.current !== expectedLibraryPath || !definition) return;
      await refreshSavedSearchList(expectedLibraryPath);
      setActiveSavedSearchId(definition.id);
      setActiveSavedSearchName(definition.name);
      setSavedSearchBaseline(criteriaFromSavedSearch(definition));
      setSavedSearchNameDialog(null);
      setError(null);
    } catch (saveError: unknown) {
      if (activeLibraryPathRef.current === expectedLibraryPath) {
        setSavedSearchNameDialog((current) => current ? { ...current, submitting: false } : null);
        showOperationError(
          dialog.mode === 'save-as' ? 'create-saved-search' : 'rename-saved-search',
          saveError,
          dialog.mode === 'save-as'
            ? 'Impossible d’enregistrer cette recherche. Vérifiez que son nom est unique.'
            : 'Impossible de renommer cette recherche. Vérifiez que son nom est unique.'
        );
      }
    }
  }

  async function handleUpdateSavedSearch(): Promise<void> {
    const id = activeSavedSearchId;
    const expectedLibraryPath = activeLibraryPathRef.current;
    if (id === null || !expectedLibraryPath || !savedSearchModified || !savedSearchCanSave) return;
    try {
      const definition = await updateSavedSearch(id, currentSearchCriteria, expectedLibraryPath);
      if (activeLibraryPathRef.current !== expectedLibraryPath) return;
      await refreshSavedSearchList(expectedLibraryPath);
      setActiveSavedSearchName(definition.name);
      setSavedSearchBaseline(criteriaFromSavedSearch(definition));
      setError(null);
    } catch (updateError: unknown) {
      if (activeLibraryPathRef.current === expectedLibraryPath) {
        showOperationError('update-saved-search', updateError, 'Impossible de mettre à jour cette recherche enregistrée.');
      }
    }
  }

  async function handleDeleteSavedSearch(): Promise<void> {
    const id = activeSavedSearchId;
    const name = activeSavedSearchName;
    const expectedLibraryPath = activeLibraryPathRef.current;
    if (id === null || !name || !expectedLibraryPath) return;
    if (!(await confirmAction({
      title: 'Supprimer la recherche enregistrée',
      message: `Supprimer la recherche enregistrée « ${name} » ?`,
      confirmLabel: 'Supprimer',
      danger: true,
    }))) return;
    try {
      await deleteSavedSearch(id, expectedLibraryPath);
      if (activeLibraryPathRef.current !== expectedLibraryPath) return;
      await refreshSavedSearchList(expectedLibraryPath);
      clearSavedSearchAssociation();
      setError(null);
    } catch (deleteError: unknown) {
      if (activeLibraryPathRef.current === expectedLibraryPath) {
        showOperationError('delete-saved-search', deleteError, 'Impossible de supprimer cette recherche enregistrée.');
      }
    }
  }

  function handleSearchChange(value: string) {
    if (document.activeElement === globalSearchRef.current &&
        ((!listVisible && value.trim()) || (listVisible && !value.trim() && searchQuery.trim() && !hasStructuredSearchFilters))) {
      transferGlobalFocus.current = true;
    }
    if (!value.trim() && searchQuery.trim() && !hasStructuredSearchFilters) {
      clearSearchAndReturnToNavigation();
      return;
    }

    setSearchQuery(value);
    setSearchSortBy(value.trim() ? 'relevance' : naturalStructuredSort());
    setSearchDirection(value.trim() ? 'asc' : 'desc');
    if (value.trim() || hasStructuredSearchFilters) activateStructuredSearch();
    else hideSearchResults();
    if (value.trim()) {
      setPaneLayout((current) => {
        if (current.leftVisible) {
          return current;
        }
        restoreHiddenNavigationAfterSearchRef.current = true;
        return { ...current, leftVisible: true };
      });
    }
  }

  function showAdvancedSearch(): void {
    activateStructuredSearch();
    if (!searchQuery.trim()) {
      setSearchSortBy(naturalStructuredSort());
      setSearchDirection('desc');
    }
  }

  async function leaveAdvancedSearch(): Promise<void> {
    const origin = searchOrigin.current;
    if (selectedDocument && origin?.documentId === selectedDocument.id) {
      let available = false;
      try {
        const stored = await getDocument(selectedDocument.id);
        available = stored !== null && Boolean(stored.deleted_at) === Boolean(selectedDocument.deleted_at);
      } catch (loadError: unknown) {
        logRendererError('search-return', loadError);
      }
      if (origin !== searchOrigin.current) return;
      if (available || isDirtyRef.current) {
        hideSearchResults();
        restoreNavigationAfterSearch();
        if (!available) setError('Document indisponible. Le texte en cours reste dans l’éditeur.');
        return;
      }
      setSelectedDocument(null);
    }

    hideSearchResults();
    restoreNavigationAfterSearch();
    setDocumentView('all');
    setSelectedFolderId(null);
    setCatalogVisible(true);
    void refreshCatalog();
  }

  function handleSearchFieldChange(field: SearchTextField, checked: boolean): void {
    setSearchFields((current) => checked
      ? [...new Set([...current, field])]
      : current.filter((candidate) => candidate !== field));
    if (searchQuery.trim()) {
      setSearchSortBy('relevance');
      setSearchDirection('asc');
    }
  }

  function handleSearchMatchModeChange(mode: SearchMatchMode): void {
    setSearchMatchMode(mode);
    if (searchQuery.trim()) {
      setSearchSortBy('relevance');
      setSearchDirection('asc');
    }
  }

  function handleSearchFolderChange(folderId: number, checked: boolean): void {
    setSearchFolderSelection((current) => ({
      ...current,
      folderIds: checked
        ? [...new Set([...current.folderIds, folderId])]
        : current.folderIds.filter((candidate) => candidate !== folderId),
    }));
    activateStructuredSearch();
    resetSortForCriteria();
  }

  function handleSearchUnclassifiedChange(checked: boolean): void {
    setSearchFolderSelection((current) => ({ ...current, includeUnclassified: checked }));
    activateStructuredSearch();
    resetSortForCriteria();
  }

  function handleSearchStatusChange(nextStatus: DocumentStatus, checked: boolean): void {
    setSearchStatuses((current) => checked
      ? [...new Set([...current, nextStatus])]
      : current.filter((candidate) => candidate !== nextStatus));
    activateStructuredSearch();
    resetSortForCriteria();
  }

  function handleSearchFavoriteChange(checked: boolean): void {
    setSearchFavoriteOnly(checked);
    activateStructuredSearch();
    resetSortForCriteria();
  }

  function handleSearchDatePeriodChange(field: 'created' | 'modified', period: DatePeriod): void {
    const nextFilter = (current: SearchDateFilter): SearchDateFilter => ({ ...current, period });
    const nextCreated = field === 'created' ? nextFilter(createdFilter) : createdFilter;
    const nextModified = field === 'modified' ? nextFilter(modifiedFilter) : modifiedFilter;
    if (field === 'created') setCreatedFilter(nextCreated);
    else setModifiedFilter(nextModified);
    activateStructuredSearch();
    resetSortForCriteria(nextCreated, nextModified);
  }

  function handleSearchDateBoundaryChange(
    field: 'created' | 'modified',
    boundary: 'from' | 'to',
    value: string | null
  ): void {
    if (field === 'created') setCreatedFilter((current) => ({ ...current, [boundary]: value }));
    else setModifiedFilter((current) => ({ ...current, [boundary]: value }));
    activateStructuredSearch();
    resetSortForCriteria();
  }

  function resetSearchCriteria(): void {
    clearSavedSearchAssociation();
    searchRequestRef.current += 1;
    setSearchQuery('');
    setSearchFields(['title', 'content', 'notes']);
    setSearchMatchMode('all');
    setSearchFolderSelection({ folderIds: [], includeUnclassified: false });
    setSearchStatuses([]);
    setSearchFavoriteOnly(false);
    setCreatedFilter(emptyDateFilter());
    setModifiedFilter(emptyDateFilter());
    setSearchSortBy('updated_at');
    setSearchDirection('desc');
    setSearchValidationMessage(null);
    activateStructuredSearch();
  }

  function toggleNavigationPane() {
    restoreHiddenNavigationAfterSearchRef.current = false;
    setPaneLayout((current) => ({ ...current, leftVisible: !current.leftVisible }));
  }

  function toggleMetadataPane() {
    setPaneLayout((current) => ({ ...current, rightVisible: !current.rightVisible }));
  }

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (document.querySelector(".substitutions[open]")) return;
      const key = event.key.toLowerCase();
      const usesCtrl = event.ctrlKey || event.metaKey;

      if (usesCtrl && key === 's') {
        event.preventDefault();
        if (selectedDocument && !selectedDocumentIsDeleted && saveState !== 'saving') {
          void handleSave();
        }
        return;
      }

      if (confirmDialog?.guard && event.key !== 'Escape') {
        if (event.key === 'Tab') {
          event.preventDefault();
          const buttons = document.querySelectorAll<HTMLButtonElement>('.confirm-dialog .confirm-actions button');
          buttons[document.activeElement === buttons[0] ? 1 : 0]?.focus();
        }
        if (usesCtrl && key === 'n') event.preventDefault();
        return;
      }

      if (usesCtrl && key === 'n') {
        event.preventDefault();
        void handleCreateDocument();
        return;
      }

      if (event.key === 'Escape') {
        if (confirmDialog) {
          event.preventDefault();
          resolveConfirmation(false);
          return;
        }

        if (savedSearchNameDialog) {
          event.preventDefault();
          setSavedSearchNameDialog(null);
          return;
        }

        if (paletteOpen) {
          event.preventDefault();
          setPaletteOpen(false);
          return;
        }
        if (documentFindRef.current?.close()) {
          event.preventDefault();
          return;
        }
        if (hasActiveSearchCriteria || searchResultsVisible) {
          event.preventDefault();
          clearSearchAndReturnToNavigation();
        }
        return;
      }

      if (event.key === 'F2') {
        if (selectedDocument && !selectedDocumentIsDeleted) {
          event.preventDefault();
          focusTitle();
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  function startPaneResize(target: ResizeTarget, pointerDownEvent: ReactPointerEvent<HTMLButtonElement>) {
    const shell = shellRef.current;
    if (!shell) {
      return;
    }

    pointerDownEvent.preventDefault();
    pointerDownEvent.currentTarget.setPointerCapture(pointerDownEvent.pointerId);

    const rect = shell.getBoundingClientRect();

    function handlePointerMove(pointerMoveEvent: globalThis.PointerEvent) {
      const totalWidth = rect.width;
      if (totalWidth <= 0) {
        return;
      }

      setPaneLayout((current) => {
        if (target === 'left') {
          const nextLeft = clamp(((pointerMoveEvent.clientX - rect.left) / totalWidth) * 100, 8, 34);
          const maxLeft = current.rightVisible ? 68 - current.right : 34;
          return { ...current, left: clamp(nextLeft, 8, maxLeft) };
        }

        const nextRight = clamp(((rect.right - pointerMoveEvent.clientX) / totalWidth) * 100, 8, 34);
        const maxRight = current.leftVisible ? 68 - current.left : 34;
        return { ...current, right: clamp(nextRight, 8, maxRight) };
      });
    }

    function stopResize() {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', stopResize);
      window.removeEventListener('pointercancel', stopResize);
    }

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', stopResize);
    window.addEventListener('pointercancel', stopResize);
  }

  return (
    <div className="app-root">
      <main
        className="app-shell"
        ref={shellRef}
        style={
          {
            '--left-pane-track': paneLayout.leftVisible ? `minmax(76px, ${paneLayout.left}%)` : '0px',
            '--right-pane-track': paneLayout.rightVisible ? `minmax(84px, ${paneLayout.right}%)` : '0px',
            '--left-handle-width': paneLayout.leftVisible ? '6px' : '0px',
            '--right-handle-width': paneLayout.rightVisible ? '6px' : '0px',
          } as CSSProperties
        }
      >
        {paneLayout.leftVisible ? <NavigationPane
          revealRequest={revealRequest}
          explorerOrder={explorerOrder}
          key={libraryInfo?.path ?? 'loading-library'}
          allDocuments={documents}
          deletedDocuments={deletedDocuments}
          folders={folders}
          currentView={documentView}
          selectedFolderId={selectedFolderId}
          activeCount={documents.length}
          unfiledCount={unfiledCount}
          folderDocumentCounts={folderDocumentCounts}
          trashCount={deletedDocuments.length}
          selectedDocumentId={explorerDocument?.id ?? null}
          branchSelected={branchSelected && !listVisible}
          editingFolderId={editingFolderId}
          onEditFolder={setEditingFolderId}
          onDeleteFolder={handleDeleteFolder}
          onDocumentAction={handleDocumentAction}
          dirtyDocumentId={isDirty ? selectedDocument?.id ?? null : null}
          onViewChange={handleChangeDocumentView}
          onCreateDocument={handleCreateDocument}
          onCreateFolder={handleCreateFolder}
          onRenameFolder={handleRenameFolder}
          onSelectDocument={handleSelectDocument}
          onEmptyTrash={handleEmptyTrash}
        /> : null}
        {paneLayout.leftVisible ? <button
          className="resize-handle left-resize-handle"
          type="button"
          aria-label="Redimensionner le volet gauche"
          onPointerDown={(event) => startPaneResize('left', event)}
        /> : null}
        {searchResultsVisible || catalogVisible ? <DocumentCatalog
          documents={searchResultsVisible ? searchResults : catalogDocuments}
          sortBy={searchResultsVisible ? searchSortBy : catalogOptions.sortBy}
          direction={searchResultsVisible ? searchDirection : catalogOptions.direction}
          selectedDocumentId={selectedDocument?.id ?? null}
          loading={searchResultsVisible ? searchLoading : catalogLoading}
          error={error}
          searchQuery={searchQuery}
          navigationVisible={paneLayout.leftVisible}
          metadataVisible={paneLayout.rightVisible}
          specialButton={specialButton}
          searching={searchResultsVisible}
          onAdvancedSearch={searchResultsVisible ? leaveAdvancedSearch : showAdvancedSearch}
          folders={folders}
          activeSavedSearchName={activeSavedSearchName}
          activeSavedSearchId={activeSavedSearchId}
          savedSearchModified={savedSearchModified}
          savedSearches={savedSearches}
          searchControls={{
            expanded: searchResultsVisible && advancedSearchExpanded,
            fields: searchFields,
            matchMode: searchMatchMode,
            folderSelection: searchFolderSelection,
            statuses: searchStatuses,
            favoriteOnly: searchFavoriteOnly,
            created: createdFilter,
            modified: modifiedFilter,
            validationMessage: searchValidationMessage,
            onToggleExpanded: () => setAdvancedSearchExpanded((current) => !current),
            onFieldChange: handleSearchFieldChange,
            onMatchModeChange: handleSearchMatchModeChange,
            onFolderChange: handleSearchFolderChange,
            onUnclassifiedChange: handleSearchUnclassifiedChange,
            onStatusChange: handleSearchStatusChange,
            onFavoriteChange: handleSearchFavoriteChange,
            onDatePeriodChange: handleSearchDatePeriodChange,
            onDateBoundaryChange: handleSearchDateBoundaryChange,
            onReset: resetSearchCriteria,
          }}
          onSort={handleCatalogSort}
          onOpenDocument={(id) => { void handleSelectDocument(id, 'all', null); }}
          globalSearchRef={globalSearchRef}
          onSearchChange={handleSearchChange}
          onClearSearch={clearSearchAndReturnToNavigation}
          onToggleNavigation={toggleNavigationPane}
          onToggleMetadata={toggleMetadataPane}
          onSaveSearchAs={showSaveSavedSearchDialog}
          onUpdateSavedSearch={() => { void handleUpdateSavedSearch(); }}
          onRenameSavedSearch={showRenameSavedSearchDialog}
          onDeleteSavedSearch={() => { void handleDeleteSavedSearch(); }}
          onOpenSavedSearch={(id) => { void handleOpenSavedSearch(id); }}
        /> : <EditorPane substitutions={substitutions.active}
          key={JSON.stringify([libraryInfo?.path, selectedDocument?.id])}
          lineNumbers={lineNumbers}
          documentFindRef={documentFindRef}
          positions={editorPositions}
          libraryPath={libraryInfo?.path}
          capturePositionRef={capturePositionRef}
          insertTextRef={insertTextRef}
          document={selectedDocument}
          title={title}
          content={content}
          isDirty={isDirty}
          error={error}
          notice={libraryNotice}
          isDeleted={selectedDocumentIsDeleted}
          specialButton={specialButton}
          advancedSearchActive={hasActiveSearchCriteria}
          searchQuery={searchQuery}
          onTitleChange={(value) => {
            setTitle(value);
            markDirty();
          }}
          onContentChange={(value) => {
            setContent(value);
            markDirty();
          }}
          navigationVisible={paneLayout.leftVisible}
          metadataVisible={paneLayout.rightVisible}
          onToggleNavigation={toggleNavigationPane}
          onToggleMetadata={toggleMetadataPane}
          onOpenAdvancedSearch={showAdvancedSearch}
          globalSearchRef={globalSearchRef}
          onSearchChange={handleSearchChange}
          onClearSearch={clearSearchAndReturnToNavigation}
          onRestore={() => void handleRestoreCurrentDocument()}
        />}
        {paneLayout.rightVisible ? <button
          className="resize-handle right-resize-handle"
          type="button"
          aria-label="Redimensionner le volet droit"
          onPointerDown={(event) => startPaneResize('right', event)}
        /> : null}
        {paneLayout.rightVisible ? <MetadataPane
          document={selectedDocument}
          folders={folders}
          notes={notes}
          status={status}
          favorite={favorite}
          folderId={folderId}
          isDeleted={selectedDocumentIsDeleted}
          characterCount={characterCount}
          wordCount={wordCount}
          onNotesChange={(value) => {
            setNotes(value);
            markDirty();
          }}
          onStatusChange={(value) => {
            setStatus(value);
            markDirty();
          }}
          onFavoriteChange={(value) => {
            setFavorite(value);
            markDirty();
          }}
          onFolderChange={(value) => {
            setFolderId(value);
            markDirty();
          }}
        /> : null}
      </main>
      <DiagnosticDialog blocked={Boolean(confirmDialog || savedSearchNameDialog || editingFolderId !== null || libraryOpenState !== 'idle')} />
      <SubstitutionDialog state={substitutions} title={selectedDocument && !listVisible ? title : undefined}
        blocked={Boolean(confirmDialog || savedSearchNameDialog || editingFolderId !== null || libraryOpenState !== 'idle')} />
      <HelpDialog blocked={Boolean(confirmDialog || savedSearchNameDialog || editingFolderId !== null || libraryOpenState !== 'idle')} />
      <Calculator blocked={Boolean(confirmDialog || savedSearchNameDialog || libraryOpenState !== 'idle')}
        editable={Boolean(selectedDocument && !selectedDocumentIsDeleted && !listVisible)}
        onInsert={text => insertTextRef.current?.(text) ?? false} />
      {paletteOpen && <CharacterPalette
        editable={Boolean(selectedDocument && !selectedDocumentIsDeleted && !searchResultsVisible && !catalogVisible)}
        onInsert={text => insertTextRef.current?.(text) ?? false}
        onClose={() => setPaletteOpen(false)}
      />}
      <StatusBar
        totalDocuments={currentDocuments.length}
        visibleDocuments={searchResultsVisible ? searchResults.length : currentDocuments.length}
        searchQuery={searchQuery}
        searchActive={searchResultsVisible}
        currentView={documentView}
        contextLabel={viewContextLabel}
        trashCount={deletedDocuments.length}
        selectedDocument={selectedDocument}
        status={status}
        saveState={displayedSaveState}
        characterCount={characterCount}
        wordCount={wordCount}
        version={__APP_VERSION__}
        libraryInfo={libraryInfo}
      />
      {confirmDialog ? (
        <div className="confirm-backdrop" role="presentation">
          <section className="confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="confirm-title">
            <h2 id="confirm-title">{verifiedGuard ? 'Modifications sauvegardées.' : confirmDialog.title}</h2>
            <p>{verifiedGuard?.question ?? confirmDialog.message}</p>
            <div className="confirm-actions">
              <button autoFocus={Boolean(confirmDialog.guard)} className="secondary-button" type="button" onClick={() => resolveConfirmation(false)}>
                Annuler
              </button>
              <button
                className={confirmDialog.danger && !verifiedGuard ? 'danger-button' : 'primary-button'}
                type="button"
                onClick={() => resolveConfirmation(true)}
              >
                {verifiedGuard ? 'Continuer' : confirmDialog.confirmLabel}
              </button>
            </div>
          </section>
        </div>
      ) : null}
      {savedSearchNameDialog ? (
        <div className="confirm-backdrop" role="presentation">
          <form
            className="confirm-dialog saved-search-name-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="saved-search-name-title"
            onSubmit={(event) => { event.preventDefault(); void submitSavedSearchNameDialog(); }}
          >
            <h2 id="saved-search-name-title">{savedSearchNameDialog.title}</h2>
            <label>
              Nom
              <input
                autoFocus
                maxLength={120}
                value={savedSearchNameDialog.value}
                onChange={(event) => setSavedSearchNameDialog((current) => current ? { ...current, value: event.target.value } : null)}
              />
            </label>
            <div className="confirm-actions">
              <button className="secondary-button" type="button" onClick={() => setSavedSearchNameDialog(null)}>Annuler</button>
              <button className="primary-button" type="submit" disabled={savedSearchNameDialog.submitting || !savedSearchNameDialog.value.trim()}>
                {savedSearchNameDialog.confirmLabel}
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
}
