const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { createTestTempDirectory, removeTestTempDirectory } = require('./test-temp-directory.cjs');

async function checkHelp(win) {
  const { Menu, BrowserWindow } = require('electron');
  const read = expression => win.webContents.executeJavaScript(expression);
  const items = () => Menu.getApplicationMenu().items;
  const help = () => items().at(-1);
  const editor = "document.querySelector('.content-editor')";
  async function until(fn, label) {
    for (let i = 0; i < 180; i++) {
      if (await fn()) return;
      await new Promise(resolve => setTimeout(resolve, 20));
    }
    throw Error(label);
  }
  const wait = (code, label) => until(() => read(code), label);
  const activeTab = () => read("document.querySelector('.help-dialog [aria-selected=true]')?.id");
  function key(keyCode, modifiers = []) {
    win.webContents.sendInputEvent({type:'keyDown', keyCode, modifiers});
    win.webContents.sendInputEvent({type:'keyUp', keyCode, modifiers});
  }
  async function open(index, tab) {
    help().submenu.items[index].click();
    await until(async () => (await activeTab()) === 'help-' + tab, 'Accès direct ' + tab);
    assert.ok(await read("document.activeElement.matches('.help-dialog [role=tab][aria-selected=true]')"));
  }
  async function pressF1() {
    key('F1');
    await wait("document.activeElement.matches('#help-presentation[aria-selected=true]')", 'F1 cible Présentation');
  }
  async function closed() {
    await until(async () => !await activeTab() && !!Menu.getApplicationMenu().getMenuItemById('go-to-line'), 'Fermeture de l’aide');
  }
  async function capture(name) {
    if (!process.argv.includes('--captures')) return;
    const directory = path.resolve('dist-electron','captures-062');
    fs.mkdirSync(directory,{recursive:true});
    fs.writeFileSync(path.join(directory, name + '.png'), (await win.webContents.capturePage()).toPNG());
  }
  async function ready() {
    await wait("document.querySelector('.library-name')?.textContent.includes('fixture.sqlite')", 'Bibliothèque fictive');
  }
  async function checkVersion() {
    await open(2,'version');
    const version = require('../package.json').version;
    assert.equal(await read("document.querySelector('#help-content h2').textContent"), 'Textothèque ' + version);
    const { releaseDate } = require('tsx/cjs/api').require('../src/app-release.ts', __filename);
    const frenchDate = new Intl.DateTimeFormat('fr-FR', {dateStyle:'long', timeZone:'UTC'}).format(new Date(releaseDate));
    assert.equal(await read("document.querySelector('time').textContent"), frenchDate);
    assert.ok(await read("document.querySelector('#help-content').textContent.includes('Schéma de bibliothèque6')"));
  }
  win.focus();
  await ready();
  if (process.argv.includes('--restart')) {
    assert.equal(await read("document.documentElement.dataset.theme"), 'dark');
    await read("document.querySelector('.todo-toolbar-button').click()");
    await wait(editor, 'Texte rouvert');
    assert.equal(await read(editor + '.value'), 'Une ligne fictive');
    await pressF1();
    await checkVersion();
    key('Escape');
    await closed();
    console.log('Relance OK : préférence, contenu, version, date et schéma.');
    return;
  }
  assert.equal(help().label, 'Aide');
  assert.deepEqual(help().submenu.items.map(item => item.label), ['Présentation de Textothèque…','Raccourcis clavier…','Version…','Outils et composants…']);
  assert.equal(help().submenu.items[0].accelerator, 'F1');
  const accelerators = [];
  function collect(menuItems) {
    for (const item of menuItems) {
      if (item.accelerator) accelerators.push(item.accelerator.replace('CommandOrControl','Ctrl'));
      if (item.submenu) collect(item.submenu.items);
    }
  }
  collect(items());
  await read("document.querySelector('.todo-toolbar-button').click()");
  await wait(editor, 'Éditeur actif');
  await read(`(() => {const e=${editor};Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(e,'Une ligne fictive');e.dispatchEvent(new Event('input',{bubbles:true}));e.focus();e.setSelectionRange(2,7,'backward');})()`);
  await wait("!!document.querySelector('.title-dirty-marker')", 'Brouillon modifié');
  await open(0,'presentation');
  assert.ok(await read("document.querySelector('.help-dialog').textContent.includes('Outils → Substitutions…')"));
  assert.ok(await read("document.querySelector('.help-dialog').textContent.includes('Double-cliquez sur le titre')"));
  assert.ok(await read("document.querySelector('.help-dialog').textContent.includes('Maj+F10')"));
  assert.ok(await read("!!document.querySelector('.title-dirty-marker')"));
  key('Escape');
  await closed();
  assert.ok(await read("!!document.querySelector('.title-dirty-marker')"));
  await wait("!document.querySelector('.title-dirty-marker')", 'Sauvegarde de la fixture');
  const position = () => read(`[(${editor}).selectionStart,(${editor}).selectionEnd,(${editor}).selectionDirection,(${editor}).scrollTop]`);
  const previous = await position();
  const baseline = await read('window.textotheque.listDocuments()');
  assert.ok(await read('document.activeElement === ' + editor));
  await pressF1();
  await wait("document.querySelector('.help-dialog img')?.naturalWidth === 64", 'Portrait chargé');
  assert.deepEqual(await read("Array.from(document.querySelectorAll('.help-dialog header img'), i => [i.width,i.height])"), [[34,34]]);
  await read("window.firstHelp = document.querySelector('.help-dialog')");
  assert.ok(await read("document.querySelector('#help-content').textContent.includes('hors ligne')"));
  await capture('clair');
  await open(1,'shortcuts');
  const chords = await read("Array.from(document.querySelectorAll('.help-list kbd'), e => e.textContent)");
  for (const chord of [...accelerators,'Ctrl + clic gauche','Ctrl+N','Ctrl+S','F2','Tab','Ctrl+↑ / Ctrl+↓','Entrée / Maj+Entrée','Échap']) assert.ok(chords.includes(chord),chord);
  assert.ok(await read("document.querySelector('#help-content').scrollHeight > document.querySelector('#help-content').clientHeight"));
  await checkVersion();
  await capture('version');
  await open(3,'tools');
  const content = await read("document.querySelector('#help-content').textContent");
  for (const [label,pkg] of Object.entries({Electron:'electron',React:'react',TypeScript:'typescript',Vite:'vite','better-sqlite3':'better-sqlite3','Electron Forge':'@electron-forge/cli','Squirrel.WindowsMaker ':'@electron-forge/maker-squirrel'})) {
    assert.ok(content.includes(label + require('../package-lock.json').packages['node_modules/' + pkg].version), label);
  }
  await pressF1();
  assert.match(content,/SQLite\d+\.\d+\.\d+/);
  assert.ok(await read("window.firstHelp === document.querySelector('.help-dialog') && document.querySelectorAll('dialog[open]').length === 1"));
  assert.equal(BrowserWindow.getAllWindows().length,1);
  key('Right');
  await until(async () => (await activeTab()) === 'help-shortcuts', 'Navigation clavier');
  key('N',['control']);
  key('Escape');
  await closed();
  assert.ok(await read('document.activeElement === ' + editor));
  assert.deepEqual(await position(),previous);
  assert.deepEqual(await read('window.textotheque.listDocuments()'),baseline);
  assert.ok(await read("!document.querySelector('.title-dirty-marker')"));
  key('U',['control','shift']);
  await wait("document.activeElement.matches('.character-palette select')", 'Palette ouverte');
  await open(2,'version');
  key('Escape');
  await closed();
  assert.ok(await read("document.activeElement.matches('.character-palette select')"));
  key('Escape');
  await wait("!document.querySelector('.character-palette')", 'Palette fermée');
  Menu.getApplicationMenu().getMenuItemById('go-to-line').click();
  await wait("document.querySelector('.go-to-line input')", 'Aller à la ligne');
  key('F1');
  await new Promise(resolve => setTimeout(resolve,80));
  assert.ok(await read("!document.querySelector('.help-dialog') && document.activeElement.matches('.go-to-line input')"));
  key('Escape');
  Menu.getApplicationMenu().getMenuItemById('theme-dark').click();
  await wait("document.documentElement.dataset.theme === 'dark'", 'Thème sombre');
  key('F',['control','shift']);
  await wait("document.activeElement.matches('.toolbar-search input') && document.querySelector('.document-find-actions')", 'Recherche locale');
  await open(1,'shortcuts');
  win.setSize(980,640);
  await capture('sombre');
  assert.ok(await read("document.querySelector('.help-dialog').getBoundingClientRect().width <= innerWidth && document.querySelector('.help-dialog').getBoundingClientRect().height <= innerHeight"));
  await read("document.querySelector('[aria-label=\"Fermer l’aide\"]').click()");
  await closed();
  assert.ok(await read("document.activeElement.matches('.toolbar-search input') && document.querySelector('.document-find-actions')"));
  // Exercise the same relative assets as the packaged renderer, with HTTP blocked.
  const network = [];
  win.webContents.session.webRequest.onBeforeRequest({urls:['http://*/*','https://*/*']}, (details, callback) => {
    network.push(details.url);
    callback({cancel:true});
  });
  await win.loadFile(path.resolve('dist','index.html'));
  await ready();
  await open(3,'tools');
  await wait("document.querySelector('.help-dialog img').naturalWidth === 64", 'Icône locale chargée');
  assert.deepEqual(network,[]);
  key('Escape');
  await closed();
  console.log('Aide 062 OK : quatre accès natifs, instance unique, clavier, focus, versions, fenêtre étroite et file:// hors ligne.');
}

