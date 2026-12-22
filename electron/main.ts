import { themes, isTheme, type Theme } from './theme.js';
import { loadSettings, saveSettings } from './substitution-store.js';
import { webDestination } from './web-url.js';
import { isSpecialRole } from './special-roles.js';
import { documentMenus, type Origin } from './file-menu.js';
import { randomUUID } from 'node:crypto';
import { DiagnosticLog, failureCode } from './diagnostic.js';
import type { HelpTab } from '../src/types/help.js';
import type { EditAction, EditTarget } from '../src/types/edit-menu.js';
import {
  app,
  BrowserWindow,
  dialog,
  ipcMain,
  Menu,
  nativeTheme,
  shell,
  type IpcMainInvokeEvent,
  type MenuItemConstructorOptions,
  type OpenDialogOptions,
  type SaveDialogOptions,
} from 'electron';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { saveSquirrelState } from './transition.js';
import os from 'node:os';
import {
  CURRENT_SCHEMA_VERSION,
  type DocumentCatalogOptions,
  type DocumentInput,
  type SavedSearchInput,
  type SearchDocumentsOptions,
  type SpecialDocumentRole,
  type TextothequeDatabase,
} from './database.js';
import { ActiveLibraryManager, type LibraryMenuAction } from './library-manager.js';
import { LibraryHistoryRegistry, type KnownLibrary } from './library-history.js';
import {
  suggestedTextExportFileName,
  writeTextExport,
  type FileMenuAction,
  type TextExportDraft,
  type TextExportResult,
} from './text-export.js';
import { buildSearchMenu, type SearchMenuAction, type SearchMenuState } from './search-menu.js';
import { resolveRendererTarget, resolveRuntimeProfile } from './runtime-profile.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const identityCheckRequested = process.argv.includes('--textotheque-check-app-identity');
const ipcErrorCheckRequested = process.argv.includes('--textotheque-check-ipc-error');
const packagedSmokeCheckRequested = process.argv.includes('--textotheque-check-packaged-smoke');
const concurrentRuntimeCheckRequested = process.argv.includes('--textotheque-check-concurrent-runtime');
const diagnosticMode = identityCheckRequested || ipcErrorCheckRequested || packagedSmokeCheckRequested || concurrentRuntimeCheckRequested;
const runtimeProfile = resolveRuntimeProfile(app.getPath('appData'), app.isPackaged);
const requestedProfile = process.env.TEXTOTHEQUE_TEST_USER_DATA_PATH;
const fixture = requestedProfile && path.resolve(requestedProfile).startsWith(path.join(os.tmpdir(), 'textotheque-test-')) &&
  process.env.TEXTOTHEQUE_DB_PATH && process.env.TEXTOTHEQUE_LIBRARY_HISTORY_PATH;
const testUserDataPath = diagnosticMode || fixture ? requestedProfile : undefined;
const transition = app.isPackaged && process.argv.includes('--backup-before-inno');
const activeUserDataPath = testUserDataPath ? path.resolve(testUserDataPath) : runtimeProfile.userDataPath;
const appUserModelId = app.isPackaged ? 'McSkys.Textotheque' : 'McSkys.Textotheque.Dev';
const windowIcon = app.isPackaged
  ? path.join(process.resourcesPath, 'textotheque.ico')
  : path.join(__dirname, '..', 'assets', 'branding', 'textotheque.ico');

{
  const session = transition ? app.commandLine.getSwitchValue('user-data-dir') : activeUserDataPath;
  fs.mkdirSync(session, { recursive: true });
  app.setName(runtimeProfile.displayName);
  app.setPath('userData', session);
  app.setPath('sessionData', session);
  app.setAppUserModelId(appUserModelId);
}

let mainWindow: BrowserWindow | null = null;
let libraryManager: ActiveLibraryManager | null = null;
let libraryHistory: LibraryHistoryRegistry | null = null;
const testDatabase = process.env.TEXTOTHEQUE_DB_PATH;
const testRoot = testUserDataPath ?? (testDatabase && ipcErrorCheckRequested ? testDatabase :
  testDatabase && (diagnosticMode || process.argv.includes('--fixture') ||
    path.basename(path.dirname(testDatabase)).startsWith('textotheque-test-')) ? path.dirname(testDatabase) : undefined);
const environment = testRoot ? 'TEST' : app.isPackaged ? 'STABLE' : 'DEV';
const log = new DiagnosticLog(path.join(testRoot ?? process.env.LOCALAPPDATA ?? app.getPath('appData'),
  'McSkys', 'Logs', 'Textotheque', environment), environment,
  testRoot ? JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'package.json'), 'utf8')).version : app.getVersion());
let diagnosticOpen = false;
let helpOpen = false;
let substitutionsOpen = false;
// Noël et Sombre partagent les contrôles natifs. Le menu garde le choix exact.
let selectedTheme: Theme = 'light';
let closeApproved = false;
let documentExportAvailable = false;
let lineNumbersVisible = false;
let explorerOrder: 'manual' | 'alphabetical' = 'manual';
let editTarget: EditTarget = 'none';
let searchMenuState: SearchMenuState = { activeSavedSearchId: null, modified: false, canSave: true, canFindDocument: false };

function getDatabasePath(): string {
  return process.env.TEXTOTHEQUE_DB_PATH ?? path.join(activeUserDataPath, 'textotheque.sqlite');
}

function getDatabase(): TextothequeDatabase {
  if (!libraryManager) {
    libraryManager = new ActiveLibraryManager(getDatabasePath(), undefined, getLibraryHistory());
  }
  return libraryManager.getDatabase();
}

function getLibraryHistory(): LibraryHistoryRegistry {
  if (!libraryHistory) {
    const historyPath = process.env.TEXTOTHEQUE_LIBRARY_HISTORY_PATH ?? path.join(activeUserDataPath, 'library-history.json');
    libraryHistory = new LibraryHistoryRegistry(historyPath);
  }
  return libraryHistory;
}

