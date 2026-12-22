const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { runPreferenceSessions } = require('./preference-test-sessions.cjs');

async function wait(read, label) {
  for (let i = 0; i < 200; i++) {
    if (await read()) return;
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
  throw Error(label);
}

function expectedTheme(phase) {
  if (phase === 'restart') return 'dark';
  return phase === 'noel' ? 'noel' : 'light';
}

async function checkWindow(win, phase, second) {
  const { Menu, nativeTheme } = require('electron');
  const read = (code) => win.webContents.executeJavaScript(code);
  const has = (selector) => wait(() => read('Boolean(document.querySelector(' + JSON.stringify(selector) + '))'), selector);
  const click = (selector) => read('document.querySelector(' + JSON.stringify(selector) + ').click()');
  const menu = () => Menu.getApplicationMenu();
  const item = (theme) => menu()?.getMenuItemById('theme-' + theme);
  async function checkTheme(theme) {
    await wait(async () => ['light', 'dark', 'noel'].every(id => item(id)?.checked === (id === theme)) &&
      nativeTheme.themeSource === (theme === 'noel' ? 'dark' : theme) && await read('document.documentElement.dataset.theme') === theme,
    'Désaccord fenêtre/menu : ' + theme);
  }
  async function choose(theme) {
    item(theme).click();
    await checkTheme(theme);
  }
  async function capture(label) {
    if (!process.argv.includes('--captures')) return;
    await read('new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))');
    const directory = path.resolve('dist-electron', 'captures-048');
    fs.mkdirSync(directory, {recursive: true});
    fs.writeFileSync(path.join(directory, label + '.png'), (await win.webContents.capturePage()).toPNG());
  }
  const geometry = () => read(`[...document.querySelectorAll(
    '.pane, .editor-toolbar > *, .content-editor, .advanced-search-panel, .catalog-table-region, .status-bar, .confirm-dialog'
  )].map(e => e.getBoundingClientRect().toJSON())`);
  const position = () => read(`(() => {
    const e = document.querySelector('.content-editor');
    return [e.selectionStart, e.selectionEnd, e.selectionDirection, e.scrollTop, document.activeElement === e];
  })()`);
  const snapshot = () => read("window.textotheque.listDocuments().then(rows => rows.map(({id, content, updated_at}) => ({id, content, updated_at})))");

  await has('.library-name');
  await checkTheme(expectedTheme(phase));
  const display = menu().items.find((entry) => entry.label === 'Affichage');
  const themes = display.submenu.items.find((entry) => entry.label === 'Thème');
  assert.deepEqual(themes.submenu.items.map(({label, type}) => [label, type]), [['Clair','radio'], ['Sombre','radio'], ['Noël','radio']]);
  if (phase === 'restart') {
    assert.equal(await read("localStorage.getItem('textotheque:theme:v1')"), 'dark');
    await choose('noel');
    return;
  }
  if (phase === 'noel') {
    assert.equal(await read("localStorage.getItem('textotheque:theme:v1')"), 'noel');
    await read("localStorage.setItem('textotheque:theme:v1', 'inconnu')");
    return;
  }
  if (phase === 'invalid') {
    await choose('dark');
    await choose('light');
    return;
  }
  assert.equal(await read("localStorage.getItem('textotheque:theme:v1')"), null);
  await click('.nav-view-button');
  await has('.catalog-row');
  await read("Array.from(document.querySelectorAll('.catalog-row')).find(row => row.textContent.includes('Le jardin des heures')).click()");
  await has('.content-editor');
  await wait(() => read("document.activeElement === document.querySelector('.content-editor')"), 'Focus éditeur');
  await click('.navigation-home');
  await has('.folder-section');
  if (await read("document.querySelector('.folder-toggle-all').title==='Tout déplier'")) await click('.folder-toggle-all');
  await has('.tree-document-button');
  await read(`(() => {
    const e = document.querySelector('.content-editor');
    e.setSelectionRange(440, 486, 'backward');
    e.scrollTop = 95;
  })()`);
  const coordinates = await position();
  const before = await snapshot();
  const editorLayout = await geometry();
  const editorColor = () => read("getComputedStyle(document.querySelector('.content-editor')).backgroundColor");
  const lightColor = await editorColor();
  const checkInfo = () => read(`(() => {
    const pane = document.querySelector('.metadata-pane');
    const toolbar = document.querySelector('.editor-toolbar');
    const counts = [...pane.querySelectorAll('.info-counts span')];
    return {
      header: pane.querySelector('h2').textContent,
      statuses: [...pane.querySelectorAll('[type=radio]')].map(e => [e.value, e.labels[0].textContent.trim()]),
      dates: [...pane.querySelectorAll('dt')].map(e => e.textContent),
      notesHeight: pane.querySelector('.notes-editor').offsetHeight,
      countsInline: counts.length === 2 && counts[0].offsetTop === counts[1].offsetTop,
      footer: pane.querySelector('.metadata-content').lastElementChild.textContent,
      obsolete: Boolean(toolbar.querySelector('.save-controls, .save-state, .trash-button, [title="Sauvegarder - Ctrl+S"]')),
      colors: ['.todo-toolbar-button', '.advanced-search-button'].map((selector, index) => {
        const element = toolbar.querySelector(selector);
        const css = getComputedStyle(element);
        const probe = document.createElement('span');
        element.append(probe);
        probe.style.color = index ? 'var(--accent)' : 'var(--danger)';
        const matches = getComputedStyle(probe).color === (index ? css.backgroundColor : css.borderTopColor);
        probe.remove();
        return matches;
      }),
    };
  })()`);
  const info = await checkInfo();
  assert.equal(info.header, 'Info');
  assert.deepEqual(info.statuses, [['draft','Brouillon'], ['active','Actif'], ['to_review','À revoir'], ['final','Final'], ['archived','Archivé']]);
  assert.deepEqual(info.dates, ['Créé','Modifié','Dernière ouverture']);
  assert.ok(info.notesHeight >= 160 && info.countsInline && !info.obsolete);
  assert.match(info.footer, /ID : [0-9]+Format : plain/);
  assert.deepEqual(info.colors, [true, true]);
  await capture('edition-light');
  await choose('dark');
  assert.deepEqual(await geometry(), editorLayout);
  assert.deepEqual(await position(), coordinates);
  assert.notEqual(await editorColor(), lightColor);
  assert.deepEqual(await checkInfo(), info);
  await capture('edition-dark');
  const darkColor = await editorColor();
  await choose('noel');
  assert.deepEqual(await geometry(), editorLayout);
  assert.deepEqual(await position(), coordinates);
  assert.deepEqual(await snapshot(), before);
  assert.deepEqual(await checkInfo(), info);
  assert.notEqual(await editorColor(), lightColor);
  assert.notEqual(await editorColor(), darkColor);
  await capture('edition-noel');
  await choose('dark');
  const handleColor = () => read("getComputedStyle(document.querySelector('.left-resize-handle')).backgroundColor");
  const handlePoint = await read(`(() => {
    const rect = document.querySelector('.left-resize-handle').getBoundingClientRect();
    return {x: Math.floor(rect.left + rect.width / 2), y: Math.floor(rect.top + rect.height / 2)};
  })()`);
  win.webContents.sendInputEvent({type: 'mouseMove', x: 1, y: 1});
  await wait(() => read("!document.querySelector('.left-resize-handle').matches(':hover')"), 'Poignée au repos');
  const restingColor = await handleColor();
  win.webContents.sendInputEvent({type: 'mouseMove', ...handlePoint});
  await wait(async () => await handleColor() !== restingColor, 'Survol de la poignée');
  win.webContents.sendInputEvent({type: 'mouseMove', x: 1, y: 1});
  await choose('light');
  assert.equal(await editorColor(), lightColor);
  assert.deepEqual(await position(), coordinates);
  assert.equal(await read("Boolean(document.querySelector('.title-dirty-marker'))"), false);
  assert.deepEqual(await snapshot(), before);

  const docId = await read("Number(document.querySelector('.info-footer span').textContent.split(':')[1])");
  await click('.info-favorite');
  await has('.title-dirty-marker');
  await click('.info-status input[value="to_review"]');
  await read(`(() => {
    const notes = document.querySelector('.notes-editor');
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(notes, 'Note fictive 058');
    notes.dispatchEvent(new Event('input', {bubbles:true}));
    const folder = document.querySelector('.metadata-content select');
    folder.value = '';
    folder.dispatchEvent(new Event('change', {bubbles:true}));
  })()`);
  await wait(() => read(`window.textotheque.getDocument(${docId}).then(d =>
    d.notes === 'Note fictive 058' && d.status === 'to_review' && d.folder_id === null && d.favorite === 0)`), 'Autosave Info');
  await has('.info-favorite[title="Ajouter aux favoris"]');
  await click('.info-favorite');
  await has('.title-dirty-marker');
  win.webContents.sendInputEvent({type: 'keyDown', keyCode: 'S', modifiers: ['control']});
  win.webContents.sendInputEvent({type: 'keyUp', keyCode: 'S', modifiers: ['control']});
  await wait(() => read(`window.textotheque.getDocument(${docId}).then(d => d.favorite === 1)`), 'Ctrl+S favori');
  await has('.info-favorite[aria-pressed="true"][title="Retirer des favoris"]');
  const narrowLayout = await read(`(() => {
    const pane = document.querySelector('.metadata-pane');
    const shell = pane.parentElement;
    const prior = shell.style.getPropertyValue('--right-pane-track');
    shell.style.setProperty('--right-pane-track', '150px');
    const content = pane.querySelector('.metadata-content');
    const counts = [...pane.querySelectorAll('.info-counts span')];
    const fits = content.scrollWidth <= content.clientWidth + 1 && counts[0].offsetTop === counts[1].offsetTop;
    shell.style.setProperty('--right-pane-track', prior);
    return fits;
  })()`);
  assert.ok(narrowLayout, 'Volet Info étroit');
  menu().getMenuItemById('edit-trash').click();
  await has('.confirm-dialog');
  const dialogLayout = await geometry();
  await capture('dialogue-light');
  await choose('dark');
  assert.deepEqual(await geometry(), dialogLayout);
  await capture('dialogue-dark');
  await choose('noel');
  assert.deepEqual(await geometry(), dialogLayout);
  await capture('dialogue-noel');
  await choose('dark');
  await click('.confirm-dialog .secondary-button');
  await click('.advanced-search-button');
  await has('.catalog-row');
  const searchLayout = await geometry();
  await capture('recherche-dark');
  assert.equal(await read("getComputedStyle(document.querySelector('.catalog-table th')).position"), 'sticky');
  await read("document.querySelector('.catalog-sort-button').focus()");
  win.webContents.sendInputEvent({type: 'keyDown', keyCode: 'Tab'});
  win.webContents.sendInputEvent({type: 'keyUp', keyCode: 'Tab'});
  await wait(() => read("document.activeElement.matches('.catalog-sort-button:focus-visible')"), 'Focus clavier du catalogue');
  await read("document.activeElement.blur()");
  await choose('light');
  assert.deepEqual(await geometry(), searchLayout);
  await capture('recherche-light');
  await click('.nav-view-button');
  await wait(() => read("document.querySelector('#catalog-title')?.textContent === 'Tous les textes'"), 'Catalogue');
  await has('.catalog-row');
  const catalogLayout = await geometry();
  await choose('dark');
  assert.deepEqual(await geometry(), catalogLayout);
  await capture('catalogue-dark');
  await click('.todo-toolbar-button');
  await has('.todo-toolbar-button.active');
  await capture('todo-dark');
  await click('.nav-view-button:nth-child(2)');
  await has('.content-editor[readonly]');
  await has('.empty-trash-button');
  await has('.restore-button');
  assert.equal(await read("Array.from(document.querySelectorAll('.metadata-pane input, .metadata-pane button, .metadata-pane select, .metadata-pane textarea, .title-input')).every(e => e.matches(':disabled'))"), true);
  await capture('corbeille-dark');
  await click('.restore-button');
  await has('.content-editor:not([readonly])');
  await choose('noel');
  win.webContents.send('library:menu-action', {action: 'known', path: second});
  await wait(() => read("document.querySelector('.library-name')?.textContent.includes('seconde.sqlite')"), 'Bascule bibliothèque');
  await checkTheme('noel');
  await has('.metadata-pane .empty-state');
  await capture('vide-noel');
  await choose('dark');
  assert.equal(await read("Boolean(document.querySelector('.metadata-pane :is(button, input, select, textarea)'))"), false);
}

async function runWindow(temp, phase) {
  const { app } = require('electron');
  app.setPath('appData', temp);
  const second = path.join(temp, 'seconde.sqlite');
  if (phase === 'first') {
    const { createNewTextothequeDatabase } = await import('../dist-electron/database.js');
    createNewTextothequeDatabase(second).close();
    const db = createNewTextothequeDatabase(process.env.TEXTOTHEQUE_DB_PATH);
    try {
      const folder = db.renameFolder(db.createFolder().id, 'Carnet de printemps');
      for (const title of ['Le jardin des heures', 'Les premières graines', 'Ancien brouillon']) {
        const doc = db.createDocument(folder.id);
        db.updateDocument(doc.id, {title, status: 'draft', favorite: true, folder_id: folder.id,
          notes: 'Texte fictif pour la recette des thèmes.',
          content: ('À la lisière du jardin, les herbes gardent encore la rosée.\n' +
            'Une abeille traverse le sentier et disparaît entre les sauges.\n\n').repeat(24)});
        if (title === 'Ancien brouillon') db.trashDocument(doc.id);
      }
    } finally { db.close(); }
  }
  app.once('browser-window-created', (_, win) => {
    win.setSize(1600, 900);
    const initialTheme = new Promise((resolve) => win.once('show', () =>
      resolve(win.webContents.executeJavaScript('document.documentElement.dataset.theme'))));
    win.webContents.once('did-finish-load', async () => {
      try {
        assert.equal(await initialTheme, expectedTheme(phase));
        await checkWindow(win, phase, second);
        console.log('Thème OK : ' + phase);
        win.close();
      } catch (error) { console.error(error); app.exit(1); }
    });
  });
  await import('../dist-electron/main.js');
}

const fixture = process.argv.indexOf('--fixture');
(fixture >= 0 ? runWindow(path.dirname(process.env.TEXTOTHEQUE_DB_PATH), process.argv[fixture + 1]) : runPreferenceSessions(__filename, 'theme', ['first', 'restart', 'noel', 'invalid']))
  .catch((error) => { console.error(error); process.exitCode = 1; });
