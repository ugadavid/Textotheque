const assert = require('node:assert/strict');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { createTestTempDirectory, removeTestTempDirectory } = require('./test-temp-directory.cjs');

// Executed inside the real renderer. The parent owns the temporary profile and database.
async function exerciseNavigation() {
  const find = (selector) => document.querySelector(selector);
  const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  async function waitFor(read, label) {
    for (let attempt = 0; attempt < 150; attempt++) {
      const value = read();
      if (value) return value;
      await pause(20);
    }
    throw new Error(label);
  }
  const advanced = () => find('.advanced-search-button').click();
  const panel = () => find('.advanced-search-panel');
  const toggle = () => find('.search-criteria-toggle');
  const title = () => find('.title-input')?.value;
  const editor = () => find('.content-editor');
  const rows = () => [...document.querySelectorAll('.catalog-row')];
  const row = (name) => rows().find((item) => item.querySelector('.catalog-cell-text').textContent === name);
  function toolbarGeometry() {
    const header = find('.editor-toolbar');
    const bounds = header.getBoundingClientRect();
    const metadata = header.querySelector('.toggle-metadata-button').getBoundingClientRect();
    const centerY = metadata.top + metadata.height / 2;
    return {
      rightInset: header.parentElement.getBoundingClientRect().right - metadata.right,
      rightGap: bounds.right - metadata.right,
      topInset: metadata.top - bounds.top,
      singleRow: [...header.children].every((control) => {
        const rect = control.getBoundingClientRect();
        return rect.top <= centerY && centerY <= rect.bottom;
      }),
    };
  }
  await waitFor(() => find('.advanced-search-button') && find('.library-name')?.textContent.includes('fixture.sqlite'), 'Initialisation DEV');
  advanced();
  await waitFor(panel, 'Critères visibles à l’entrée');
  advanced();
  await waitFor(() => find('#catalog-title')?.textContent === 'Tous les textes' && !editor(), 'Sortie sans document');

  const api = window.textotheque;
  for (const name of ['Alpha', 'Beta']) {
    const doc = await api.createDocument();
    await api.updateDocument(doc.id, {title: name, content: name, notes: '', status: 'draft', folder_id: null, favorite: name === 'Beta'});
  }
  advanced();
  (await waitFor(() => row('Alpha'), 'Document Alpha dans les résultats')).click();
  await waitFor(() => title() === 'Alpha' && editor().value === 'Alpha', 'Ouverture de Alpha');
  const editing = toolbarGeometry();
  advanced();
  (await waitFor(() => find('.favorite-only-filter input'), 'Filtre favori')).click();
  await waitFor(() => rows().length === 1 && row('Beta'), 'Beta seul résultat');
  const searching = toolbarGeometry();
  if (Math.abs(searching.rightGap) > 1 || Math.abs(searching.rightInset - editing.rightInset) > 1 ||
      Math.abs(searching.topInset - editing.topInset) > 1) throw Error('Ancrage Métadonnées différent en recherche');
  if (!editing.singleRow || !searching.singleRow) throw Error('Une seule ligne attendue pour les deux barres à cette largeur');
  if (find('#catalog-title').textContent !== 'Recherche' || find('.catalog-heading .eyebrow')) throw Error('En-tête redondant');
  const button = find('.advanced-search-button').getBoundingClientRect();
  const chevron = toggle().getBoundingClientRect();
  const gap = chevron.left - button.right;
  const centerOffset = (chevron.top + chevron.height / 2) - (button.top + button.height / 2);
  if (gap < 7 || gap > 13 || Math.abs(centerOffset) > 4) {
    throw Error('Espacement ou alignement inattendu entre le bouton et le chevron');
  }
  const firstRow = row('Beta');
  toggle().click();
  await waitFor(() => !panel() && toggle().ariaExpanded === 'false', 'Repli indépendant');
  toggle().click();
  await waitFor(() => panel() && toggle().ariaExpanded === 'true' && find('.favorite-only-filter input').checked, 'Dépli et critères conservés');
  if (firstRow !== row('Beta')) throw Error('Résultats remplacés pendant le repli');
  toggle().click();
  await waitFor(() => !panel(), 'Repli avant retour');
  advanced();
  await waitFor(() => title() === 'Alpha' && editor().value === 'Alpha', 'Retour à Alpha malgré le résultat Beta');

  const draft = 'Brouillon de recette';
  Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(editor(), draft);
  editor().dispatchEvent(new Event('input', { bubbles: true }));
  await waitFor(() => find('.title-dirty-marker'), 'Brouillon modifié');
  advanced();
  (await waitFor(() => row('Beta'), 'Résultat Beta depuis un brouillon')).click();
  (await waitFor(() => find('.confirm-dialog .secondary-button'), 'Garde-fou de changement de document')).click();
  advanced();
  await waitFor(() => title() === 'Alpha' && editor().value === draft, 'Retour au brouillon intact');
  await waitFor(() => !find('.title-dirty-marker'), 'Sauvegarde automatique');
  if (!(await api.listDocuments()).some((doc) => doc.title === 'Alpha' && doc.content === draft)) throw Error('Brouillon non persisté');
  advanced();
  (await waitFor(() => row('Beta'), 'Résultat Beta après sauvegarde')).click();
  await waitFor(() => title() === 'Beta', 'Ouverture volontaire de Beta');
  advanced();
  await waitFor(panel, 'Nouvelle recherche depuis Beta');
  advanced();
  await waitFor(() => title() === 'Beta', 'Origine précédente invalidée');
  advanced();
  await waitFor(panel, 'Recherche avant changement de vue');
  find('.nav-view-button').click();
  await waitFor(() => find('#catalog-title')?.textContent === 'Tous les textes', 'Navigation volontaire vers le catalogue');
  advanced();
  await waitFor(panel, 'Recherche depuis le catalogue');
  advanced();
  await waitFor(() => find('#catalog-title')?.textContent === 'Tous les textes' && row('Beta'), 'Retour au catalogue');
  row('Beta').click();
  await waitFor(() => title() === 'Beta', 'Beta rouvert depuis le catalogue');
  advanced();
  await waitFor(panel, 'Recherche avant Échap');
  window.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape', bubbles: true}));
  await waitFor(() => title() === 'Beta', 'Échap restaure la navigation');
  advanced();
  await waitFor(panel, 'Recherche avant indisponibilité');
  const beta = (await api.listDocuments()).find((doc) => doc.title === 'Beta');
  await api.trashDocument(beta.id);
  advanced();
  await waitFor(() => find('#catalog-title')?.textContent === 'Tous les textes' && row('Alpha') && !row('Beta') && !editor(), 'Origine supprimée');
}

