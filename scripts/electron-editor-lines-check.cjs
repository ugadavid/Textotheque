const assert = require('node:assert/strict');

const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { createTestTempDirectory, removeTestTempDirectory } = require('./test-temp-directory.cjs');

async function checkEditorLines(win) {
  const { Menu, dialog } = require('electron');
  const menu = id => Menu.getApplicationMenu()?.getMenuItemById(id);
  const read = expression => win.webContents.executeJavaScript(expression);
  async function until(fn, label) {
    for (let i = 0; i < 180; i++) {
      if (await fn()) return;
      await new Promise(resolve => setTimeout(resolve, 20));
    }
    throw Error(label);
  }
  const wait = (code, label) => until(() => read(code), label);
  const area = "document.querySelector('.content-editor')";
  const field = "document.querySelector('.go-to-line input')";
  const gutter = "document.querySelector('.line-gutter')";
  function press(keyCode, modifiers = []) {
    win.webContents.sendInputEvent({type:'keyDown', keyCode, modifiers});
    win.webContents.sendInputEvent({type:'keyUp', keyCode, modifiers});
  }
  async function open() {
    press('G', ['control','shift']);
    await wait(field + ' && document.activeElement === ' + field, 'Focus de la saisie');
  }
  async function jump(value, offset) {
    await open();
    await win.webContents.insertText(String(value));
    press('Return');
    await wait('!' + field + ' && document.activeElement === ' + area, 'Validation');
    assert.deepEqual(await read('[' + area + '.selectionStart,' + area + '.selectionEnd]'), [offset,offset]);
  }

  await wait("document.querySelector('.library-name')?.textContent.includes('fixture.sqlite')", 'Profil fictif');
  if (process.argv.includes('--restart')) {
    await until(() => menu('line-numbers').checked, 'Coche restaurée au redémarrage');
    await read("document.querySelector('.todo-toolbar-button').click()");
    await wait('!!' + gutter, 'Préférence restaurée au montage');
    return;
  }
  win.focus();
  assert.equal(menu('line-numbers').accelerator, 'CommandOrControl+Shift+L');
  assert.equal(menu('go-to-line').accelerator, 'CommandOrControl+Shift+G');
  assert.equal(menu('go-to-line').enabled, false);
  await read("document.querySelector('.todo-toolbar-button').click()");
  await until(() => menu('go-to-line').enabled, 'TODO ouvert');
  const setText = text => read("(() => {const e=" + area + "; Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(e," + JSON.stringify(text) + "); e.dispatchEvent(new Event('input',{bubbles:true}));})()");
  const lines = Array.from({length:1000}, (_,i) => i === 1 ? 'mot '.repeat(230) : '😀 Ligne ' + i);
  lines[999] = '';
  const width = await read(area + '.offsetWidth');
  await read(area + '.focus()');
  press('L',['control','shift']);
  await until(async () => menu('line-numbers').checked && await read('!!' + gutter), 'Activation');
  assert.equal(await read('document.activeElement === ' + area), true);
  const widths = [];
  for (const n of [1,9,10,99,100,1000]) {
    await setText(lines.slice(0,n).join('\n'));
    await wait("document.querySelectorAll('[data-line]').length === " + n, 'Lignes ' + n);
    widths.push(await read(gutter + '.offsetWidth'));
  }
  assert.ok(widths[0] === widths[1] && widths[1] < widths[2] && widths[2] === widths[3] && widths[3] < widths[4] && widths[4] < widths[5]);
  await wait("!document.querySelector('.title-dirty-marker')", 'Sauvegarde fixture');
  const baseline = await read('window.textotheque.listDocuments()');
  const counters = () => read("document.querySelector('.status-bar').textContent");
  const originalCounters = await counters();
  const wrapped = () => read("document.querySelector('[data-line=\"2\"]').offsetHeight");
  const height = await wrapped();
  assert.ok(height > 2 * await read("parseFloat(getComputedStyle(" + area + ").lineHeight)"));
  win.setSize(1050,800);
  await until(async () => (await wrapped()) > height, 'Repli au redimensionnement');
  // Total independently laid out by the native textarea includes its two paddings.
  assert.ok(await read("Math.abs(document.querySelector('.line-track').offsetHeight + 17 - " + area + ".scrollHeight) <= 2"));
  const text = lines.join('\n');
  const destination = path.join(path.dirname(process.env.TEXTOTHEQUE_DB_PATH), 'export.txt');
  dialog.showSaveDialog = async () => ({ canceled: false, filePath: destination });
  win.webContents.send('file:menu-action', {action: 'export-text'});
  await until(() => fs.existsSync(destination) && fs.readFileSync(destination, 'utf8') === text, 'Export exact avec numéros');
  await jump(1000,text.length);
  assert.ok(await read(area + '.scrollTop > 100'));
  await wait("Math.abs(document.querySelector('[data-line=\"1000\"]').getBoundingClientRect().top - " + area + ".getBoundingClientRect().bottom) < 70", 'Dernière ligne visible et alignée');
  for (const theme of ['dark','light']) {
    menu('theme-' + theme).click();
    await wait("document.documentElement.dataset.theme === '" + theme + "'", theme);
    assert.ok(await read("getComputedStyle(document.querySelector('[data-line]'),'::before').visibility === 'visible'"));
  }
  await read(area + ".setSelectionRange(1,5,'backward'); " + area + ".scrollTop=220");
  const position = () => read('[' + ['selectionStart','selectionEnd','selectionDirection','scrollTop'].map(k=>area+'.'+k).join(',') + ']');
  const before = await position();
  press('L',['control','shift']);
  await until(async () => !menu('line-numbers').checked && !await read('!!' + gutter), 'Masquage');
  assert.deepEqual(await position(),before);
  assert.equal(await read(area + '.offsetWidth === ' + area + '.parentElement.offsetWidth'), true);
  await open();
  for (const invalid of ['-+.e, x', '0','1001']) {
    await read(field + '.select()');
    await win.webContents.insertText(invalid);
    assert.match(await read(field + '.value'), /^[0-9]*$/);
    press('Return');
    assert.ok(await read('!!' + field));
  }
  await read(field + '.select()');
  // insertText also exercises multi-character insertion without changing the OS clipboard.
  await win.webContents.insertText('a3.2z');
  assert.equal(await read(field + '.value'),'32');
  await open();
  assert.deepEqual(await read('[' + field + '.selectionStart,' + field + '.selectionEnd]'),[0,2]);
  press('Escape');
  await wait('document.activeElement === ' + area, 'Annulation');
  assert.deepEqual(await position(),before);
  await jump(3,lines[0].length + lines[1].length + 2);
  assert.deepEqual(await read('window.textotheque.listDocuments()'),baseline);
  assert.equal(await counters(),originalCounters);
  assert.equal(await read(area + '.value'), text);
  win.setSize(1600,800);
  await wait(area + '.offsetWidth === ' + width, 'Largeur initiale restaurée');
  await read("const api=window.textotheque; (async()=>{const d=await api.createDocument();await api.updateDocument(d.id,{title:'Supprimé',content:'Un\\nDeux',notes:'',status:'draft',folder_id:null,favorite:false});await api.trashDocument(d.id)})()");
  await read("document.querySelector('.nav-view-button:last-child').click()");
  await wait(area + '?.readOnly','Corbeille');
  await jump(2,3);
  await win.webContents.insertText('interdit');
  assert.equal(await read(area + '.value'),'Un\nDeux');
  press('L',['control','shift']);
  await wait(gutter + " && localStorage.getItem('textotheque:line-numbers:v1') === 'true'", 'Préférence');
  console.log('Numéros de ligne, wrapping, navigation, TODO, Corbeille et préférence OK.');
}

async function runElectron() {
  const { app } = require('electron');
  app.setPath('appData', path.dirname(process.env.TEXTOTHEQUE_DB_PATH));
  app.once('browser-window-created', (_event, win) => {
    win.setSize(1600, 800);
    win.webContents.once('did-finish-load', async () => {
      try {
        await checkEditorLines(win);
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
  const temp = createTestTempDirectory('editor-lines');
  try {
    for (const phase of ['--first', '--restart']) {
      // Run asynchronously so Vite can serve the renderer on its event loop.
      const child = spawn(require('electron'), [__filename, '--fixture', '--user-data-dir=' + temp, phase], {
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
    }
  } finally {
    await server.close();
    removeTestTempDirectory(temp);
  }
}

(process.argv.includes('--fixture') ? runElectron() : runIsolated()).catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
