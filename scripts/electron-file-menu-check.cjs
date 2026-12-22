const assert = require('node:assert/strict');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const { createTestTempDirectory, removeTestTempDirectory } = require('./test-temp-directory.cjs');
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
const file = process.env.TEXTOTHEQUE_DB_PATH;
const restart = process.argv.includes('--restart');

async function check(win) {
  const { Menu, dialog } = require('electron');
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
  const events = () => read(api+"diagnosticView().then(v=>v.events.filter(e=>e.action.startsWith('file:')))");
  const row = id => db.prepare('SELECT * FROM documents WHERE id=?').get(id);
  const position = () => read(`(()=>{const e=${editor};return [e.selectionStart,e.selectionEnd,e.selectionDirection,e.scrollTop]})()`);
  const set = (selector,value) => read(`(()=>{const e=document.querySelector('${selector}');
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(e),'value').set.call(e,${JSON.stringify(value)});
    e.dispatchEvent(new Event(e.tagName==='SELECT'?'change':'input',{bubbles:true}));})()`);
  const key = (keyCode,modifiers=['control']) => {
    for (const type of ['keyDown','keyUp']) win.webContents.sendInputEvent({type,keyCode,modifiers});
  };
  const active = id => wait(editor+"?.dataset.documentId==='"+id+"' && document.activeElement==="+editor);
  async function click(item, code='VISIBLE') {
    const count = (await events()).length;
    item.click();
    await until(async()=> {
      const log = await events();
      return log.length>count && log[0].code===code;
    },item.label+' → '+code);
  }
  const ready = () => wait("document.querySelector('.library-name')?.textContent.includes('A.sqlite')");
  const reload = async () => {
    const done = once(win.webContents,'did-finish-load');
    win.reload();
    await done;
    await ready();
  };
  const names = ['Note 10','Note 2','Été','Été',"R&D — l’été 🚀",'Été','Sans titre','L'.repeat(90),'L'.repeat(90),
    'Cahier','Lecture','Cuisine','Piano','Verger','Bois','Jardin','Voyage'];
  const second = path.join(path.dirname(file),'B.sqlite');
  let exports = 0;
  dialog.showSaveDialog = async()=>{exports++;return {canceled:true}};
  win.focus();
  try {
    await ready();
    assert.deepEqual(items().map(e=>e.label),['Récents','Favoris','','Ouvrir le TODO','','Exporter en texte (.txt)…']);
    assert.equal(items()[3].accelerator,'CommandOrControl+Shift+T');
    assert.ok(items()[2].type==='separator' && items()[4].type==='separator');
    if(process.argv.includes('--collisions')) {
      const fixture=['Été','Été','Été — Atelier · #1','Été — Atelier · #1 · #1','Été','R&D 🚀','L'.repeat(80),'L'.repeat(81)];
      await read(`(async()=>{const a=window.textotheque,lib=await a.getLibraryInfo(),folder=await a.createFolder(null,lib.path);
        await a.renameFolder(folder.id,'Atelier');
        for(const title of ${JSON.stringify(fixture)}) {
          const doc=await a.createDocument(folder.id);
          await a.updateDocument(doc.id,{title,content:'Cible '+doc.id,notes:'',status:'active',favorite:true,folder_id:folder.id},lib.path);
        }
      })()`);
      const expected=['Été — Atelier (document 1)','Été — Atelier · #2',fixture[2],fixture[3],
        'Été — Atelier · #5','R&&D 🚀',...([7,8].map(id=>'L'.repeat(51)+'… — Atelier · #'+id))];
      const dates = () => db.prepare('SELECT id,last_opened_at FROM documents ORDER BY id').all();
      const before = dates();
      await reload();
      for(const i of [0,1]) assert.deepEqual(labels(i).sort(),[...expected].sort());
      assert.deepEqual(dates(),before);
      for(const i of [0,1]) {
        for(const [index,label] of expected.entries()) {
          await click(pick(i,label));
          await active(index+1);
          assert.equal(await read(editor+'.value'),row(index+1).content);
        }
      }
      console.log('Homonymes, suffixes imbriqués, Unicode, esperluettes et 16 cibles OK');
      return;
    }
    if(restart) {
      assert.equal(labels(0)[0],'Note 10');
      assert.ok(labels(1).includes('Note 10'));
      const log = await events();
      for(const code of ['DISCARDED','VISIBLE','OPEN_FAILED','UNAVAILABLE','MENU_FAILED']) assert.ok(log.some(e=>e.code===code),code);
      for(const op of new Set(log.map(e=>e.operation))) {
        assert.equal(log.filter(e=>e.operation===op && e.result!=='unknown').length,1);
      }
      assert.doesNotMatch(JSON.stringify(log),/SECRET|A\.sqlite|Note 10|Jardin/);
      const old = pick(1,'Note 10');
      const other = createNewTextothequeDatabase(second);
      try {
        other.updateDocument(other.createDocument().id,{title:'Autre',content:'Témoin B',notes:'',favorite:true,status:'active',folder_id:null});
      } finally { other.close(); }
      win.webContents.send('library:menu-action',{action:'known',path:second});
      await wait("document.querySelector('.library-name')?.textContent.includes('B.sqlite')");
      assert.deepEqual(labels(0),['Autre']);
      assert.deepEqual(labels(1),['Autre']);
      await click(pick(1,'Autre'));
      const before = await read(api+'getDocument(1)');
      await click(old,'WRONG_LIBRARY');
      assert.deepEqual(await read(api+'getDocument(1)'),before);
      assert.equal(await read(editor+'.value'),'Témoin B');
      await wait("!!document.querySelector('.error-message')");
      assert.equal(exports,0);
      console.log('Relance, historique expurgé, même ID et ancienne commande refusée OK');
      return;
    }
    assert.equal(items()[5].enabled,false);
    for(const i of [0,1]) {
      assert.deepEqual(labels(i),[i?'Aucun favori':'Aucun document récent']);
      assert.equal(rows(i)[0].enabled,false);
    }
    assert.equal(db.prepare('SELECT count(*) n FROM documents').get().n,0);
    await read(`(async()=>{const a=window.textotheque,lib=await a.getLibraryInfo(),folder=await a.createFolder(null,lib.path);
      await a.renameFolder(folder.id,'Atelier');
      const names=${JSON.stringify(names)};
      for(const [index,name] of names.entries()){
        const doc=await a.createDocument(index===5?folder.id:null);
        await a.updateDocument(doc.id,{title:index===6?'':name,content:('SECRET ligne '+doc.id+'\\n').repeat(120),
          notes:'SECRET note '+doc.id,status:'active',favorite:index<10,folder_id:doc.folder_id},lib.path);
      }
    })()`);
    const recent = labels(0);
    assert.equal(recent.length,15);
    assert.deepEqual(recent.slice(0,8),names.slice(9).reverse());
    assert.deepEqual(recent.slice(-2),['Été — Non classés · #4','Été — Non classés · #3']);
    assert.ok(recent.includes('Sans titre') && recent.includes('Été — Atelier'));
    assert.equal(labels(1).length,10);
    const evicted = pick(0,'Été — Non classés · #3');
    assert.ok(labels(1).indexOf('Note 2')<labels(1).indexOf('Note 10'));
    assert.ok(labels(1).includes("R&&D — l’été 🚀"));
    assert.ok(labels(1).some(l=>l.endsWith('… — Non classés · #8')));
    await reload();
    const before = row(1);
    const dates = () => db.prepare('SELECT id,last_opened_at FROM documents ORDER BY id').all();
    const initialDates = dates();
    if(process.argv.includes('--visual')) {
      if(process.argv.includes('--dark')) {
        Menu.getApplicationMenu().getMenuItemById('theme-dark').click();
        await wait("document.documentElement.dataset.theme==='dark'");
      }
      console.log('Menus prêts pour inspection');
      await delay(65000);
    }
    assert.deepEqual(row(1),before);
    assert.deepEqual(dates(),initialDates);
    await click(pick(1,'Note 10'));
    await active(1);
    assert.equal(await read(editor+'.value'),before.content);
    assert.equal(await read("document.querySelector('.notes-editor').value"),before.notes);
    assert.equal(labels(0)[0],'Note 10');
    assert.deepEqual(labels(0).slice(1,9),recent.slice(0,8));
    const opened = row(1);
    await click(evicted,'UNAVAILABLE');
    assert.deepEqual(row(1),opened);
    assert.notEqual(opened.last_opened_at,before.last_opened_at);
    assert.deepEqual(opened,{...before,last_opened_at:opened.last_opened_at});
    await read(`{const e=${editor};e.setSelectionRange(270,281,'backward');e.scrollTop=245;}`);
    const pos = await position();
    await click(pick(0,'Note 10'));
    assert.deepEqual(await position(),pos);
    assert.deepEqual(row(1),opened);
    await click(pick(1,'Été — Atelier'));
    await active(6);
    await wait("!!document.querySelector('.folder-list .tree-document-button.selected')");
    await click(pick(0,'Voyage'));
    await active(17);
    await read("document.querySelector('.nav-view-button').click()");
    await wait("!!document.querySelector('.catalog-row')");
    await click(pick(1,'Note 10'));
    await active(1);
    assert.deepEqual(await position(),pos);
    key('F');
    await wait("document.activeElement.matches('.toolbar-search input')");
    await set('.toolbar-search input','SECRET');
    await wait("!!document.querySelector('.document-catalog')");
    await click(pick(0,'Voyage'));
    await active(17);
    const savedDate=row(17).last_opened_at;
    await read("document.querySelector('.info-favorite').click()");
    await set('.title-input','Voyage étoilé');
    await set('.field-label select','1');
    key('S');
    await until(()=>labels(1).includes('Voyage étoilé'),'étoile et renommage');
    assert.equal(row(17).folder_id,1);
    assert.equal(row(17).last_opened_at,savedDate);
    const favorites = await read(api+`searchDocuments({query:'',fields:['title'],matchMode:'all',folderSelection:{folderIds:[],includeUnclassified:false},statuses:[],favoriteOnly:true,created:{period:'all'},modified:{period:'all'},sortBy:'created_at',direction:'asc'})`);
    assert.equal(favorites.length,labels(1).length);
    assert.ok(favorites.some(d=>d.id===17));
    const removed = pick(1,'Voyage étoilé');
    await read("document.querySelector('.info-favorite').click()");
    key('S');
    await until(()=>!labels(1).includes('Voyage étoilé'),'retrait étoile');
    await click(removed,'UNAVAILABLE');
    db.exec("CREATE TRIGGER refusal BEFORE UPDATE OF title ON documents BEGIN SELECT RAISE(ABORT,'SECRET'); END");
    await set('.title-input','Brouillon SECRET');
    await set('.content-editor','Brouillon SECRET');
    key('S');
    await wait("document.querySelector('.status-bar').textContent.includes('Erreur')");
    assert.equal(labels(0)[0],'Voyage étoilé');
    await click(pick(0,'Voyage étoilé'));
    assert.equal(await read(editor+'.value'),'Brouillon SECRET');
    const unchanged=row(1);
    await read(`${editor}.setSelectionRange(2,7,'backward')`);
    const draftPosition = await position();
    const preference = () => read('localStorage.getItem('+JSON.stringify('textotheque:last-special:v1:'+file)+')');
    const order = labels(0), lastRole = await preference();
    pick(1,'Note 10').click();
    await wait("!!document.querySelector('.confirm-dialog')");
    await read("document.querySelector('.confirm-dialog .secondary-button').click()");
    await until(async()=>(await events())[0].code==='DISCARDED','annulation');
    assert.deepEqual(row(1),unchanged);
    assert.deepEqual(labels(0),order);
    assert.equal(await preference(),lastRole);
    assert.deepEqual(await position(),draftPosition);
    assert.equal(await read(editor+'.value'),'Brouillon SECRET');
    db.exec('DROP TRIGGER refusal');
    key('S');
    await until(()=>labels(0)[0]==='Brouillon SECRET','reprise');
    const stale=pick(1,'Note 2');
    const date=row(2).last_opened_at;
    await read(api+'trashDocument(2)');
    assert.ok(!labels(1).includes('Note 2'));
    await click(stale,'UNAVAILABLE');
    await active(17);
    await read("document.querySelectorAll('.nav-view-button')[1].click()");
    await wait(editor+'?.readOnly');
    assert.equal(row(2).last_opened_at,date);
    await click(pick(1,'Note 10'));
    await active(1);
    await read(api+'restoreDocument(2)');
    assert.equal(row(2).last_opened_at,date);
    assert.ok(labels(1).includes('Note 2') && !labels(0).includes('Note 2'));
    key('T',['control','shift']);
    await wait("document.querySelector('.title-input')?.value==='TODO'");
    assert.equal(labels(0)[0],'TODO');
    const todo=pick(0,'TODO');
    await click(pick(1,'Note 10'));
    await click(todo);
    assert.equal(await read("document.querySelector('.title-input').value"),'TODO');
    db.exec("CREATE TRIGGER silent BEFORE UPDATE OF last_opened_at ON documents BEGIN SELECT RAISE(IGNORE); END");
    await click(pick(1,'Note 10'),'OPEN_FAILED');
    assert.equal(await read("document.querySelector('.title-input').value"),'TODO');
    db.exec('DROP TRIGGER silent');
    // Change the target on both paths. A failed display follows a real SQLite promotion.
    for(const i of [0,1]) {
      await click(pick(0,'TODO'));
      const before = row(1), role = await preference();
      assert.equal(labels(0)[0],'TODO');
      await read("{const mask=document.createElement('style');mask.id='mask';mask.textContent='.content-editor{visibility:hidden!important}';document.head.append(mask);}");
      await click(pick(i,'Note 10'),'OPEN_FAILED');
      const [failure]=await events();
      assert.equal(failure.action,i?'file:favorite':'file:recent');
      assert.equal(failure.result,'error');
      assert.equal((await events()).filter(e=>e.operation===failure.operation && e.result!=='unknown').length,1);
      assert.notEqual(row(1).last_opened_at,before.last_opened_at);
      assert.equal(labels(0)[0],'Note 10');
      assert.equal(await preference(),role);
      await read("document.querySelector('#mask').remove()");
      await click(pick(0,'TODO'));
      await click(pick(i,'Note 10'));
      await active(1);
      assert.equal(await read(editor+'.value'),row(1).content);
    }
    await click(pick(0,'TODO'));
    const original=Menu.setApplicationMenu;
    try {
      Menu.setApplicationMenu=()=>{throw Error('SECRET')};
      await click(pick(1,'Note 10'));
      assert.ok((await events()).some(e=>e.code==='MENU_FAILED'));
    } finally {Menu.setApplicationMenu=original;}
    await active(1);
    win.webContents.send('file:menu-action',{action:'unknown'});
    await delay(60);
    assert.equal(exports,0);
    assert.ok(items()[5].enabled);
    items()[5].click();
    await until(()=>exports===1,'export explicite');
    Menu.getApplicationMenu().getMenuItemById('theme-dark').click();
    await wait("document.documentElement.dataset.theme==='dark'");
    await click(pick(0,'Note 10'));
    await active(1);
    key('F1',[]);
    await wait("!!document.querySelector('#help-presentation')");
    assert.ok(await read("document.querySelector('#help-content').textContent.includes('15 derniers')"));
    assert.equal(Menu.getApplicationMenu().items[0].enabled,false);
    key('Escape',[]);
    await until(()=>Menu.getApplicationMenu().items[0].enabled,'fermeture F1');
    Menu.getApplicationMenu().items.find(e=>e.label==='Outils').submenu.items.find(e=>e.label==='Diagnostic…').click();
    await wait("!!document.querySelector('.diagnostic-path code')?.textContent");
    assert.equal(Menu.getApplicationMenu().items[0].enabled,false);
    await read("document.querySelector('.diagnostic .primary-button').click()");
    await wait("!!document.querySelector('.diagnostic textarea[readonly]')");
    const preview=await read("document.querySelector('.diagnostic textarea[readonly]').value");
    assert.ok(preview.includes('file:favorite') && preview.includes('file:recent'));
    console.log('Extrait technique', JSON.stringify((await events()).find(e=>e.code==='DISCARDED')));
    assert.doesNotMatch(preview,/SECRET|Note 10|Atelier|A\.sqlite/);
    key('Escape',[]);
    console.log('Menus Electron, positions, favoris, recherches, Corbeille, reprise, refus, export et diagnostic OK');
  } finally {db.close();}
}