async function checkFind(win) {
  const { Menu } = require('electron');
  const read = code => win.webContents.executeJavaScript(code);
  const local = '.toolbar-search input[placeholder="Rechercher dans ce document…"]';
  const global = ".toolbar-search input";
  const area = ".content-editor";
  const click = selector => read(`document.querySelector(${JSON.stringify(selector)}).click()`);
  const focused = selector => read(`document.activeElement?.matches(${JSON.stringify(selector)})`);
  async function until(fn, label) {
    for (let i = 0; i < 160; i++) {
      if (await fn()) return;
      await new Promise(resolve => setTimeout(resolve, 25));
    }
    throw Error(label);
  }
  async function capture(name) {
    if (!process.argv.includes('--captures')) return;
    const dir = path.resolve('reports', '060a', 'captures');
    const fs = require('node:fs');
    fs.mkdirSync(dir, {recursive: true});
    fs.writeFileSync(path.join(dir, name + '.png'), (await win.webContents.capturePage()).toPNG());
  }
  function key(keyCode, modifiers = []) {
    win.webContents.sendInputEvent({type:'keyDown', keyCode, modifiers});
    win.webContents.sendInputEvent({type:'keyUp', keyCode, modifiers});
  }
  const menu = () => Menu.getApplicationMenu().items.find(item => item.label === 'Recherche').submenu.items;
  const localItem = () => menu().find(item => item.label === 'Rechercher dans le document…');
  const count = expected => until(() => read(`document.querySelector('.document-find-actions output')?.textContent === ${JSON.stringify(expected)}`), expected);
  const selection = () => read("(() => {const e=document.querySelector('.content-editor');return [e.selectionStart,e.selectionEnd,e.value.slice(e.selectionStart,e.selectionEnd),e.scrollTop]})()");
  assert.equal(localItem().accelerator, 'CommandOrControl+Shift+F');
  await until(() => !localItem().enabled, 'Catalogue sans cible locale');
  await click('.catalog-row');
  await until(() => localItem().enabled, 'Éditeur actif');
  win.focus();
  key('F',['control']);
  await until(() => focused(global), 'Ctrl+F');
  for (const char of 'Alpha') {
    win.webContents.sendInputEvent({type:'char',keyCode:char});
  }
  await until(() => read("document.querySelector('.document-catalog') && document.querySelector('.toolbar-search input').value === 'Alpha'"), 'Saisie globale continue');
  assert.ok(await focused(global));
  assert.deepEqual(await read("[(document.activeElement).selectionStart,document.activeElement.selectionEnd]"), [5,5]);
  await click('.catalog-sort-button');
  key('F',['control']);
  await until(() => focused(global), 'Ctrl+F dans les résultats');
  await until(() => !localItem().enabled, 'Recherche locale indisponible dans les résultats');
  await until(() => read("!!document.querySelector('.catalog-row')"), 'Résultat global');
  await click('.catalog-row');
  await until(() => read("!!document.querySelector('.content-editor')"), 'Retour éditeur');
  const body = 'İ😀 mot.*' + '\nligne fictive'.repeat(160) + '\nMOT.*';
  await read(`(() => { const e=document.querySelector('.content-editor'); Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(e,${JSON.stringify(body)}); e.dispatchEvent(new Event('input',{bubbles:true})); })()`);
  await until(() => read("!!document.querySelector('.title-dirty-marker')"), 'Fixture modifiée');
  await until(() => read("!document.querySelector('.title-dirty-marker')"), 'Fixture sauvegardée');
  const rows = () => read('window.textotheque.listDocuments()');
  const baseline = await rows();
  const geometry = () => read("['.editor-toolbar','.content-editor'].map(s=>document.querySelector(s).getBoundingClientRect().top).concat(document.querySelector('.editor-toolbar').offsetHeight)");
  const normalGeometry = await geometry();
  await read("window.fixtureSearchInput = document.querySelector('.toolbar-search input')");
  const normal = async () => {
    assert.ok(await read("window.fixtureSearchInput === document.querySelector('.toolbar-search input') && window.fixtureSearchInput.placeholder === 'Rechercher dans Textothèque…' && window.fixtureSearchInput.value === 'Alpha' && !!document.querySelector('.advanced-search-button.active') && !document.querySelector('.document-find-actions')"));
  };
  await normal();
  await capture('clair-global');
  await read(`document.querySelector('.content-editor').setSelectionRange(4,9)`);
  key('F',['control','shift']);
  await until(() => focused(local), 'Ctrl+Shift+F');
  await count('1 / 2');
  assert.equal(await read("document.activeElement.value"), 'mot.*');
  assert.ok(await read("document.activeElement === window.fixtureSearchInput && document.querySelectorAll('.editor-pane input[inputmode=search]').length === 1 && !document.querySelector('.advanced-search-button') && !!document.querySelector('.editor-toolbar .document-find-actions')"));
  assert.deepEqual(await geometry(), normalGeometry);
  key('Return');
  await count('2 / 2');
  const last = await selection();
  assert.deepEqual(last.slice(0,3), [body.length-5,body.length,'MOT.*']);
  await until(async () => (await selection())[3] > 0, 'Occurrence distante visible');
  assert.ok(await focused(area));
  for (const theme of ['dark','light']) {
    Menu.getApplicationMenu().getMenuItemById('theme-' + theme).click();
    await until(() => read(`document.documentElement.dataset.theme === '${theme}'`), theme);
    await count('2 / 2');
    await capture(theme === 'dark' ? 'sombre-local' : 'clair-local');
  }
  key('Return');
  await count('1 / 2');
  key('Return',['shift']);
  await count('2 / 2');
  await click('[aria-label="Occurrence précédente"]');
  await count('1 / 2');
  await click('[aria-label="Occurrence suivante"]');
  await count('2 / 2');
  key('Escape');
  await until(() => focused(area), 'Focus texte après Échap');
  assert.deepEqual((await selection()).slice(0,3),last.slice(0,3));
  await normal();
  localItem().click();
  await until(() => focused(local), 'Menu local');
  await count('2 / 2');
  await win.webContents.insertText('absent');
  await count('0 / 0');
  await click('[aria-label="Fermer la recherche locale"]');
  await until(() => focused(area), 'Focus texte après fermeture');
  assert.deepEqual((await selection()).slice(0,3),last.slice(0,3));
  assert.deepEqual(await rows(),baseline);
  await normal();
  localItem().click();
  await until(() => focused(local), 'Réouverture locale');
  await win.webContents.insertText('mot');
  await count('2 / 2');
  key('F',['control','shift']);
  await until(() => read("document.activeElement === window.fixtureSearchInput && document.activeElement.selectionStart === 0 && document.activeElement.selectionEnd === 3"), 'Resélection du champ local');
  const beforeGlobal = await selection();
  key('F',['control']);
  await until(() => focused('.toolbar-search input[aria-label="Rechercher dans Textothèque"]'), 'Retour global explicite');
  await normal();
  assert.deepEqual(await selection(), beforeGlobal);
  await click('.advanced-search-button');
  await until(() => read("!!document.querySelector('.advanced-search-panel') && document.querySelector('.toolbar-search input').value === 'Alpha'"), 'Critères avancés après sortie locale');
  await until(() => read("!!document.querySelector('.catalog-row') && !document.querySelector('.catalog-loading')"), 'Résultats avancés chargés');
  await capture('clair-avance');
  await click('.advanced-search-button');
  await until(() => localItem().enabled, 'Retour au document depuis les critères');
  localItem().click();
  await until(() => focused(local), 'Recherche avant changement');
  await click('.nav-view-button:last-child');
  await until(() => read("document.querySelector('.content-editor')?.readOnly && !document.querySelector('.document-find-actions')"), 'Corbeille lecture seule');
  localItem().click();
  await until(() => focused(local), 'Recherche en corbeille');
  await win.webContents.insertText('Beta');
  await count('1 / 1');
  key('Escape');
  await until(() => focused(area), 'Focus lecture seule');
  const deletedContent = await read("document.activeElement.value");
  await win.webContents.insertText('interdit');
  assert.equal(await read("document.activeElement.value"),deletedContent);
  assert.equal(await read("!!document.querySelector('.title-dirty-marker')"),false);
}