function getLibraryManager(): ActiveLibraryManager {
  getDatabase();
  return libraryManager!;
}

function registerIpcHandler<Args extends unknown[], Result>(
  channel: string,
  handler: (event: IpcMainInvokeEvent, ...args: Args) => Result | Promise<Result>
): void {
  log.actions.add(channel);
  ipcMain.handle(channel, async (event, ...args: unknown[]) => {
    try {
      return await handler(event, ...(args as Args));
    } catch (error) {
      const code = failureCode(error);
      if (channel !== 'documents:update' && !(['documents:mark-opened', 'documents:get-or-create-special'].includes(channel) && args[2]) && !channel.startsWith('diagnostic:')) {
        log.record('IPC', channel, 'exécution', code);
      }
      console.error(`[IPC ${channel}]`, code);
      const failure = new Error(`L'operation IPC ${channel} a echoue.`);
      failure.stack = failure.message;
      throw failure;
    }
  });
}

// Bind each opening to the live database instance as well as
// the path so even switching away and back invalidates a detached menu item.
type Opening = { db: TextothequeDatabase; id: number | null; role?: SpecialDocumentRole; origin: Origin | 'special:open'; start: number; checked: boolean };
const openings = new Map<string, Opening>();

function refreshFileMenu() {
  try { refreshApplicationMenu(); }
  catch { log.record('IPC', 'file:refresh', 'menu', 'MENU_FAILED'); }
}

function afterChange<T>(value: T): T {
  refreshFileMenu();
  return value;
}

function requestOpen(db: TextothequeDatabase, origin: Origin, id: number) {
  if (helpOpen || diagnosticOpen || !mainWindow) return;
  const operation = randomUUID();
  const start = Date.now();
  log.record('IPC', origin, 'demande', 'PENDING', operation, start);
  try {
    if (getDatabase() !== db) throw Object.assign(new Error(), { code: 'WRONG_LIBRARY' });
    if (!db.isFileMenuTarget(id, origin === 'file:favorite')) throw Object.assign(new Error(), { code: 'UNAVAILABLE' });
    const libraryPath = db.getLibraryInfo().path;
    if (openings.size >= 32) openings.delete(openings.keys().next().value!);
    openings.set(operation, { db, id, role: db.activeDocumentRole(id) ?? undefined, origin, start, checked: false });
    sendFileMenuAction({ action: 'open-document', id, libraryPath, operation });
  } catch (error) {
    openings.delete(operation);
    log.record('IPC', origin, 'cible', failureCode(error), operation, start);
    refreshFileMenu();
    sendFileMenuAction({ action: 'unavailable' });
  }
}

function trustedRenderer(event: Pick<IpcMainInvokeEvent, 'sender' | 'senderFrame'>) {
  const target = resolveRendererTarget(app.isPackaged, __dirname);
  const expected = target.kind === 'url' ? new URL(target.value).href : pathToFileURL(target.value).href;
  const frame = event.senderFrame;
  return mainWindow && !mainWindow.isDestroyed() && event.sender === mainWindow.webContents &&
    frame && frame === event.sender.mainFrame && frame.url === expected;
}

