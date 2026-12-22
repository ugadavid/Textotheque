const assert = require('node:assert/strict');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const { createTestTempDirectory, removeTestTempDirectory } = require('./test-temp-directory.cjs');
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
const file = process.env.TEXTOTHEQUE_DB_PATH;
const restart = process.argv.includes('--restart');

let hold = false, release;
async function check(win) {
  const { Menu } = require('electron');
  const { createNewTextothequeDatabase } = await import('../dist-electron/database.js');
  const db = new (require('better-sqlite3'))(file);
  const read = code => win.webContents.executeJavaScript(code);
  async function until(fn, label) {
    for(let i=0;i<200;i++) {
      if(await fn()) return;
      await delay(25);
    }
    throw Error(label);
  }
  const wait = code => until(()=>read(code), code);
  const items = () => Menu.getApplicationMenu().items.find(item=>item.label==='Fichier').submenu.items;
  const rows = i => items()[i].submenu.items;
  const labels = i => rows(i).map(item=>item.label);
  const pick = (i,title) => {
    const item = rows(i).find(e=>e.label===title);
    assert.ok(item,title+' dans '+labels(i));
    return item;
  };
  const editor = "document.querySelector('.content-editor')";
  const api = 'window.textotheque.';
  const events = () => read(api+"diagnosticView().then(v=>v.events.filter(e=>e.action.startsWith('special:')))");
  const row = id => db.prepare('SELECT * FROM documents WHERE id=?').get(id);
  const position = () => read(`(()=>{const e=${editor};return [e.selectionStart,e.selectionEnd,e.selectionDirection,e.scrollTop]})()`);
  const set = (selector,value) => read(`(()=>{const e=document.querySelector('${selector}');
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(e),'value').set.call(e,${JSON.stringify(value)});
    e.dispatchEvent(new Event(e.tagName==='SELECT'?'change':'input',{bubbles:true}));})()`);
  const key = (keyCode,modifiers=['control']) => {
    for (const type of keyCode==='Enter' ? ['keyDown','char','keyUp'] : ['keyDown','keyUp']) win.webContents.sendInputEvent({type,keyCode,modifiers});
  };
  const active = id => wait(editor+"?.dataset.documentId==='"+id+"' && document.activeElement==="+editor);
  const fs = require('node:fs');
  async function capture(name) {
    if (!process.argv.includes('--captures')) return;
    await delay(250);
    const dir = path.join(__dirname, '../dist-electron/captures-067');
    fs.mkdirSync(dir, {recursive:true});
    fs.writeFileSync(path.join(dir,name+'.png'),(await win.webContents.capturePage()).toPNG());
  }
  const button = "document.querySelector('.todo-toolbar-button')";
  const checkButton = role => wait(button+"?.dataset.role==='"+role+"'");
  const click = selector => read("document.querySelector('"+selector+"').click()");
  const menu = async () => {
    await click('.special-arrow');
    await wait("!!document.querySelector('.special-menu')");
  };
  const choose = async role => {
    await menu();
    await click('.special-menu [data-role='+role+']');
  };
  const second = path.join(path.dirname(file),'B.sqlite');
  const pref = f => "localStorage.getItem("+JSON.stringify('textotheque:last-special:v1:'+f)+")";
  const shown = async (role,f=file) => {
    await checkButton(role);
    await wait(button+".getAttribute('aria-pressed')==='true' && document.activeElement==="+editor+" && "+pref(f)+"==='"+role+"'");
  };
  const all = () => db.prepare('SELECT * FROM documents ORDER BY id').all();
  const saved = () => wait("!document.querySelector('.title-dirty-marker')");
  const switchTo = async f => {
    win.webContents.send('library:menu-action',{action:'known',path:f});
    await wait("document.querySelector('.library-name')?.textContent.includes('"+path.basename(f)+"')");
  };
  const title = 'Carnet des pistes pour le prochain atelier de dessin';
  const body = 'Dessiner des noisettes dans le jardin.\n'.repeat(90);
  win.focus();
  try {
    await wait("document.querySelector('.library-name')?.textContent.includes('A.sqlite')");
    if (process.argv.includes('--both')) {
      await checkButton('todo');
      assert.equal(await read(button+'.textContent'),'Ancien carnet');
      await switchTo(second);
      await checkButton('reminder');
      await click('.todo-toolbar-button');
      await shown('reminder', second);
      assert.equal(await read(editor+'.value'),'Autre bibliothèque');
      assert.equal(await read(api+'listDocuments().then(rows=>rows.length)'),1);
      console.log('Seconde relance, TODO renommé par défaut et choix indépendant de B OK');
      return;
    }
    if (restart) {
      await checkButton('todo_now');
      assert.equal(all().filter(d=>d.special_role).length,5);
      assert.equal(all().find(d=>d.special_role==='wish').title,'');
      const log = await events();
      for (const code of ['MEMORY_FAILED','VISIBLE','DISCARDED','OPEN_FAILED']) assert.ok(log.some(e=>e.code===code),code);
      for (const id of new Set(log.map(e=>e.operation))) {
        assert.equal(log.filter(e=>e.operation===id && e.result!=='unknown').length,1);
      }
      assert.doesNotMatch(JSON.stringify(log),/SECRET|A\.sqlite|Carnet|noisettes/);
      await click('.todo-toolbar-button');
      await shown('todo_now');
      await wait(editor+'.selectionStart===80 && '+editor+'.selectionEnd===94');
      key('T',['control','shift']);
      await shown('todo');
      assert.equal(await read(editor+'.value'),'Historique');
      await set('.title-input','Ancien carnet');
      key('S');
      await until(()=>row(4).title==='Ancien carnet','TODO renommé');
      await saved();
      const other = createNewTextothequeDatabase(second);
      try {
        const d=other.getOrCreateSpecialDocument('reminder');
        assert.equal(d.id,1);
        other.updateDocument(d.id,{title:'Pense-bête',content:'Autre bibliothèque',notes:'',favorite:false,status:'active',folder_id:null});
      } finally { other.close(); }
      const old = await read(api+'beginSpecial("ideas",'+JSON.stringify(file)+',1)');
      hold = true;
      await choose('ideas');
      await until(()=>!!release,'réponse suspendue');
      await switchTo(second);
      hold = false;
      release();
      await checkButton('todo');
      await assert.rejects(read(api+'getOrCreateSpecialDocument("ideas",'+JSON.stringify(file)+',"'+old+'",false)'));
      const before = all();
      await choose('reminder');
      await shown('reminder',second);
      assert.equal(await read(editor+'.value'),'Autre bibliothèque');
      assert.deepEqual(all(),before);
      await switchTo(file);
      await checkButton('todo');
      await choose('ideas');
      await shown('ideas');
      assert.equal(await read(editor+'.value'),body);
      await switchTo(second);
      await checkButton('reminder');
      assert.equal(await read(button+'.textContent'),'Pense-bête');
      await switchTo(file);
      await checkButton('ideas');
      await read("localStorage.setItem("+JSON.stringify('textotheque:last-special:v1:'+file)+",'invalid')");
      const loaded = once(win.webContents,'did-finish-load');
      win.reload();
      await loaded;
      await wait("document.querySelector('.library-name')?.textContent.includes('A.sqlite')");
      await checkButton('todo');
      console.log('Relance, historique, positions, diagnostics, préférences A/B, réponse tardive et préférence invalide OK');
      return;
    }
    await checkButton('todo');
    key('F1',[]);
    await wait("document.querySelector('#help-content')?.textContent.includes('TODO NOW!')");
    key('Escape',[]);
    await wait("!document.querySelector('.help-dialog')");
    await menu();
    assert.deepEqual(await read("Array.from(document.querySelectorAll('.special-menu strong'),e=>e.textContent)"),
      ['Me rappeler','Envie','Idées','TODO','TODO NOW!']);
    key('Escape',[]);
    await wait("!document.querySelector('.special-menu')");
    await menu();
    await read("document.body.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))");
    await wait("!document.querySelector('.special-menu')");
    await assert.rejects(read(api+'beginSpecial("bad",'+JSON.stringify(file)+',null)'));
    assert.deepEqual(all(),[]);
    await read("document.querySelector('.special-arrow').focus()");
    key('Enter',[]);
    await wait("document.activeElement.dataset.role==='todo'");
    key('Up',[]);
    await wait("document.activeElement.dataset.role==='ideas'");
    key('Enter',[]);
    await shown('ideas');
    assert.deepEqual(all().map(d=>d.special_role),['ideas']);
    await set('.title-input',title);
    await set('.content-editor',body);
    key('S');
    await until(()=>row(1).content===body,'texte Idées');
    await saved();
    assert.equal(await read(button+'.title'),title);
    await read(editor+".setSelectionRange(270,281,'backward');"+editor+".scrollTop=210");
    const pos = await position();
    await menu();
    await capture('menu-clair');
    key('Escape',[]);
    await active(1);
    assert.deepEqual(await position(),pos);
    key('N');
    await wait(editor+"?.dataset.documentId==='2'");
    await set('.title-input','Idées');
    await set('.content-editor','Un texte ordinaire');
    key('S');
    await until(()=>row(2).content==='Un texte ordinaire','texte ordinaire');
    await saved();
    await checkButton('ideas');
    await capture('ordinaire-clair');
    await click('.todo-toolbar-button');
    await shown('ideas');
    await delay(120);
    assert.deepEqual(await position(),pos);
    db.exec("CREATE TRIGGER refusal BEFORE UPDATE OF title ON documents BEGIN SELECT RAISE(ABORT,'SECRET'); END");
    await set('.content-editor','Brouillon SECRET');
    key('S');
    await wait("document.querySelector('.status-bar').textContent.includes('Erreur')");
    await read(editor+".setSelectionRange(2,7,'backward')");
    const draft = await position(), before = all();
    await click('.todo-toolbar-button');
    await shown('ideas');
    assert.deepEqual(await position(),draft);
    await choose('wish');
    await wait("!!document.querySelector('.confirm-dialog')");
    await click('.confirm-dialog .secondary-button');
    await until(async()=> (await events())[0].code==='DISCARDED','annulation');
    assert.deepEqual(await position(),draft);
    assert.deepEqual(all(),before);
    assert.equal(await read(editor+'.value'),'Brouillon SECRET');
    db.exec('DROP TRIGGER refusal');
    key('S');
    await until(()=>row(1).content==='Brouillon SECRET','reprise');
    await saved();
    await set('.content-editor',body);
    await choose('todo');
    await wait("!!document.querySelector('.confirm-dialog')");
    await until(()=>row(1).content===body,'autosave pendant confirmation');
    await saved();
    console.log('Confirmation après autosave',await read("!!document.querySelector('.confirm-dialog')"));
    await click('.confirm-dialog .secondary-button');
    await wait("!document.querySelector('.confirm-dialog')");
    assert.equal(all().length,2);
    await read("document.head.appendChild(document.createElement('style')).textContent='.content-editor{visibility:hidden!important}'");
    await choose('wish');
    await until(async()=> (await events())[0].code==='OPEN_FAILED','éditeur invisible');
    await read("document.head.lastElementChild.remove()");
    assert.equal(await read(pref(file)),'ideas');
    await checkButton('ideas');
    await read("window.orig=Storage.prototype.setItem; Storage.prototype.setItem=function(k,v){if(k.includes('last-special'))throw Error('SECRET');return window.orig.call(this,k,v)};void 0");
    await choose('wish');
    await until(async()=> (await events()).some(e=>e.code==='MEMORY_FAILED'),'panne préférence');
    await read("Storage.prototype.setItem=window.orig;void 0");
    await choose('wish');
    await shown('wish');
    await set('.title-input','');
    key('S');
    await until(()=>row(3).title==='','titre vide');
    await saved();
    assert.equal(await read(button+'.textContent'),'Envie');
    items()[3].click();
    await shown('todo');
    await set('.content-editor','Historique');
    key('S');
    await saved();
    await menu();
    await read("{const b=document.querySelector('.special-menu [data-role=reminder]');b.click();b.click()}");
    await shown('reminder');
    await set('.title-input',title);
    key('S');
    await saved();
    Menu.getApplicationMenu().getMenuItemById('theme-dark').click();
    await wait("document.documentElement.dataset.theme==='dark'");
    await click('.nav-view-button');
    await wait("!!document.querySelector('.catalog-row')");
    await menu();
    await capture('catalogue-sombre');
    key('Escape',[]);
    await wait("!document.querySelector('.special-menu')");
    await read("Array.from(document.querySelectorAll('.catalog-row')).find(e=>e.textContent.includes('Envie')||e.textContent.includes('TODO')).click()");
    await shown('todo');
    key('F');
    await wait("document.activeElement.matches('.toolbar-search input')");
    await set('.toolbar-search input','noisettes');
    await wait("document.querySelectorAll('.catalog-row').length===1 && document.querySelector('.catalog-row').textContent.includes('Carnet')");
    await click('.catalog-row');
    await shown('ideas');
    pick(0,'TODO').click();
    await shown('todo');
    await choose('todo_now');
    await shown('todo_now');
    await set('.content-editor',body);
    await click('.info-favorite');
    key('S');
    await until(()=>labels(1).includes('TODO NOW!'),'favori');
    await saved();
    for (const role of ['reminder','wish','ideas','todo','todo_now']) {
      await choose(role);
      await shown(role);
      await until(()=>Menu.getApplicationMenu().getMenuItemById('edit-rename').enabled,'renommage');
      assert.equal(Menu.getApplicationMenu().getMenuItemById('edit-trash').enabled,false);
      await read("document.querySelector('.document-item.selected').dispatchEvent(new MouseEvent('contextmenu',{bubbles:true}))");
      await wait("!!document.querySelector('.folder-context-menu')");
      assert.equal(await read("document.querySelector('.folder-context-menu').textContent"),'Renommer');
      key('Escape',[]);
      await wait("!document.querySelector('.folder-context-menu')");
    }
    await read(editor+'.setSelectionRange(80,94)');
    await choose('ideas');
    await shown('ideas');
    win.setSize(980,670);
    await delay(250);
    await menu();
    await capture('etroit-sombre');
    key('Escape',[]);
    pick(1,'TODO NOW!').click();
    await shown('todo_now');
    assert.equal(all().length,6);
    pick(0,'Idées').click();
    await active(2);
    await wait("document.querySelectorAll('.tree-document-button').length===1");
    assert.equal(await read("document.querySelector('.unfiled-tree-section strong').textContent"),'1');
    console.log('Cinq rôles, clavier, refus, annulation, catalogue, recherche, menus et bouton OK');
  } finally {db.close();}
}

