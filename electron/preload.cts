import type { Theme } from './theme.js';
import type { Settings } from './substitutions.js';
import type { HelpRequest } from '../src/types/help.js';
import type { EditAction, EditTarget } from '../src/types/edit-menu.js';
import type {
  CatalogDocument,
  DocumentCatalogOptions,
  DocumentInput,
  Folder,
  LibraryBackupResult,
  LibraryInfo,
  SavedSearchDefinition,
  SavedSearchInput,
  SavedSearchSummary,
  SearchDocument,
  SearchDocumentsOptions,
  SpecialDocumentRole,
  TextDocument,
} from './database.js';
import type { LibraryCreateResult, LibraryCreateSelection, LibraryMenuAction, LibraryOpenResult } from './library-manager.js';
import type { FileMenuAction, TextExportDraft, TextExportResult } from './text-export.js';
import type { SearchMenuAction, SearchMenuState } from './search-menu.js';

const { contextBridge, ipcRenderer } = require('electron') as typeof import('electron');

const api = {
  onSubstitutions: (callback: () => void) => {
    const listener = () => callback();
    ipcRenderer.on('substitutions:open', listener);
    return () => { ipcRenderer.removeListener('substitutions:open', listener); };
  },
  substitutionsModal: (open: boolean): Promise<void> => ipcRenderer.invoke('substitutions:modal', open),
  readSubstitutions: (): Promise<Settings> => ipcRenderer.invoke('substitutions:read'),
  writeSubstitutions: (previous: Settings, next: Settings): Promise<{ id: string; settings: Settings } | null> =>
    ipcRenderer.invoke('substitutions:write', previous, next),
  substitutionResult: (result: 'cancel' | 'failed' | 'active' | 'mismatch', id?: string) =>
    ipcRenderer.send('substitutions:result', result, id),
  openWebUrl: (address: string): Promise<boolean> => ipcRenderer.invoke('web:open', address),
  onDiagnostic: (callback: () => void) => {
    const listener = () => callback();
    ipcRenderer.on('diagnostic:open', listener);
    return () => { ipcRenderer.removeListener('diagnostic:open', listener); };
  },
  diagnosticView: (cutoff?: number) => ipcRenderer.invoke('diagnostic:view', cutoff),
  diagnosticFolder: () => ipcRenderer.invoke('diagnostic:folder'),
  diagnosticModal: (open: boolean) => ipcRenderer.invoke('diagnostic:modal', open),
  diagnosticEvent: (action: string) => ipcRenderer.send('diagnostic:renderer', action),
  onOpenHelp: (callback: (request: HelpRequest) => void) => {
    const listener = (_event: Electron.IpcRendererEvent, request: HelpRequest) => callback(request);
    ipcRenderer.on('help:open', listener);
    return () => { ipcRenderer.removeListener('help:open', listener); };
  },
  setHelpOpen: (open: boolean): Promise<void> => ipcRenderer.invoke('help:set-open', open),
  setLineNumbers: (visible: boolean): Promise<void> => ipcRenderer.invoke('view:set-line-numbers', visible),
  onToggleLineNumbers: (callback: () => void) => {
    const listener = () => callback();
    ipcRenderer.on('view:toggle-line-numbers', listener);
    return () => { ipcRenderer.removeListener('view:toggle-line-numbers', listener); };
  },
  onGoToLine: (callback: () => void) => {
    const listener = () => callback();
    ipcRenderer.on('view:go-to-line', listener);
    return () => { ipcRenderer.removeListener('view:go-to-line', listener); };
  },
  setExplorerOrder: (order: 'manual' | 'alphabetical'): Promise<void> => ipcRenderer.invoke('view:set-explorer-order', order),
  onExplorerOrderChoice: (callback: (order: 'manual' | 'alphabetical') => void): (() => void) => {
    const listener = (_event: Electron.IpcRendererEvent, order: 'manual' | 'alphabetical') => callback(order);
    ipcRenderer.on('view:choose-explorer-order', listener);
    return () => ipcRenderer.removeListener('view:choose-explorer-order', listener);
  },
  setTheme: (theme: Theme): Promise<void> => ipcRenderer.invoke('view:set-theme', theme),
  onThemeChoice: (callback: (theme: Theme) => void): (() => void) => {
    const listener = (_event: Electron.IpcRendererEvent, theme: Theme) => callback(theme);
    ipcRenderer.on('view:choose-theme', listener);
    return () => ipcRenderer.removeListener('view:choose-theme', listener);
  },
  getLibraryInfo: (): Promise<LibraryInfo> => ipcRenderer.invoke('library:get-info'),
  getLibraryStartupNotice: (): Promise<string | null> => ipcRenderer.invoke('library:get-startup-notice'),
  backupLibrary: (): Promise<LibraryBackupResult> => ipcRenderer.invoke('library:backup'),
  chooseOpenLibrary: (): Promise<LibraryOpenResult> => ipcRenderer.invoke('library:choose-open'),
  openLibrary: (candidatePath: string, migrationApproved: boolean): Promise<LibraryOpenResult> =>
    ipcRenderer.invoke('library:open', candidatePath, migrationApproved),
  inspectLibrary: (candidatePath: string): Promise<LibraryOpenResult> => ipcRenderer.invoke('library:inspect', candidatePath),
  chooseCreateLibrary: (): Promise<LibraryCreateSelection> => ipcRenderer.invoke('library:choose-create'),
  createLibrary: (candidatePath: string): Promise<LibraryCreateResult> => ipcRenderer.invoke('library:create', candidatePath),
  onLibraryMenuAction: (callback: (action: LibraryMenuAction) => void): (() => void) => {
    const listener = (_event: Electron.IpcRendererEvent, action: LibraryMenuAction) => callback(action);
    ipcRenderer.on('library:menu-action', listener);
    return () => ipcRenderer.removeListener('library:menu-action', listener);
  },
  exportTextDocument: (draft: TextExportDraft): Promise<TextExportResult> => ipcRenderer.invoke('file:export-text', draft),
  setDocumentExportAvailable: (available: boolean): Promise<void> =>
    ipcRenderer.invoke('file:set-export-available', available),
  onFileMenuAction: (callback: (action: FileMenuAction) => void): (() => void) => {
    const listener = (_event: Electron.IpcRendererEvent, action: FileMenuAction) => callback(action);
    ipcRenderer.on('file:menu-action', listener);
    return () => ipcRenderer.removeListener('file:menu-action', listener);
  },
  listDocuments: (): Promise<TextDocument[]> => ipcRenderer.invoke('documents:list'),
  listDocumentCatalog: (options: DocumentCatalogOptions): Promise<CatalogDocument[]> =>
    ipcRenderer.invoke('documents:list-catalog', options),
  searchDocuments: (options: SearchDocumentsOptions): Promise<SearchDocument[]> =>
    ipcRenderer.invoke('documents:search', options),
  listSavedSearches: (): Promise<SavedSearchSummary[]> => ipcRenderer.invoke('saved-searches:list'),
  getSavedSearch: (id: number): Promise<SavedSearchDefinition | null> => ipcRenderer.invoke('saved-searches:get', id),
  createSavedSearch: (input: SavedSearchInput, expectedLibraryPath: string): Promise<SavedSearchDefinition> =>
    ipcRenderer.invoke('saved-searches:create', input, expectedLibraryPath),
  updateSavedSearch: (id: number, criteria: SearchDocumentsOptions, expectedLibraryPath: string): Promise<SavedSearchDefinition> =>
    ipcRenderer.invoke('saved-searches:update', id, criteria, expectedLibraryPath),
  renameSavedSearch: (id: number, name: string, expectedLibraryPath: string): Promise<SavedSearchDefinition> =>
    ipcRenderer.invoke('saved-searches:rename', id, name, expectedLibraryPath),
  deleteSavedSearch: (id: number, expectedLibraryPath: string): Promise<void> =>
    ipcRenderer.invoke('saved-searches:delete', id, expectedLibraryPath),
  setSearchMenuState: (state: SearchMenuState): Promise<void> => ipcRenderer.invoke('search:set-menu-state', state),
  onSearchMenuAction: (callback: (action: SearchMenuAction) => void): (() => void) => {
    const listener = (_event: Electron.IpcRendererEvent, action: SearchMenuAction) => callback(action);
    ipcRenderer.on('search:menu-action', listener);
    return () => ipcRenderer.removeListener('search:menu-action', listener);
  },
  onOpenCalculator: (callback: () => void) => {
    const listener = () => callback();
    ipcRenderer.on('tools:open-calculator', listener);
    return () => { ipcRenderer.removeListener('tools:open-calculator', listener); };
  },
  onToggleCharacters: (callback: () => void): (() => void) => {
    const listener = () => callback();
    ipcRenderer.on('tools:toggle-characters', listener);
    return () => ipcRenderer.removeListener('tools:toggle-characters', listener);
  },
  listDeletedDocuments: (): Promise<TextDocument[]> => ipcRenderer.invoke('documents:list-deleted'),
  listFolders: (): Promise<Folder[]> => ipcRenderer.invoke('folders:list'),
  createFolder: (parentId: number | null, path: string): Promise<Folder> => ipcRenderer.invoke('folders:create', parentId, path),
  deleteEmptyFolder: (id: number, libraryPath: string): Promise<void> => ipcRenderer.invoke('folders:delete-empty', id, libraryPath),
  setEditTarget: (target: EditTarget): Promise<void> => ipcRenderer.invoke('edit:set-target', target),
  onEditAction: (callback: (action: EditAction) => void) => {
    const listener = (_event: Electron.IpcRendererEvent, action: EditAction) => callback(action);
    ipcRenderer.on('edit:action', listener);
    return () => ipcRenderer.removeListener('edit:action', listener);
  },
  renameFolder: (id: number, name: string): Promise<Folder> => ipcRenderer.invoke('folders:rename', id, name),
  createDocument: (folderId: number | null = null): Promise<TextDocument> =>
    ipcRenderer.invoke('documents:create', folderId),
  beginSpecial: (role: SpecialDocumentRole, library: string, id: number | null): Promise<string> =>
    ipcRenderer.invoke('special:begin', role, library, id),
  getOrCreateSpecialDocument: (role: SpecialDocumentRole, library: string, operation: string, current: boolean): Promise<TextDocument | null> =>
    ipcRenderer.invoke('documents:get-or-create-special', role, library, operation, current),
  getDocument: (id: number): Promise<TextDocument | null> => ipcRenderer.invoke('documents:get', id),
  updateDocument: (id: number, input: DocumentInput, expectedLibraryPath?: string): Promise<TextDocument> =>
    ipcRenderer.invoke('documents:update', id, input, expectedLibraryPath),
  markOpened: (id: number, library: string, operation?: string, current?: boolean): Promise<TextDocument | null> =>
    ipcRenderer.invoke('documents:mark-opened', id, library, operation, current),
  finishFileOpen: (operation: string, result: 'visible' | 'cancelled' | 'failed') =>
    ipcRenderer.send('file:open-result', operation, result),
  trashDocument: (id: number): Promise<TextDocument> => ipcRenderer.invoke('documents:trash', id),
  restoreDocument: (id: number): Promise<TextDocument> => ipcRenderer.invoke('documents:restore', id),
  emptyTrash: (): Promise<number> => ipcRenderer.invoke('documents:empty-trash'),
  onCloseRequested: (callback: () => void): (() => void) => {
    const listener = () => callback();
    ipcRenderer.on('app:close-requested', listener);
    return () => ipcRenderer.removeListener('app:close-requested', listener);
  },
  approveClose: (): Promise<void> => ipcRenderer.invoke('app:approve-close'),
};

contextBridge.exposeInMainWorld('textotheque', api);

export type TextothequeApi = typeof api;