async function fixture() {
  const { app } = require('electron');
  app.setPath('appData', path.dirname(process.env.TEXTOTHEQUE_DB_PATH));
  app.once('browser-window-created', (_, win) => win.webContents.once('did-finish-load', async () => {
    try { await checkHelp(win); win.close(); }
    catch (error) { console.error(error); app.exit(1); }
  }));
  await import('../dist-electron/main.js');
}

async function run() {
  const { preview } = await import('vite');
  const server = await preview({preview:{port:5173,strictPort:true}});
  const temp = createTestTempDirectory('help');
  try {
    for (const phase of ['--initial','--restart']) {
      const child = spawn(require('electron'), [__filename,'--fixture',phase,'--user-data-dir=' + temp,...process.argv.slice(2)], {
        stdio:'inherit', timeout:45000, env:{...process.env,TEXTOTHEQUE_DB_PATH:path.join(temp,'fixture.sqlite'),
          TEXTOTHEQUE_LIBRARY_HISTORY_PATH:path.join(temp,'history.json')},
      });
      const code = await new Promise((resolve,reject) => { child.once('error',reject); child.once('close',resolve); });
      assert.equal(code,0);
    }
  } finally { await server.close(); removeTestTempDirectory(temp); }
}
(process.argv.includes('--fixture') ? fixture() : run()).catch(error => { console.error(error); process.exitCode = 1; });