async function fixture() {
  const { app, ipcMain }=require('electron');
  // Delay one real response after SQLite to exercise a library switch in flight.
  const register = ipcMain.handle;
  ipcMain.handle = function(channel, handler) {
    return register.call(this, channel, channel !== 'documents:get-or-create-special' ? handler : async (...args) => {
      const result = await handler(...args);
      if (hold) await new Promise(resolve => { release = resolve; });
      return result;
    });
  };
  app.setPath('appData',path.dirname(file));
  app.once('browser-window-created',(_,win)=>win.webContents.once('did-finish-load',async()=>{
    ipcMain.handle = register;
    try {await check(win);win.close();}
    catch(error){console.error(error);app.exit(1);}
  }));
  await import('../dist-electron/main.js');
}

async function run() {
  const { preview } = await import('vite');
  const server = await preview({preview:{port:5173,strictPort:true}});
  const root = createTestTempDirectory('special-documents');
  try {
    for(const args of [process.argv.slice(2),['--restart'],['--both']]) {
      const child=spawn(require('electron'),[__filename,'--fixture','--user-data-dir='+root,...args],{
        stdio:'inherit',timeout:50000,
        env:{...process.env,TEXTOTHEQUE_DB_PATH:path.join(root,'A.sqlite'),TEXTOTHEQUE_LIBRARY_HISTORY_PATH:path.join(root,'history.json')},
      });
      const [code]=await once(child,'close');
      assert.equal(code,0);
    }
  } finally {await server.close();removeTestTempDirectory(root);}
}
(process.argv.includes('--fixture')?fixture():run()).catch(error=>{console.error(error);process.exitCode=1;});
