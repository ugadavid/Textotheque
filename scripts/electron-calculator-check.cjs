const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { createTestTempDirectory, removeTestTempDirectory } = require('./test-temp-directory.cjs');

async function checkCalculator(win) {
  const { Menu, BrowserWindow } = require('electron');
  const wc = win.webContents;
  const read = code => wc.executeJavaScript(code);
  const el = selector => 'document.querySelector(' + JSON.stringify(selector) + ')';
  const panel = el('.calculator');
  const editor = el('.content-editor');
  const output = el('.calculator output');
  const history = el('.calc-history ol');
  const resultButton = el('.calculator footer button:first-child');
  const historyButton = el('.calculator footer button:last-child');
  async function until(fn, label) {
    for (let i=0; i<180; i++) {
      if (await fn()) return;
      await new Promise(resolve => setTimeout(resolve,20));
    }
    throw Error(label);
  }
  const wait = (code,label) => until(() => read(code),label);
  const click = selector => read(el(selector) + '.click()');
  function key(keyCode, modifiers = []) {
    wc.sendInputEvent({type:'keyDown', keyCode, modifiers});
    wc.sendInputEvent({type:'keyUp', keyCode, modifiers});
  }
  async function open() {
    key('C',['control','shift']);
    await wait(panel + ' && document.activeElement === ' + panel,'Focus calculatrice');
  }
  async function keypad(sequence) {
    for (const k of sequence) {
      await read("Array.from(document.querySelectorAll('.calc-key')).find(b=>b.textContent === " + JSON.stringify(k) + ').click()');
    }
  }
  const expectOutput = value => wait(output + '?.textContent === ' + JSON.stringify(value),value);
  const toolMenu = () => Menu.getApplicationMenu().items.find(item => item.label === 'Outils').submenu;
  await wait(el('.library-name') + "?.textContent.includes('fixture.sqlite')",'Fixture prête');
  win.focus();
  const item = toolMenu().items.find(item => item.label === 'Calculatrice…');
  assert.equal(item.accelerator,'CommandOrControl+Shift+C');
  item.click();
  await wait(panel,'Ouverture depuis le menu');
  assert.ok(await read('!' + editor + ' && ' + resultButton + '.disabled && ' + historyButton + '.disabled'));
  // Supply DOM keys independently of the host keyboard layout.
  wc.debugger.attach();
  try {
    for (const k of '(1,5+0.5)*50%') {
      await wc.debugger.sendCommand('Input.dispatchKeyEvent', {type:'keyDown',key:k});
      await wc.debugger.sendCommand('Input.dispatchKeyEvent', {type:'keyUp',key:k});
    }
    key('Return');
    await expectOutput('1');
  } finally { wc.debugger.detach(); }
  await keypad(['C']);
  key('2'); key('Return');
  await expectOutput('2');
  await keypad(['+','3','×','4','=']);
  await expectOutput('14');
  await keypad(['÷','0','=']);
  await expectOutput('Division par zéro');
  await keypad(['⌫','2','=']);
  await expectOutput('7');
  await keypad(['1','2','CE','9','=']);
  await expectOutput('9');
  assert.equal(await read(history + '.children.length'),4);
  // Drag the actual title bar through Chromium pointer capture.
  const point = await read("(() => {const r=document.querySelector('.calculator header').getBoundingClientRect();return {x:Math.round(r.left+20),y:Math.round(r.top+10)}})()");
  const end = {x:point.x+190,y:point.y+35};
  wc.debugger.attach();
  try {
    await wc.debugger.sendCommand('Input.dispatchMouseEvent', {type:'mousePressed',...point,button:'left',buttons:1,clickCount:1});
    await wc.debugger.sendCommand('Input.dispatchMouseEvent', {type:'mouseMoved',...end,button:'left',buttons:1});
    await wc.debugger.sendCommand('Input.dispatchMouseEvent', {type:'mouseReleased',...end,button:'left',buttons:0,clickCount:1});
  } finally { wc.debugger.detach(); }
  const storage = "JSON.parse(localStorage.getItem('textotheque:calculator:v1'))";
  await wait(storage + '?.x > 150','Position enregistrée');
  const pos = await read(storage);
  assert.deepEqual(Object.keys(pos).sort(),['x','y']);
  await click('[aria-label="Fermer la calculatrice"]');
  await wait('!' + panel,'Fermeture ×');
  await open();
  await expectOutput('9');
  assert.deepEqual(await read('['+panel+'.offsetLeft,'+panel+'.offsetTop]'),[Math.round(pos.x),Math.round(pos.y)]);
  await click('.todo-toolbar-button');
  await wait(editor,'Document modifiable');
  await read(editor + '.focus()');
  key('Escape');
  assert.ok(await read('!!' + panel));
  await open();
  assert.equal(await read("document.querySelectorAll('.calculator').length"),1);
  assert.equal(BrowserWindow.getAllWindows().length,1);
  assert.equal(await read(history + '.children.length'),4);
  // Keep the 50 newest validated calculations, independently of opening/closing the panel.
  await read(`(() => {
    const buttons = new Map(Array.from(document.querySelectorAll('.calc-key'),b=>[b.textContent,b]));
    for (let i=0;i<52;i++) for (const k of ['+','1','=']) buttons.get(k).click();
  })()`);
  await expectOutput('61');
  assert.equal(await read(history + '.children.length'),50);
  await keypad(['C','1','2','5','×','4','=','+','3','7','=','÷','3','=']);
  await expectOutput('179');
  const log = '125 × 4 = 500\n500 + 37 = 537\n537 ÷ 3 = 179';
  async function snapshot(theme) {
    Menu.getApplicationMenu().getMenuItemById('theme-' + theme).click();
    await wait("document.documentElement.dataset.theme === '"+theme+"'", theme);
    if (!process.argv.includes('--captures')) return;
    await read('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))');
    const dir = path.resolve('reports/063/captures');
    fs.mkdirSync(dir,{recursive:true});
    fs.writeFileSync(path.join(dir,theme+'.png'),(await wc.capturePage()).toPNG());
  }
  await snapshot('light');
  await snapshot('dark');
  await read(`(() => {const e=${editor};Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(e,'Total : ...');e.dispatchEvent(new Event('input',{bubbles:true}));})()`);
  await wait("!document.querySelector('.title-dirty-marker')",'Fixture sauvegardée');
  await read(editor + '.focus(); ' + editor + '.setSelectionRange(8,11)');
  await open();
  await read(resultButton + '.click()');
  await wait(editor + ".value === 'Total : 179' && document.activeElement === " + editor,'Remplacement sélection');
  assert.ok(await read("!!document.querySelector('.title-dirty-marker')"));
  assert.equal(await read(editor + '.selectionStart'),11);
  await read(editor + '.setSelectionRange(0,0)');
  await open();
  await read(historyButton + '.click()');
  const expected = log+'Total : 179';
  await wait(editor + '.value === ' + JSON.stringify(expected),'Insertion du déroulé au nouveau caret');
  assert.equal(await read(editor + '.selectionStart'),log.length);
  await wait("!document.querySelector('.title-dirty-marker')",'Autosave après insertion');
  assert.ok(await read("window.textotheque.listDocuments().then(ds=>ds.some(d=>d.content===" + JSON.stringify(expected) + '))'));
  await read("(async()=>{const a=window.textotheque,d=await a.createDocument();await a.updateDocument(d.id,{title:'Fixture corbeille',content:'Lecture seule',notes:'',status:'draft',folder_id:null,favorite:false});await a.trashDocument(d.id)})()");
  await click('.nav-view-button:last-child');
  await wait(editor + '?.readOnly','Corbeille');
  assert.ok(await read(resultButton + '.disabled && ' + historyButton + '.disabled'));
  await open();
  await keypad(['+','1','=']);
  await expectOutput('180');
  key('Escape');
  await wait('!' + panel,'Échap dans la calculatrice');
  key('F1');
  await wait(el('.help-dialog') ,'Aide F1');
  await click('#help-shortcuts');
  await wait("document.querySelector('#help-content').textContent.includes('Ctrl+Shift+C')",'Raccourci documenté');
  key('Escape');
  await wait('!'+el('.help-dialog'),'Fermeture de l’aide');
  wc.reload();
  await wait(el('.library-name') + "?.textContent.includes('fixture.sqlite') && !"+panel,'Nouvelle session renderer');
  await open();
  await expectOutput('0');
  assert.equal(await read('!!'+history),false);
  assert.deepEqual(await read(storage),pos);
  console.log('Calculatrice Electron OK : raccourci, drag, session, thèmes, historique, caret, autosave, Corbeille et aide.');
}

