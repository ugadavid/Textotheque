import type { HelpRequest } from './help';
import type { EditAction, EditTarget } from './edit-menu';
import type { DocumentInput, Folder, SpecialDocumentRole, TextDocument } from './document';
import type { ExplorerOrder } from '../services/explorer-order';
import type { CatalogDocument, DocumentCatalogOptions } from './catalog';
import type { SearchDocument, SearchDocumentsOptions } from './search';
import type { SavedSearchDefinition, SavedSearchInput, SavedSearchSummary, SearchMenuAction, SearchMenuState } from './saved-search';
import type { LibraryBackupResult, LibraryCreateResult, LibraryCreateSelection, LibraryInfo, LibraryMenuAction, LibraryOpenResult } from './library';
import type { FileMenuAction, TextExportDraft, TextExportResult } from './text-export';

declare global {
  interface Window {
    textotheque: {
      onDiagnostic: (callback: () => void) => () => void;
      openWebUrl: (address: string) => Promise<boolean>;
      diagnosticView: (cutoff?: number) => Promise<import('./diagnostic').DiagnosticView>;
      diagnosticFolder: () => Promise<boolean>;
      diagnosticModal: (open: boolean) => Promise<void>;
      diagnosticEvent: (action: 'special-memory' | 'interface' | 'preferences' | 'cancel-report' | 'save-response') => void;
      onOpenHelp: (callback: (request: HelpRequest) => void) => () => void;
      setHelpOpen: (open: boolean) => Promise<void>;
      setLineNumbers: (visible: boolean) => Promise<void>;
      onToggleLineNumbers: (callback: () => void) => () => void;
      onGoToLine: (callback: () => void) => () => void;
      setExplorerOrder: (order: ExplorerOrder) => Promise<void>;
      onExplorerOrderChoice: (callback: (order: ExplorerOrder) => void) => () => void;
      setTheme: (theme: 'light' | 'dark') => Promise<void>;
      onThemeChoice: (callback: (theme: 'light' | 'dark') => void) => () => void;
      getLibraryInfo: () => Promise<LibraryInfo>;
      getLibraryStartupNotice: () => Promise<string | null>;
      backupLibrary: () => Promise<LibraryBackupResult>;
      chooseOpenLibrary: () => Promise<LibraryOpenResult>;
      openLibrary: (candidatePath: string, migrationApproved: boolean) => Promise<LibraryOpenResult>;
      inspectLibrary: (candidatePath: string) => Promise<LibraryOpenResult>;
      chooseCreateLibrary: () => Promise<LibraryCreateSelection>;
      createLibrary: (candidatePath: string) => Promise<LibraryCreateResult>;
      onLibraryMenuAction: (callback: (action: LibraryMenuAction) => void) => () => void;
      exportTextDocument: (draft: TextExportDraft) => Promise<TextExportResult>;
      setDocumentExportAvailable: (available: boolean) => Promise<void>;
      onFileMenuAction: (callback: (action: FileMenuAction) => void) => () => void;
      listDocuments: () => Promise<TextDocument[]>;
      listDocumentCatalog: (options: DocumentCatalogOptions) => Promise<CatalogDocument[]>;
      searchDocuments: (options: SearchDocumentsOptions) => Promise<SearchDocument[]>;
      listSavedSearches: () => Promise<SavedSearchSummary[]>;
      getSavedSearch: (id: number) => Promise<SavedSearchDefinition | null>;
      createSavedSearch: (input: SavedSearchInput, expectedLibraryPath: string) => Promise<SavedSearchDefinition>;
      updateSavedSearch: (id: number, criteria: SearchDocumentsOptions, expectedLibraryPath: string) => Promise<SavedSearchDefinition>;
      renameSavedSearch: (id: number, name: string, expectedLibraryPath: string) => Promise<SavedSearchDefinition>;
      deleteSavedSearch: (id: number, expectedLibraryPath: string) => Promise<void>;
      setSearchMenuState: (state: SearchMenuState) => Promise<void>;
      onSearchMenuAction: (callback: (action: SearchMenuAction) => void) => () => void;
      onOpenCalculator: (callback: () => void) => () => void;
      onToggleCharacters: (callback: () => void) => () => void;
      listDeletedDocuments: () => Promise<TextDocument[]>;
      listFolders: () => Promise<Folder[]>;
      createFolder: (parentId: number | null) => Promise<Folder>;
      deleteEmptyFolder: (id: number, libraryPath: string) => Promise<void>;
      setEditTarget: (target: EditTarget) => Promise<void>;
      onEditAction: (callback: (action: EditAction) => void) => () => void;
      renameFolder: (id: number, name: string) => Promise<Folder>;
      createDocument: (folderId?: number | null) => Promise<TextDocument>;
      beginSpecial: (role: SpecialDocumentRole, library: string, id: number | null) => Promise<string>;
      getOrCreateSpecialDocument: (role: SpecialDocumentRole, library: string, operation: string, current: boolean) => Promise<TextDocument | null>;
      getDocument: (id: number) => Promise<TextDocument | null>;
      updateDocument: (id: number, input: DocumentInput, expectedLibraryPath?: string) => Promise<TextDocument>;
      markOpened: (id: number, library: string, operation?: string, current?: boolean) => Promise<TextDocument | null>;
      finishFileOpen: (operation: string, result: 'visible' | 'cancelled' | 'failed') => void;
      trashDocument: (id: number) => Promise<TextDocument>;
      restoreDocument: (id: number) => Promise<TextDocument>;
      emptyTrash: () => Promise<number>;
      onCloseRequested: (callback: () => void) => () => void;
      approveClose: () => Promise<void>;
    };
  }
}

export {};