function registerIpcHandlers(): void {
  const settingsFile = path.join(activeUserDataPath, 'substitutions.json');
  let pending: { id: string; start: number } | undefined;
  registerIpcHandler('substitutions:read', event => {
    if (!trustedRenderer(event)) throw Error();
    return loadSettings(settingsFile);
  });
  registerIpcHandler('substitutions:write', (event, previous: unknown, next: unknown) => {
    if (!trustedRenderer(event) || !substitutionsOpen) throw Error();
    const id = randomUUID(), start = Date.now();
    log.record('IPC', 'substitutions:write', 'demande', 'PENDING', id, start);
    try {
      const settings = saveSettings(settingsFile, previous, next);
      pending = { id, start };
      log.record('IPC', 'substitutions:write', 'relecture', 'PENDING', id, start);
      return { id, settings };
    } catch {
      log.record('IPC', 'substitutions:write', 'écriture', 'SETTINGS_FAILED', id, start);
      return null;
    }
  });
  ipcMain.on('substitutions:result', (event, result: unknown, id: unknown) => {
    if (!trustedRenderer(event)) return;
    if (result === 'cancel') log.record('Interface', 'substitutions:write', 'annulation', 'SETTINGS_CANCELLED');
    else if (result === 'failed') log.record('Interface', 'substitutions:apply', 'traitement', 'MISMATCH');
    else if (pending && id === pending.id) {
      log.record('Interface', 'substitutions:write', 'validation', result === 'active' ? 'ACTIVE' : 'MISMATCH', id, pending.start);
      pending = undefined;
    }
  });
  registerIpcHandler('substitutions:modal', (event, open: boolean) => {
    if (!trustedRenderer(event) || typeof open !== 'boolean') return;
    substitutionsOpen = open;
    refreshApplicationMenu();
  });
  registerIpcHandler('web:open', async (event, address: unknown) => {
    const destination = webDestination(address);
    if (!destination || !trustedRenderer(event) || helpOpen || diagnosticOpen || substitutionsOpen) {
      log.record('IPC', 'web:open', 'cible', 'WEB_REFUSED');
      return false;
    }
    const operation = randomUUID();
    const start = Date.now();
    log.record('IPC', 'web:open', 'demande', 'PENDING', operation, start);
    try {
      await shell.openExternal(destination);
      log.record('IPC', 'web:open', 'exécution', 'WEB_ACCEPTED', operation, start);
      return true;
    } catch {
      log.record('IPC', 'web:open', 'exécution', 'WEB_FAILED', operation, start);
      return false;
    }
  });
  registerIpcHandler('special:begin', (_event, role: SpecialDocumentRole, library: string, id: number | null) => {
    const db = getDatabase();
    if (!isSpecialRole(role) || !library || !db.isCurrentLibraryPath(library) ||
        (id !== null && !Number.isSafeInteger(id))) throw new Error('Cible spéciale invalide.');
    const operation = randomUUID();
    if (openings.size >= 32) openings.delete(openings.keys().next().value!);
    openings.set(operation, { db, role, id, origin: 'special:open', start: Date.now(), checked: false });
    log.record('IPC', 'special:open', 'demande', 'PENDING', operation);
    return operation;
  });
  ipcMain.on('file:open-result', (_event, operation: string, result: unknown) => {
    const attempt = openings.get(operation);
    if (!attempt || (result !== 'visible' && result !== 'cancelled' && result !== 'failed')) return;
    openings.delete(operation);
    const { db, origin, start, checked } = attempt;
    const code = getDatabase() !== db ? 'WRONG_LIBRARY' : result === 'cancelled' ? 'DISCARDED' :
      result === 'visible' && checked ? 'VISIBLE' : 'OPEN_FAILED';
    log.record('Interface', origin, 'affichage', code, operation, start);
    if (code === 'OPEN_FAILED' || code === 'WRONG_LIBRARY') refreshFileMenu();
  });
  registerIpcHandler('diagnostic:view', (_event, cutoff?: number) => {
    if (cutoff !== undefined && (!Number.isSafeInteger(cutoff) || Math.abs(cutoff - Date.now()) > 120000)) throw Error();
    return log.view(cutoff);
  });
  registerIpcHandler('diagnostic:folder', async () => {
    await fs.promises.mkdir(log.directory, {recursive:true});
    return (await shell.openPath(log.directory)) === '';
  });
  registerIpcHandler('diagnostic:modal', (_event, open: boolean) => {
    if (typeof open !== 'boolean') return;
    diagnosticOpen = open;
    refreshApplicationMenu();
  });
  ipcMain.on('diagnostic:renderer', (_event, action: unknown) => {
    if (action === 'folder-cancel') log.record('Interface', 'folders:create', 'annulation', 'FOLDER_CANCELLED');
    else if (action === 'folder-stale') log.record('Interface', 'folders:create', 'cible', 'MISMATCH');
    else if (action === 'folder-created') log.record('Interface', 'folders:create', 'affichage', 'FOLDER_VISIBLE');
    else if (action === 'folder-display') log.record('Interface', 'folders:create', 'affichage', 'FOLDER_HIDDEN');
    else if (action === 'cancel-report') log.record('Interface', 'signalement', 'annulation', 'CANCELLED');
    else if (action === 'special-memory') log.record('Interface', 'special:memory', 'traitement', 'MEMORY_FAILED');
    else if (action === 'save-response' || action === 'preferences' || action === 'interface') {
      log.record('Interface', action, 'traitement', 'UNKNOWN');
    }
  });
  registerIpcHandler('help:set-open', (_event, open: boolean) => {
    if (typeof open !== 'boolean' || open === helpOpen) return;
    helpOpen = open;
    refreshApplicationMenu();
  });
  registerIpcHandler('view:set-line-numbers', (_event, visible: boolean) => {
    if (typeof visible !== 'boolean') throw new Error('Préférence de numérotation invalide.');
    lineNumbersVisible = visible;
    const item = Menu.getApplicationMenu()?.getMenuItemById('line-numbers');
    if (item) item.checked = visible;
  });
  registerIpcHandler('view:set-explorer-order', (_event, order: typeof explorerOrder) => {
    if (order !== 'manual' && order !== 'alphabetical') throw new Error('Ordre de l’explorateur inconnu.');
    explorerOrder = order;
    const item = Menu.getApplicationMenu()?.getMenuItemById(`explorer-order-${order}`);
    if (item) item.checked = true;
  });
  registerIpcHandler('view:set-theme', (_event, theme: Theme) => {
    if (!isTheme(theme)) throw new Error('Thème inconnu.');
    selectedTheme = theme;
    nativeTheme.themeSource = theme === 'noel' ? 'dark' : theme;
    const choice = Menu.getApplicationMenu()?.getMenuItemById(`theme-${theme}`);
    if (choice) choice.checked = true;
  });
  registerIpcHandler('library:get-info', () => getDatabase().getLibraryInfo());
  registerIpcHandler('library:get-startup-notice', () => getLibraryManager().getStartupNotice());
  registerIpcHandler('library:inspect', (_event, candidatePath: string) => getLibraryManager().inspectCandidate(candidatePath));
  registerIpcHandler('library:choose-open', async () => {
    const options: OpenDialogOptions = {
      title: 'Ouvrir une bibliothèque Textothèque',
      buttonLabel: 'Inspecter la bibliothèque',
      filters: [
        { name: 'Bibliothèque SQLite', extensions: ['sqlite'] },
        { name: 'Tous les fichiers', extensions: ['*'] },
      ],
      properties: ['openFile'],
    };
    const result = mainWindow
      ? await dialog.showOpenDialog(mainWindow, options)
      : await dialog.showOpenDialog(options);
    if (result.canceled || result.filePaths.length === 0) {
      return { status: 'canceled', inspection: null, library: null, backupPath: null };
    }
    return getLibraryManager().inspectCandidate(result.filePaths[0]);
  });
  registerIpcHandler('library:open', (_event, candidatePath: string, migrationApproved: boolean) =>
    getLibraryManager().openCandidate(candidatePath, migrationApproved).then((result) => {
      if (result.status === 'opened') {
        searchMenuState = { activeSavedSearchId: null, modified: false, canSave: true, canFindDocument: false };
        refreshFileMenu();
      }
      return result;
    })
  );
  registerIpcHandler('library:choose-create', async () => {
    const options: SaveDialogOptions = {
      title: 'Nouvelle bibliothèque Textothèque',
      defaultPath: path.join(path.dirname(getDatabase().getLibraryInfo().path), 'Nouvelle-bibliotheque.sqlite'),
      buttonLabel: 'Créer la bibliothèque',
      filters: [{ name: 'Bibliothèque SQLite', extensions: ['sqlite'] }],
      properties: ['showOverwriteConfirmation'],
    };
    const result = mainWindow ? await dialog.showSaveDialog(mainWindow, options) : await dialog.showSaveDialog(options);
    if (result.canceled || !result.filePath) return { status: 'canceled', path: null };
    if (fs.existsSync(result.filePath)) return { status: 'exists', path: result.filePath };
    return { status: 'selected', path: result.filePath };
  });
  registerIpcHandler('library:create', (_event, candidatePath: string) => {
    const result = getLibraryManager().createCandidate(candidatePath);
    if (result.status === 'created') {
      searchMenuState = { activeSavedSearchId: null, modified: false, canSave: true, canFindDocument: false };
      refreshFileMenu();
    }
    return result;
  });
  registerIpcHandler('library:backup', async () => {
    const library = getDatabase();
    const libraryInfo = library.getLibraryInfo();
    const now = new Date();
    const timestamp = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}_${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}`;
    const baseName = path.basename(libraryInfo.fileName, path.extname(libraryInfo.fileName));
    const options: SaveDialogOptions = {
      title: 'Sauvegarder une copie de la bibliothèque',
      defaultPath: path.join(path.dirname(libraryInfo.path), `${baseName}_backup_${timestamp}.sqlite`),
      buttonLabel: 'Sauvegarder la copie',
      filters: [{ name: 'Bibliothèque SQLite', extensions: ['sqlite'] }],
      properties: ['showOverwriteConfirmation'],
    };
    const result = mainWindow
      ? await dialog.showSaveDialog(mainWindow, options)
      : await dialog.showSaveDialog(options);
    if (result.canceled || !result.filePath) {
      return { canceled: true, path: null, fileName: null, error: null };
    }
    if (library.isCurrentLibraryPath(result.filePath)) {
      return { canceled: false, path: null, fileName: null, error: 'same-source' };
    }

    const inspection = await library.backupTo(result.filePath);
    return { canceled: false, path: inspection.path, fileName: inspection.fileName, error: null };
  });
  registerIpcHandler('file:export-text', async (_event, draft: TextExportDraft): Promise<TextExportResult> => {
    const suggestedFileName = suggestedTextExportFileName(draft.title);
    const options: SaveDialogOptions = {
      title: 'Exporter le document en texte brut',
      defaultPath: path.join(app.getPath('documents'), suggestedFileName),
      buttonLabel: 'Exporter',
      filters: [{ name: 'Fichier texte', extensions: ['txt'] }],
      properties: ['showOverwriteConfirmation'],
    };
    const result = mainWindow ? await dialog.showSaveDialog(mainWindow, options) : await dialog.showSaveDialog(options);
    if (result.canceled || !result.filePath) return { canceled: true, fileName: null };

    await writeTextExport(result.filePath, draft.content);
    return { canceled: false, fileName: path.basename(result.filePath) };
  });
  registerIpcHandler('file:set-export-available', (_event, available: boolean) => {
    if (documentExportAvailable === available) return;
    documentExportAvailable = available;
    refreshApplicationMenu();
  });
  registerIpcHandler('documents:list', () => getDatabase().listDocuments());
  registerIpcHandler('documents:list-catalog', (_event, options: DocumentCatalogOptions) =>
    getDatabase().listDocumentCatalog(options)
  );
  registerIpcHandler('documents:search', (_event, options: SearchDocumentsOptions) =>
    getDatabase().searchDocuments(options)
  );
  registerIpcHandler('saved-searches:list', () => getDatabase().listSavedSearches());
  registerIpcHandler('saved-searches:get', (_event, id: number) => getDatabase().getSavedSearch(id));
  registerIpcHandler('saved-searches:create', (_event, input: SavedSearchInput, expectedLibraryPath: string) => {
    const database = getDatabase();
    if (!database.isCurrentLibraryPath(expectedLibraryPath)) throw new Error('Le contexte de bibliothèque a changé.');
    const result = database.createSavedSearch(input);
    refreshApplicationMenu();
    return result;
  });
  registerIpcHandler('saved-searches:update', (_event, id: number, criteria: SearchDocumentsOptions, expectedLibraryPath: string) => {
    const database = getDatabase();
    if (!database.isCurrentLibraryPath(expectedLibraryPath)) throw new Error('Le contexte de bibliothèque a changé.');
    const result = database.updateSavedSearch(id, criteria);
    refreshApplicationMenu();
    return result;
  });
  registerIpcHandler('saved-searches:rename', (_event, id: number, name: string, expectedLibraryPath: string) => {
    const database = getDatabase();
    if (!database.isCurrentLibraryPath(expectedLibraryPath)) throw new Error('Le contexte de bibliothèque a changé.');
    const result = database.renameSavedSearch(id, name);
    refreshApplicationMenu();
    return result;
  });
  registerIpcHandler('saved-searches:delete', (_event, id: number, expectedLibraryPath: string) => {
    const database = getDatabase();
    if (!database.isCurrentLibraryPath(expectedLibraryPath)) throw new Error('Le contexte de bibliothèque a changé.');
    database.deleteSavedSearch(id);
    refreshApplicationMenu();
  });
  registerIpcHandler('search:set-menu-state', (_event, state: SearchMenuState) => {
    searchMenuState = state;
    refreshApplicationMenu();
  });
  registerIpcHandler('documents:list-deleted', () => getDatabase().listDeletedDocuments());
  registerIpcHandler('folders:list', () => getDatabase().listFolders());
  registerIpcHandler('folders:create', (_event, parentId: number | null, expectedPath: string) => {
    const db = getDatabase();
    if (!db.isCurrentLibraryPath(expectedPath)) throw Object.assign(Error(), {code:'WRONG_LIBRARY'});
    if (parentId !== null && !Number.isSafeInteger(parentId)) throw Error();
    return db.createFolder(parentId);
  });
  registerIpcHandler('edit:set-target', (_event, target: EditTarget) => {
    editTarget = target;
    for (const entry of editEntries) {
      const item = Menu.getApplicationMenu()?.getMenuItemById('edit-' + entry.action);
      if (item) item.enabled = entry.targets.includes(target);
    }
  });
  registerIpcHandler('folders:delete-empty', (_event, id: number, expectedLibraryPath: string) => {
    const database = getDatabase();
    if (!database.isCurrentLibraryPath(expectedLibraryPath)) throw new Error('Le contexte de bibliothèque a changé.');
    database.deleteEmptyFolder(id);
  });
  registerIpcHandler('folders:rename', (_event, id: number, name: string) => afterChange(getDatabase().renameFolder(id, name)));
  registerIpcHandler('documents:create', (_event, folderId: number | null) => afterChange(getDatabase().createDocument(folderId)));
  registerIpcHandler('documents:get-or-create-special', (
    _event, role: SpecialDocumentRole, library: string, operation: string, current: boolean
  ) => {
    const attempt = openings.get(operation);
    try {
      const db = getDatabase();
      if (!attempt || attempt.origin !== 'special:open' || attempt.checked || !isSpecialRole(role) || attempt.role !== role ||
          db !== attempt.db || !library || !db.isCurrentLibraryPath(library)) {
        throw Object.assign(new Error(), { code: 'WRONG_LIBRARY' });
      }
      if (current && (attempt.id === null || db.specialDocumentId(role) !== attempt.id)) {
        throw Object.assign(new Error(), { code: 'UNAVAILABLE' });
      }
      const target = current ? null : db.getOrCreateSpecialDocument(role, attempt.id);
      attempt.checked = true;
      log.record('SQLite', attempt.origin, 'cible', 'PENDING', operation, attempt.start);
      return target ? afterChange(target) : null;
    } catch (error) {
      if (attempt) {
        openings.delete(operation);
        log.record('SQLite', attempt.origin, 'cible', failureCode(error), operation, attempt.start);
      }
      throw error;
    }
  });
  registerIpcHandler('documents:get', (_event, id: number) => getDatabase().getDocument(id));
  registerIpcHandler('documents:update', (_event, id: number, input: DocumentInput, expectedLibraryPath?: string) => {
    const operation = randomUUID();
    const start = Date.now();
    let step = 'cible';
    const progress = (next: string) => {
      step = next;
      log.record(next === 'cible' ? 'IPC' : 'SQLite', 'documents:update', step, 'PENDING', operation, start);
    };
    try {
      log.record('Interface', 'documents:update', 'instantané reçu', 'PENDING', operation, start);
      progress('cible');
      const database = getDatabase();
      if (expectedLibraryPath !== undefined && (!expectedLibraryPath || !database.isCurrentLibraryPath(expectedLibraryPath))) {
        throw Object.assign(new Error(), {code:'WRONG_LIBRARY'});
      }
      const saved = database.updateDocument(id, input, progress);
      log.record('SQLite', 'documents:update', 'commit', 'VERIFIED', operation, start);
      return afterChange(saved);
    } catch (error) {
      log.record(step === 'cible' ? 'IPC' : 'SQLite', 'documents:update', step, failureCode(error), operation, start);
      throw error;
    }
  });
  registerIpcHandler('documents:mark-opened', (_event, id: number, library: string, operation?: string, current?: boolean) => {
    const attempt = operation ? openings.get(operation) : undefined;
    try {
      const db = getDatabase();
      if (!library || !db.isCurrentLibraryPath(library) ||
          (operation && (!attempt || attempt.db !== db || attempt.id !== id || attempt.checked))) {
        throw Object.assign(new Error(), { code: 'WRONG_LIBRARY' });
      }
      if (attempt?.origin === 'special:open') throw new Error('Commande invalide.');
      if (attempt && (db.activeDocumentRole(id) !== (attempt.role ?? null) ||
          !db.isFileMenuTarget(id, attempt.origin === 'file:favorite'))) {
        throw Object.assign(new Error(), { code: 'UNAVAILABLE' });
      }
      const target = current && attempt ? null : db.markOpened(id, attempt ? attempt.role ?? null : undefined);
      if (attempt) {
        attempt.checked = true;
        log.record('SQLite', attempt.origin, 'cible', 'PENDING', operation, attempt.start);
      }
      return target ? afterChange(target) : null;
    } catch (error) {
      if (attempt && operation) {
        openings.delete(operation);
        log.record('SQLite', attempt.origin, 'cible', failureCode(error), operation, attempt.start);
      }
      refreshFileMenu();
      throw error;
    }
  });
  registerIpcHandler('documents:trash', (_event, id: number) => afterChange(getDatabase().trashDocument(id)));
  registerIpcHandler('documents:restore', (_event, id: number) => afterChange(getDatabase().restoreDocument(id)));
  registerIpcHandler('documents:empty-trash', () => getDatabase().emptyTrash());
  registerIpcHandler('app:approve-close', () => {
    closeApproved = true;
    mainWindow?.close();
  });
}

function sendLibraryMenuAction(action: LibraryMenuAction): void {
  mainWindow?.webContents.send('library:menu-action', action);
}

function sendFileMenuAction(action: FileMenuAction): void {
  mainWindow?.webContents.send('file:menu-action', action);
}

function sendSearchMenuAction(action: SearchMenuAction): void {
  mainWindow?.webContents.send('search:menu-action', action);
}

function knownLibraryLabels(libraries: KnownLibrary[]): Map<string, string> {
  const basenameCounts = new Map<string, number>();
  for (const library of libraries) {
    const baseName = path.basename(library.path);
    basenameCounts.set(baseName.toLocaleLowerCase('en-US'), (basenameCounts.get(baseName.toLocaleLowerCase('en-US')) ?? 0) + 1);
  }
  return new Map(libraries.map((library) => {
    const baseName = path.basename(library.path);
    const duplicate = (basenameCounts.get(baseName.toLocaleLowerCase('en-US')) ?? 0) > 1;
    const label = duplicate ? `${baseName} — ${path.basename(path.dirname(library.path))}` : baseName;
    return [library.path, library.available ? label : `${label} [introuvable]`];
  }));
}

const editEntries: { action: EditAction; label: string; targets: EditTarget[] }[] = [
  { action: 'rename', label: 'Renommer', targets: ['folder', 'document', 'special'] },
  { action: 'trash', label: 'Mettre à la corbeille', targets: ['document'] },
  { action: 'delete-folder', label: 'Supprimer le dossier', targets: ['folder'] },
  { action: 'restore', label: 'Restaurer', targets: ['deleted'] },
];

function refreshApplicationMenu(): void {
  const manager = getLibraryManager();
  const knownLibraries = getLibraryHistory().getKnownLibraries();
  const labels = knownLibraryLabels(knownLibraries);
  const knownItems: MenuItemConstructorOptions[] = knownLibraries.length > 0
    ? knownLibraries.map((library) => ({
        label: labels.get(library.path),
        type: 'checkbox',
        checked: manager.getDatabase().isCurrentLibraryPath(library.path),
        enabled: library.available,
        click: () => sendLibraryMenuAction({ action: 'known', path: library.path }),
      }))
    : [{ label: 'Aucune bibliothèque connue', enabled: false }];
  const db = manager.getDatabase();
  const savedSearches = db.listSavedSearches();
  const template: MenuItemConstructorOptions[] = [
    {
      label: 'Fichier',
      submenu: [
        ...documentMenus(db, (origin, id) => requestOpen(db, origin, id)),
        { type: 'separator' },
        {
          label: 'Ouvrir le TODO',
          accelerator: 'CommandOrControl+Shift+T',
          click: () => sendFileMenuAction({ action: 'open-todo' }),
        },
        { type: 'separator' },
        {
          label: 'Exporter en texte (.txt)…',
          enabled: documentExportAvailable,
          click: () => sendFileMenuAction({ action: 'export-text' }),
        },
      ],
    },
    {
      label: 'Édition',
      submenu: editEntries.map(({ action, label, targets }) => ({
        id: 'edit-' + action, label, enabled: targets.includes(editTarget),
        click: () => mainWindow?.webContents.send('edit:action', action),
      })),
    },
    {
      label: 'Bibliothèque',
      submenu: [
        { label: 'Nouvelle bibliothèque…', click: () => sendLibraryMenuAction({ action: 'new' }) },
        { label: 'Ouvrir une bibliothèque…', click: () => sendLibraryMenuAction({ action: 'open' }) },
        { label: 'Bibliothèques connues', submenu: knownItems },
        { type: 'separator' },
        { label: 'Sauvegarder une copie…', click: () => sendLibraryMenuAction({ action: 'backup' }) },
      ],
    },
    {
      label: 'Affichage',
      submenu: [{
        label: 'Thème',
        submenu: themes.map(({ id: theme, label }) => ({
          id: `theme-${theme}`,
          label,
          type: 'radio',
          checked: selectedTheme === theme,
          click: () => mainWindow?.webContents.send('view:choose-theme', theme),
        })),
      }, {
        label: 'Ordre de l’explorateur',
        submenu: (['manual', 'alphabetical'] as const).map((order) => ({
          id: `explorer-order-${order}`,
          label: order === 'manual' ? 'Manuel' : 'Alphabétique',
          type: 'radio',
          checked: explorerOrder === order,
          click: () => mainWindow?.webContents.send('view:choose-explorer-order', order),
        })),
      }, { type: 'separator' }, {
        id: 'line-numbers', label: 'Numéros de ligne', type: 'checkbox',
        accelerator: 'CommandOrControl+Shift+L', checked: lineNumbersVisible,
        click: () => mainWindow?.webContents.send('view:toggle-line-numbers'),
      }, {
        id: 'go-to-line', label: 'Aller à la ligne…', accelerator: 'CommandOrControl+Shift+G',
        enabled: searchMenuState.canFindDocument,
        click: () => mainWindow?.webContents.send('view:go-to-line'),
      }],
    },
    buildSearchMenu(savedSearches, searchMenuState, sendSearchMenuAction),
    {
      label: 'Outils',
      submenu: [{ label: 'Caractères spéciaux…', accelerator: 'CommandOrControl+Shift+U',
        click: () => mainWindow?.webContents.send('tools:toggle-characters') },
        { label: 'Calculatrice…', accelerator: 'CommandOrControl+Shift+C',
          click: () => mainWindow?.webContents.send('tools:open-calculator') },
        { label: 'Substitutions…', click: () => mainWindow?.webContents.send('substitutions:open') },
        { label: 'Diagnostic…', click: () => mainWindow?.webContents.send('diagnostic:open') }],
    },
  ];
  const helpEntries: [HelpTab, string][] = [
    ['presentation', 'Présentation de Textothèque…'], ['shortcuts', 'Raccourcis clavier…'],
    ['version', 'Version…'], ['tools', 'Outils et composants…'],
  ];
  const help: MenuItemConstructorOptions = {
    label: 'Aide',
    submenu: helpEntries.map(([tab, label]) => ({
      accelerator: tab === 'presentation' ? 'F1' : undefined,
      label, click: () => mainWindow?.webContents.send('help:open', {
        tab, schema: CURRENT_SCHEMA_VERSION, packaged: app.isPackaged,
      }),
    })),
  };
  // Removing background commands from the modal menu also suspends their native accelerators.
  if (substitutionsOpen) {
    Menu.setApplicationMenu(Menu.buildFromTemplate([...template, help].map(({label}) => ({label,enabled:false,submenu:[]}))));
    return;
  }
  if (diagnosticOpen) {
    const tools = template.find(entry => entry.label === 'Outils')!;
    const diagnostic = (tools.submenu as MenuItemConstructorOptions[]).find(entry => entry.label === 'Diagnostic…')!;
    Menu.setApplicationMenu(Menu.buildFromTemplate([...template, help].map(entry =>
      entry === tools ? { label: 'Outils', submenu: [diagnostic] } : { label: entry.label, enabled: false, submenu: [] })));
    return;
  }
  const background = helpOpen ? template.map(({ label }) => ({ label, enabled: false, submenu: [] })) : template;
  Menu.setApplicationMenu(Menu.buildFromTemplate([...background, help]));
}

async function createWindow(show = true): Promise<void> {
  helpOpen = false;
  closeApproved = false;
  documentExportAvailable = false;
  mainWindow = new BrowserWindow({
    show: false,
    width: 1280,
    height: 820,
    minWidth: 980,
    minHeight: 640,
    title: `Textothèque${app.isPackaged ? '' : ' DEV'} · ${app.getVersion()}`,
    icon: windowIcon,
    backgroundColor: '#f5f2ec',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindow.webContents.on('did-finish-load', () => {
    if (helpOpen || diagnosticOpen || substitutionsOpen) {
      substitutionsOpen = false;
      diagnosticOpen = false;
      helpOpen = false;
      refreshApplicationMenu();
    }
  });
  mainWindow.on('page-title-updated', event => event.preventDefault());
  if (process.platform === 'win32') {
    mainWindow.setAppDetails({ appId: appUserModelId, appIconPath: windowIcon });
  }
  const rendererTarget = resolveRendererTarget(app.isPackaged, __dirname);
  try {
    if (rendererTarget.kind === 'url') await mainWindow.loadURL(rendererTarget.value);
    else await mainWindow.loadFile(rendererTarget.value);
  } finally {
    if (show) mainWindow.show();
  }

  refreshApplicationMenu();

  mainWindow.on('close', (event) => {
    if (closeApproved) {
      return;
    }

    event.preventDefault();
    mainWindow?.webContents.send('app:close-requested');
  });
}

async function runPackagedSmokeCheck(): Promise<void> {
  const reportPath = process.env.TEXTOTHEQUE_PACKAGED_SMOKE_REPORT;
  if (!app.isPackaged) throw new Error('Le smoke test package exige un executable package.');
  if (!testUserDataPath || !process.env.TEXTOTHEQUE_DB_PATH || !process.env.TEXTOTHEQUE_LIBRARY_HISTORY_PATH || !reportPath) {
    throw new Error('Le smoke test package exige tous les chemins temporaires controles.');
  }

  await createWindow(false);
  if (!mainWindow) throw new Error('La fenetre packagee n a pas ete creee.');

  const result = await mainWindow.webContents.executeJavaScript(`(async () => {
    const waitFor = async (predicate, label, timeout = 8000) => {
      const start = Date.now();
      while (Date.now() - start < timeout) {
        const value = predicate();
        if (value) return value;
        await new Promise((resolve) => setTimeout(resolve, 50));
      }
      throw new Error('Timeout: ' + label);
    };
    await waitFor(() => window.textotheque && document.querySelector('.app-shell'), 'renderer et preload');
    const library = await window.textotheque.getLibraryInfo();
    document.querySelector('button[title^="Nouveau document"]').click();
    await waitFor(() => document.querySelector('.content-editor'), 'editeur du nouveau document');
    const created = (await window.textotheque.listDocuments()).at(-1);
    if (!created) throw new Error('Le document smoke n a pas ete cree.');
    const editor = document.querySelector('.content-editor');
    const valueSetter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set;
    valueSetter.call(editor, 'motpackaged autosave');
    editor.dispatchEvent(new Event('input', { bubbles: true }));
    await waitFor(() => document.querySelector('.title-dirty-marker'), 'etat dirty autosave');
    await waitFor(() => !document.querySelector('.title-dirty-marker'), 'autosave persiste', 10000);
    const persisted = await window.textotheque.getDocument(created.id);
    const operation = await window.textotheque.beginSpecial('todo', library.path, null);
    const todo = await window.textotheque.getOrCreateSpecialDocument('todo', library.path, operation, false);
    const criteria = {
      query: 'motpackaged', fields: ['title', 'content', 'notes'], matchMode: 'all',
      folderSelection: { folderIds: [], includeUnclassified: false }, statuses: [], favoriteOnly: false,
      created: { period: 'all', from: null, to: null }, modified: { period: 'all', from: null, to: null },
      sortBy: 'relevance', direction: 'desc',
    };
    const search = await window.textotheque.searchDocuments(criteria);
    const saved = await window.textotheque.createSavedSearch({ name: 'Smoke package', ...criteria }, library.path);
    const savedList = await window.textotheque.listSavedSearches();
    return {
      statusVersion: document.querySelector('.status-bar span:last-child')?.textContent,
      protocol: location.protocol,
      href: location.href,
      preload: typeof window.textotheque.listDocuments === 'function',
      schemaVersion: library.userVersion,
      autosave: persisted && persisted.content === 'motpackaged autosave',
      search: search.some((item) => item.id === created.id),
      todo: todo.special_role === 'todo',
      savedSearch: savedList.some((item) => item.id === saved.id),
    };
  })()`);

  const report = {
    packaged: app.isPackaged,
    name: app.getName(),
    version: app.getVersion(),
    windowTitle: mainWindow.getTitle(),
    userData: app.getPath('userData'),
    database: getDatabasePath(),
    renderer: resolveRendererTarget(app.isPackaged, __dirname),
    ...result,
  };
  fs.writeFileSync(path.resolve(reportPath), `${JSON.stringify(report, null, 2)}\n`, 'utf8');
  mainWindow.destroy();
  mainWindow = null;
  libraryManager?.close();
  libraryManager = null;
  app.quit();
}

async function runConcurrentRuntimeCheck(): Promise<void> {
  const reportPath = process.env.TEXTOTHEQUE_CONCURRENT_REPORT;
  const releasePath = process.env.TEXTOTHEQUE_CONCURRENT_RELEASE;
  if (!testUserDataPath || !process.env.TEXTOTHEQUE_DB_PATH || !process.env.TEXTOTHEQUE_LIBRARY_HISTORY_PATH || !reportPath || !releasePath) {
    throw new Error('Le test simultane exige tous les chemins temporaires controles.');
  }
  await createWindow(process.argv.includes('--textotheque-show-test-window'));
  if (!mainWindow) throw new Error('La fenetre du test simultane n a pas ete creee.');
  const titleAfterLoad = mainWindow.getTitle();
  const titleUpdated = new Promise<void>(resolve => mainWindow!.once('page-title-updated', () => resolve()));
  await mainWindow.webContents.executeJavaScript("document.title = 'Titre de test du renderer'");
  await titleUpdated;
  const rendererResult = await mainWindow.webContents.executeJavaScript(`(async () => {
    const library = await window.textotheque.getLibraryInfo();
    const document = await window.textotheque.createDocument(null);
    await window.textotheque.updateDocument(document.id, {
      title: 'Runtime simultane', content: 'profil independant', notes: '',
      status: 'active', favorite: false, folder_id: null,
    }, library.path);
    const page = window.document;
    page.querySelector('.nav-view-button').click();
    for (let i = 0; i < 100 && !page.querySelector('.document-catalog'); i++) {
      await new Promise(resolve => setTimeout(resolve, 20));
    }
    if (!page.querySelector('.document-catalog')) throw new Error('Catalogue indisponible');
    return { href: location.href, protocol: location.protocol, preload: typeof window.textotheque.listDocuments === 'function',
      statusVersion: page.querySelector('.status-bar span:last-child')?.textContent, library };
  })()`);
  fs.writeFileSync(path.resolve(reportPath), `${JSON.stringify({
    packaged: app.isPackaged,
    name: app.getName(),
    userData: app.getPath('userData'),
    sessionData: app.getPath('sessionData'),
    database: getDatabasePath(),
    history: process.env.TEXTOTHEQUE_LIBRARY_HISTORY_PATH,
    windowTitle: mainWindow.getTitle(),
    titleAfterLoad,
    ...rendererResult,
  }, null, 2)}\n`, 'utf8');
  const interval = setInterval(() => {
    if (!fs.existsSync(path.resolve(releasePath))) return;
    clearInterval(interval);
    mainWindow?.destroy();
    libraryManager?.close();
    app.quit();
  }, 100);
}

function openWindow(): void {
  void createWindow().catch((error: unknown) => {
    console.error('[Electron createWindow]', error);
  });
}

async function runIpcErrorCheck(): Promise<void> {
  const checkWindow = new BrowserWindow({
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  await checkWindow.loadURL('data:text/html,<html><body>ipc error check</body></html>');
  const result = await checkWindow.webContents.executeJavaScript(`
    (async () => {
      try {
        await window.textotheque.listDocuments();
        return { rejected: false, message: null };
      } catch (error) {
        return {
          rejected: true,
          message: error instanceof Error ? error.message : String(error),
        };
      }
    })()
  `);

  console.log(`textotheque ipc error check: ${JSON.stringify(result)}`);
  checkWindow.destroy();
  app.quit();
}

app.whenReady().then(async () => {
  if (transition) {
    const history = process.env.TEXTOTHEQUE_LIBRARY_HISTORY_PATH ?? path.join(activeUserDataPath, 'library-history.json');
    const previous = path.join(process.env.LOCALAPPDATA!, 'Textotheque');
    if (fs.lstatSync(previous).isSymbolicLink()) throw new Error('Dossier redirigé');
    await saveSquirrelState(activeUserDataPath, getDatabasePath(), history);
    app.exit(0);
    return;
  }
  if (identityCheckRequested) {
    console.log(
      `textotheque app identity: ${JSON.stringify({
        name: app.getName(),
        appData: app.getPath('appData'),
        userData: app.getPath('userData'),
        defaultUserData: runtimeProfile.userDataPath,
        sessionData: app.getPath('sessionData'),
        database: getDatabasePath(),
        libraryHistory: process.env.TEXTOTHEQUE_LIBRARY_HISTORY_PATH ?? path.join(activeUserDataPath, 'library-history.json'),
        packaged: app.isPackaged,
        displayName: runtimeProfile.displayName,
        profileName: runtimeProfile.profileName,
        renderer: resolveRendererTarget(app.isPackaged, __dirname),
      })}`
    );
    app.quit();
    return;
  }

  void log.initialize();
  registerIpcHandlers();
  if (ipcErrorCheckRequested) {
    void runIpcErrorCheck().catch((error: unknown) => {
      console.error('[IPC error check]', error);
      app.exit(1);
    });
    return;
  }

  if (packagedSmokeCheckRequested) {
    void runPackagedSmokeCheck().catch((error: unknown) => {
      console.error('[Packaged smoke check]', error);
      app.exit(1);
    });
    return;
  }

  if (concurrentRuntimeCheckRequested) {
    void runConcurrentRuntimeCheck().catch((error: unknown) => {
      console.error('[Concurrent runtime check]', error);
      app.exit(1);
    });
    return;
  }

  libraryManager = new ActiveLibraryManager(getDatabasePath(), undefined, getLibraryHistory());
  const ready = await libraryManager.prepareStartup(async source => {
    const choice = await dialog.showMessageBox({
      type: 'question', buttons: ['Sauvegarder et migrer', 'Annuler'], cancelId: 1, defaultId: 1,
      message: 'Mettre à jour la bibliothèque pour Textothèque ?',
      detail: source.path + '\nUne sauvegarde sera vérifiée avant la migration. Annuler ferme Textothèque sans modifier la bibliothèque.'
    });
    return choice.response === 0;
  });
  if (!ready) return app.quit();
  openWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      openWindow();
    }
  });
}).catch(() => {
  if (!transition) dialog.showErrorBox('Textothèque', 'Ouverture impossible. Vérifiez la bibliothèque et l’espace disponible avant de réessayer.');
  app.exit(1);
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('before-quit', () => {
  libraryManager?.close();
});

app.once('will-quit', event => {
  event.preventDefault();
  void Promise.race([log.flush(), new Promise(resolve => setTimeout(resolve, 350))]).then(() => app.quit());
});