async function fixture() {
  const { app } = require('electron');
  app.setPath('appData', path.dirname(process.env.TEXTOTHEQUE_DB_PATH));
  app.once('browser-window-created', (_, win) => win.webContents.once('did-finish-load', async () => {
    try { await checkCalculator(win); win.close(); }
    catch (error) { console.error(error); app.exit(1); }
  }));
  await import('../dist-electron/main.js');
}

async function run() {
  const { preview } = await import('vite');
  const server = await preview({preview:{port:5173,strictPort:true}});
  const temp = createTestTempDirectory('calculator');
  try {
    const child = spawn(require('electron'), [__filename,'--fixture','--user-data-dir=' + temp,...process.argv.slice(2)], {
      stdio:'inherit', timeout:45000, env:{...process.env,TEXTOTHEQUE_DB_PATH:path.join(temp,'fixture.sqlite'),
        TEXTOTHEQUE_LIBRARY_HISTORY_PATH:path.join(temp,'history.json')},
    });
    const code = await new Promise((resolve,reject) => { child.once('error',reject); child.once('close',resolve); });
    assert.equal(code,0);
  } finally { await server.close(); removeTestTempDirectory(temp); }
}
(process.argv.includes('--fixture') ? fixture() : run()).catch(error => { console.error(error); process.exitCode = 1; });