async function fixture() {
  const { app }=require('electron');
  app.setPath('appData',path.dirname(file));
  app.once('browser-window-created',(_,win)=>win.webContents.once('did-finish-load',async()=>{
    try {await check(win);win.close();}
    catch(error){console.error(error);app.exit(1);}
  }));
  await import('../dist-electron/main.js');
}

async function run() {
  const { preview } = await import('vite');
  const server = await preview({preview:{port:5173,strictPort:true}});
  const root = createTestTempDirectory('file-menu');
  try {
    for(const args of [['--collisions'],process.argv.slice(2),['--restart']]) {
      const dir = args.includes('--collisions') ? path.join(root,'collisions') : root;
      require('node:fs').mkdirSync(dir,{recursive:true});
      const child=spawn(require('electron'),[__filename,'--fixture','--user-data-dir='+dir,...args],{
        stdio:'inherit',timeout:args.includes('--visual')?170000:50000,
        env:{...process.env,TEXTOTHEQUE_DB_PATH:path.join(dir,'A.sqlite'),TEXTOTHEQUE_LIBRARY_HISTORY_PATH:path.join(dir,'history.json')},
      });
      const [code]=await once(child,'close');
      assert.equal(code,0);
    }
  } finally {await server.close();removeTestTempDirectory(root);}
}
(process.argv.includes('--fixture')?fixture():run()).catch(error=>{console.error(error);process.exitCode=1;});
