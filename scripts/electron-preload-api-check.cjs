const path = require('node:path');
const { app, BrowserWindow, ipcMain } = require('electron');

app
  .whenReady()
  .then(async () => {
    ipcMain.handle('library:get-info', () => ({
      path: 'C:\\temporary\\textotheque.sqlite',
      fileName: 'textotheque.sqlite',
      applicationId: 1413830735,
      userVersion: 6,
      isTextotheque: true,
    }));
    ipcMain.handle('substitutions:read', () => ({version:1,enabled:true,rules:[]}));
    ipcMain.handle('substitutions:write', (_event, previous, next) => previous.enabled ? {id:'test',settings:next} : null);
    ipcMain.handle('web:open', (_event, address) => address === 'https://example.org/');
    let exportAvailable = false;
    ipcMain.handle('file:set-export-available', (_event, available) => {
      exportAvailable = available;
    });
    ipcMain.handle('file:export-text', (event, draft) => {
      event.sender.send('file:menu-action', { action: 'open-document', id: 8, operation: 'fixture', libraryPath: 'fixture.sqlite' });
      event.sender.send('file:menu-action', { action: 'open-todo' });
      event.sender.send('file:menu-action', { action: 'export-text' });
      return { canceled: false, fileName: `${draft.title}.txt` };
    });
    ipcMain.handle('library:backup', () => ({ canceled: true, path: null, fileName: null, error: null }));
    ipcMain.handle('library:get-startup-notice', () => 'fallback temporaire');
    ipcMain.handle('library:choose-open', () => ({
      status: 'compatible',
      inspection: { path: 'C:\\temporary\\other.sqlite', compatibility: 'compatible' },
      library: null,
      backupPath: null,
    }));
    ipcMain.handle('library:open', (_event, candidatePath, migrationApproved) => ({
      status: 'opened',
      inspection: { path: candidatePath, compatibility: 'compatible' },
      library: { path: candidatePath, fileName: 'other.sqlite', applicationId: 1413830735, userVersion: 6, isTextotheque: true },
      backupPath: migrationApproved ? 'C:\\temporary\\pre-migration.sqlite' : null,
    }));
    ipcMain.handle('library:inspect', (_event, candidatePath) => ({
      status: 'compatible', inspection: { path: candidatePath, compatibility: 'compatible' }, library: null, backupPath: null,
    }));
    ipcMain.handle('library:choose-create', (event) => {
      event.sender.send('library:menu-action', { action: 'new' });
      return { status: 'selected', path: 'C:\\temporary\\created.sqlite' };
    });
    ipcMain.handle('library:create', (_event, candidatePath) => ({
      status: 'created',
      library: { path: candidatePath, fileName: 'created.sqlite', applicationId: 1413830735, userVersion: 6, isTextotheque: true },
    }));
    ipcMain.handle('documents:list', () => []);
    ipcMain.handle('documents:list-catalog', (_event, options) => [{
      id: 3,
      title: 'Catalogue',
      folderId: null,
      folderName: null,
      status: 'active',
      favorite: true,
      createdAt: '2026-07-09T00:00:00.000Z',
      updatedAt: '2026-07-09T00:01:00.000Z',
      specialRole: options.sortBy === 'updated_at' && options.direction === 'desc' ? 'todo' : null,
    }]);
    ipcMain.handle('documents:search', (_event, options) => [{
      id: 4,
      title: 'Recherche',
      folderId: null,
      folderName: null,
      status: 'active',
      favorite: false,
      createdAt: '2026-07-09T00:00:00.000Z',
      updatedAt: '2026-07-09T00:01:00.000Z',
      specialRole: null,
      snippet: options.query ? '\uE000résultat\uE001' : null,
      relevance: options.query ? -1 : null,
    }]);
    ipcMain.handle('documents:list-deleted', () => []);
    ipcMain.handle('documents:create', (_event, folderId = null) => ({
      id: 1,
      title: 'Sans titre',
      content: '',
      content_format: 'plain',
      status: 'draft',
      favorite: 0,
      created_at: '2026-07-09T00:00:00.000Z',
      updated_at: '2026-07-09T00:00:00.000Z',
      last_opened_at: '2026-07-09T00:00:00.000Z',
      deleted_at: null,
      notes: '',
      folder_id: folderId,
      special_role: null,
    }));
    ipcMain.handle('special:begin', (_event, role, library) => role === 'todo' && library ? 'fixture' : null);
    ipcMain.handle('documents:get-or-create-special', (_event, role) => ({
      id: 2,
      title: 'TODO',
      content: '',
      content_format: 'plain',
      status: 'active',
      favorite: 0,
      created_at: '2026-07-09T00:00:00.000Z',
      updated_at: '2026-07-09T00:00:00.000Z',
      last_opened_at: '2026-07-09T00:00:00.000Z',
      deleted_at: null,
      notes: '',
      folder_id: null,
      special_role: role,
    }));
    ipcMain.handle('folders:list', () => []);
    ipcMain.handle('folders:create', (_event, parentId) => ({
      id: 1,
      name: 'Nouveau dossier',
      parent_id: parentId,
      position: 1,
      created_at: '2026-07-09T00:00:00.000Z',
      updated_at: '2026-07-09T00:00:00.000Z',
    }));
    ipcMain.handle('folders:rename', (_event, id, name) => ({
      id,
      name: name.trim() || 'Nouveau dossier',
      parent_id: null,
      position: 1,
      created_at: '2026-07-09T00:00:00.000Z',
      updated_at: '2026-07-09T00:01:00.000Z',
    }));
    ipcMain.handle('documents:get', (_event, id) => {
      if (id === -1) {
        throw new Error('forced preload rejection');
      }
      return null;
    });
    ipcMain.handle('documents:update', (_event, id, input) => ({ id, ...input, content_format: 'plain' }));
    ipcMain.handle('documents:mark-opened', (_event, id) => ({ id }));
    ipcMain.handle('documents:trash', (_event, id) => ({ id, deleted_at: '2026-07-09T00:01:00.000Z' }));
    ipcMain.handle('documents:restore', (_event, id) => ({ id, deleted_at: null }));
    ipcMain.handle('documents:empty-trash', () => 2);
    const savedSearchCalls = [];
    const savedDefinition = {
      id: 7,
      name: 'Soutenance récente',
      query: 'instru',
      fields: ['content', 'notes'],
      matchMode: 'all',
      folderSelection: { folderIds: [2, 4], includeUnclassified: true },
      statuses: ['draft', 'active'],
      favoriteOnly: true,
      created: { period: 'custom', from: '2026-08-01', to: '2026-08-15' },
      modified: { period: 'last15days', from: null, to: null },
      sortBy: 'updated_at',
      direction: 'desc',
      createdAt: '2026-08-16T00:00:00.000Z',
      updatedAt: '2026-08-16T00:00:00.000Z',
    };
    ipcMain.handle('saved-searches:list', () => [{ id: 7, name: savedDefinition.name, updatedAt: savedDefinition.updatedAt }]);
    ipcMain.handle('saved-searches:get', (_event, id) => ({ ...savedDefinition, id }));
    ipcMain.handle('saved-searches:create', (_event, input, expectedPath) => {
      savedSearchCalls.push(['create', expectedPath]);
      return { ...savedDefinition, ...input, id: 7 };
    });
    ipcMain.handle('saved-searches:update', (_event, id, input, expectedPath) => {
      savedSearchCalls.push(['update', expectedPath]);
      return { ...savedDefinition, ...input, id };
    });
    ipcMain.handle('saved-searches:rename', (_event, id, name, expectedPath) => {
      savedSearchCalls.push(['rename', expectedPath]);
      return { ...savedDefinition, id, name };
    });
    ipcMain.handle('saved-searches:delete', (_event, id, expectedPath) => {
      savedSearchCalls.push(['delete', expectedPath]);
      return id === 7;
    });
    ipcMain.handle('search:set-menu-state', (event, state) => {
      event.sender.send('search:menu-action', { action: 'open', id: 7 });
      return state;
    });

    const window = new BrowserWindow({
      show: false,
      webPreferences: {
        preload: path.join(__dirname, '..', 'dist-electron', 'preload.cjs'),
        contextIsolation: true,
        nodeIntegration: false,
      },
    });

    await window.loadURL('data:text/html,<html><body>preload check</body></html>');
    const result = await window.webContents.executeJavaScript(`
      (async () => {
        const api = window.textotheque;
        if (!api) return { ok: false, reason: 'window.textotheque missing' };
        const rules = await api.readSubstitutions();
        const result = await api.writeSubstitutions(rules, {...rules,enabled:false});
        if (result?.settings.enabled !== false) throw Error('API substitutions indisponible');
        if (!(await api.openWebUrl('https://example.org/'))) throw Error('API web indisponible');
        if (typeof api.getLibraryInfo !== 'function') return { ok: false, reason: 'getLibraryInfo missing' };
        if (typeof api.backupLibrary !== 'function') return { ok: false, reason: 'backupLibrary missing' };
        if (typeof api.chooseOpenLibrary !== 'function') return { ok: false, reason: 'chooseOpenLibrary missing' };
        if (typeof api.openLibrary !== 'function') return { ok: false, reason: 'openLibrary missing' };
        if (typeof api.inspectLibrary !== 'function') return { ok: false, reason: 'inspectLibrary missing' };
        if (typeof api.chooseCreateLibrary !== 'function') return { ok: false, reason: 'chooseCreateLibrary missing' };
        if (typeof api.createLibrary !== 'function') return { ok: false, reason: 'createLibrary missing' };
        if (typeof api.onLibraryMenuAction !== 'function') return { ok: false, reason: 'onLibraryMenuAction missing' };
        if (typeof api.exportTextDocument !== 'function') return { ok: false, reason: 'exportTextDocument missing' };
        if (typeof api.setDocumentExportAvailable !== 'function') return { ok: false, reason: 'setDocumentExportAvailable missing' };
        if (typeof api.onFileMenuAction !== 'function') return { ok: false, reason: 'onFileMenuAction missing' };
        if (typeof api.listDocuments !== 'function') return { ok: false, reason: 'listDocuments missing' };
        if (typeof api.listDocumentCatalog !== 'function') return { ok: false, reason: 'listDocumentCatalog missing' };
        if (typeof api.searchDocuments !== 'function') return { ok: false, reason: 'searchDocuments missing' };
        if (typeof api.listSavedSearches !== 'function') return { ok: false, reason: 'listSavedSearches missing' };
        if (typeof api.getSavedSearch !== 'function') return { ok: false, reason: 'getSavedSearch missing' };
        if (typeof api.createSavedSearch !== 'function') return { ok: false, reason: 'createSavedSearch missing' };
        if (typeof api.updateSavedSearch !== 'function') return { ok: false, reason: 'updateSavedSearch missing' };
        if (typeof api.renameSavedSearch !== 'function') return { ok: false, reason: 'renameSavedSearch missing' };
        if (typeof api.deleteSavedSearch !== 'function') return { ok: false, reason: 'deleteSavedSearch missing' };
        if (typeof api.setSearchMenuState !== 'function') return { ok: false, reason: 'setSearchMenuState missing' };
        if (typeof api.onSearchMenuAction !== 'function') return { ok: false, reason: 'onSearchMenuAction missing' };
        if (typeof api.listDeletedDocuments !== 'function') return { ok: false, reason: 'listDeletedDocuments missing' };
        if (typeof api.createDocument !== 'function') return { ok: false, reason: 'createDocument missing' };
        if (typeof api.getOrCreateSpecialDocument !== 'function') return { ok: false, reason: 'getOrCreateSpecialDocument missing' };
        if (typeof api.listFolders !== 'function') return { ok: false, reason: 'listFolders missing' };
        if (typeof api.createFolder !== 'function') return { ok: false, reason: 'createFolder missing' };
        if (typeof api.renameFolder !== 'function') return { ok: false, reason: 'renameFolder missing' };
        if (typeof api.trashDocument !== 'function') return { ok: false, reason: 'trashDocument missing' };
        if (typeof api.restoreDocument !== 'function') return { ok: false, reason: 'restoreDocument missing' };
        if (typeof api.emptyTrash !== 'function') return { ok: false, reason: 'emptyTrash missing' };
        if (typeof api.getDocument !== 'function') return { ok: false, reason: 'getDocument missing' };
        const unhandledRejections = [];
        window.addEventListener('unhandledrejection', (event) => {
          unhandledRejections.push(String(event.reason));
        });
        const documents = await api.listDocuments();
        const catalogDocuments = await api.listDocumentCatalog({ sortBy: 'updated_at', direction: 'desc' });
        const searchDocuments = await api.searchDocuments({
          query: 'résultat', fields: ['title', 'content', 'notes'], matchMode: 'all',
          folderSelection: { folderIds: [], includeUnclassified: false }, statuses: [], favoriteOnly: false,
          created: { period: 'all', from: null, to: null },
          modified: { period: 'all', from: null, to: null },
          sortBy: 'relevance', direction: 'asc'
        });
        const libraryInfo = await api.getLibraryInfo();
        const savedSearches = await api.listSavedSearches();
        const savedSearch = await api.getSavedSearch(7);
        const savedInput = { ...savedSearch };
        delete savedInput.id;
        delete savedInput.createdAt;
        delete savedInput.updatedAt;
        const expectedLibraryPath = libraryInfo.path;
        const createdSavedSearch = await api.createSavedSearch(savedInput, expectedLibraryPath);
        const updatedSavedSearch = await api.updateSavedSearch(7, savedInput, expectedLibraryPath);
        const renamedSavedSearch = await api.renameSavedSearch(7, 'Soutenance finale', expectedLibraryPath);
        const deletedSavedSearch = await api.deleteSavedSearch(7, expectedLibraryPath);
        let receivedSearchMenuAction = null;
        const unsubscribeSearchMenu = api.onSearchMenuAction((action) => { receivedSearchMenuAction = action; });
        await api.setSearchMenuState({ activeSavedSearchId: 7, modified: true, canSave: true });
        await new Promise((resolve) => setTimeout(resolve, 0));
        unsubscribeSearchMenu();
        const startupNotice = await api.getLibraryStartupNotice();
        const canceledBackup = await api.backupLibrary();
        const chosenLibrary = await api.chooseOpenLibrary();
        const openedLibrary = await api.openLibrary(chosenLibrary.inspection.path, true);
        const inspectedLibrary = await api.inspectLibrary('C:\\temporary\\known.sqlite');
        const fileMenuActions = [];
        const unsubscribeFileMenu = api.onFileMenuAction((action) => { fileMenuActions.push(action); });
        await api.setDocumentExportAvailable(true);
        const textExport = await api.exportTextDocument({ title: 'Brouillon', content: 'exact\\ncontent' });
        await new Promise((resolve) => setTimeout(resolve, 0));
        unsubscribeFileMenu();
        let receivedMenuAction = null;
        const unsubscribeMenu = api.onLibraryMenuAction((action) => { receivedMenuAction = action; });
        const createSelection = await api.chooseCreateLibrary();
        await new Promise((resolve) => setTimeout(resolve, 0));
        unsubscribeMenu();
        const createdLibrary = await api.createLibrary(createSelection.path);
        const deletedDocuments = await api.listDeletedDocuments();
        const folders = await api.listFolders();
        const createdFolder = await api.createFolder(null,libraryInfo.path);
        const created = await api.createDocument(createdFolder.id);
        const op = await api.beginSpecial('todo', libraryInfo.path, null);
        if (!op) throw Error('Début ouverture spéciale');
        const todo = await api.getOrCreateSpecialDocument('todo', libraryInfo.path, op, false);
        const renamedFolder = await api.renameFolder(createdFolder.id, 'Notes');
        const trashed = await api.trashDocument(created.id);
        const restored = await api.restoreDocument(created.id);
        const emptied = await api.emptyTrash();
        let rejectionWasCaught = false;
        try {
          await api.getDocument(-1);
        } catch (error) {
          rejectionWasCaught = error instanceof Error && error.message.includes('forced preload rejection');
        }
        await new Promise((resolve) => setTimeout(resolve, 0));
        return {
          ok: Array.isArray(documents) &&
            catalogDocuments.length === 1 &&
            catalogDocuments[0].title === 'Catalogue' &&
            catalogDocuments[0].favorite === true &&
            catalogDocuments[0].specialRole === 'todo' &&
            !Object.prototype.hasOwnProperty.call(catalogDocuments[0], 'content') &&
            searchDocuments.length === 1 &&
            searchDocuments[0].snippet.includes('résultat') &&
            searchDocuments[0].relevance === -1 &&
            !Object.prototype.hasOwnProperty.call(searchDocuments[0], 'content') &&
            libraryInfo.fileName === 'textotheque.sqlite' &&
            libraryInfo.applicationId === 1413830735 &&
            libraryInfo.userVersion === 6 &&
            savedSearches[0].name === 'Soutenance récente' &&
            savedSearch.id === 7 &&
            createdSavedSearch.folderSelection.folderIds.join(',') === '2,4' &&
            updatedSavedSearch.modified.period === 'last15days' &&
            renamedSavedSearch.name === 'Soutenance finale' &&
            deletedSavedSearch === true &&
            receivedSearchMenuAction?.action === 'open' &&
            receivedSearchMenuAction?.id === 7 &&
            startupNotice === 'fallback temporaire' &&
            canceledBackup.canceled === true &&
            canceledBackup.path === null &&
            chosenLibrary.status === 'compatible' &&
            openedLibrary.status === 'opened' &&
            openedLibrary.library.fileName === 'other.sqlite' &&
            openedLibrary.backupPath.endsWith('pre-migration.sqlite') &&
            inspectedLibrary.status === 'compatible' &&
            fileMenuActions.map(item => item.action).join(',') === 'open-document,open-todo,export-text' &&
            fileMenuActions[0].id === 8 && fileMenuActions[0].operation === 'fixture' &&
            fileMenuActions[0].libraryPath === 'fixture.sqlite' &&
            textExport.canceled === false &&
            textExport.fileName === 'Brouillon.txt' &&
            receivedMenuAction?.action === 'new' &&
            createdLibrary.status === 'created' &&
            createdLibrary.library.fileName === 'created.sqlite' &&
            Array.isArray(deletedDocuments) &&
            Array.isArray(folders) &&
            created &&
            created.id === 1 &&
            created.folder_id === createdFolder.id &&
            todo.special_role === 'todo' &&
            createdFolder &&
            createdFolder.name === 'Nouveau dossier' &&
            renamedFolder &&
            renamedFolder.name === 'Notes' &&
            Boolean(trashed.deleted_at) &&
            restored.deleted_at === null &&
            emptied === 2 &&
            rejectionWasCaught &&
            unhandledRejections.length === 0,
          reason: 'ok'
        };
      })()
    `);

    if (!result.ok) {
      throw new Error(`Preload API check failed: ${result.reason}`);
    }
    if (!exportAvailable) {
      throw new Error('Preload API check failed: export availability was not forwarded');
    }
    if (savedSearchCalls.length !== 4 || savedSearchCalls.some((call) => call[1] !== 'C:\\temporary\\textotheque.sqlite')) {
      throw new Error(`Preload API check failed: saved search library context was not forwarded (${JSON.stringify(savedSearchCalls)})`);
    }

    console.log('preload api ok');
    window.close();
    app.quit();
  })
  .catch((error) => {
    console.error(error);
    app.exit(1);
  });