async function runElectron() {
  const { app } = require('electron');
  app.setPath('appData', path.dirname(process.env.TEXTOTHEQUE_DB_PATH));
  app.once('browser-window-created', (_event, win) => {
    win.setSize(1600, 800);
    win.webContents.once('did-finish-load', async () => {
      try {
        await win.webContents.executeJavaScript('(' + exerciseNavigation.toString() + ')()');
        await checkFind(win);
        console.log('Recherche locale et focus global OK.');
        console.log('Navigation recherche OK : origine, critères, brouillon, résultat et origine indisponible.');
        win.close();
      } catch (error) {
        console.error(error);
        app.exit(1);
      }
    });
  });
  await import('../dist-electron/main.js');
}

async function runIsolated() {
  const { preview } = await import('vite');
  const server = await preview({ preview: { port: 5173, strictPort: true } });
  const temp = createTestTempDirectory('search-navigation');
  try {
    // Run asynchronously so Vite can serve the renderer on its event loop.
    const child = spawn(require('electron'), [__filename, '--fixture', '--user-data-dir=' + temp, ...process.argv.slice(2)], {
      stdio: 'inherit',
      env: { ...process.env, TEXTOTHEQUE_DB_PATH: path.join(temp, 'fixture.sqlite'),
        TEXTOTHEQUE_LIBRARY_HISTORY_PATH: path.join(temp, 'history.json') },
      timeout: 45000,
    });
    const code = await new Promise((resolve, reject) => {
      child.once('error', reject);
      child.once('close', resolve);
    });
    assert.equal(code, 0, 'Échec de la recette Electron');
  } finally {
    await server.close();
    removeTestTempDirectory(temp);
  }
}

(process.argv.includes('--fixture') ? runElectron() : runIsolated()).catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
