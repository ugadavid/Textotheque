const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {spawn} = require('node:child_process');
const {once} = require('node:events');
const {createTestTempDirectory,removeTestTempDirectory} = require('./test-temp-directory.cjs');
const file=process.env.TEXTOTHEQUE_DB_PATH;
const source='🚀 voisin\n'+'Note de voyage\n'.repeat(250);
const separator='-- -----------------------------------------------------------------\n-  ';
const quick=separator+'Carnet : 22/12/2026 à 10:17\n'+separator+'Quick : 22/12/2026 à 10:18\n';
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));

async function check(win,db,gate) {
  const {Menu,app}=require('electron');
  const wc=win.webContents;
  wc.setBackgroundThrottling(false);
  win.focus();
  const js=code=>wc.executeJavaScript(code).catch(()=>{throw Error(code);});
  const wait=async code=>{
    for(let i=0;i<200;i++) {
      if(await js(code)) return;
      await delay(25);
    }
    throw Error(code);
  };
  const key=async (keyCode,modifiers=['control'])=>{
    for(const type of ['keyDown','keyUp']) wc.sendInputEvent({type,keyCode,modifiers});
    await delay(40);
  };
  const type=async text=>{
    for(const keyCode of text) wc.sendInputEvent({type:'char',keyCode});
    await delay(45);
  };
  const click=async selector=>{
    await wait('!!q('+JSON.stringify(selector)+')');
    await js('q('+JSON.stringify(selector)+').click()');
    await delay(35);
  };
  const value=()=>js('a().value');
  const saved=()=>wait("!q('.title-dirty-marker')");
  const body=id=>db.prepare('SELECT content FROM documents WHERE id=?').get(id).content;
  const set=async (selector,text)=>{
    await js('q('+JSON.stringify(selector)+').focus();document.activeElement.select()');
    await wc.insertText(text);
    await delay(25);
  };
  const role=async name=>{
    await click('.special-arrow');
    await click('.special-menu [data-role='+name+']');
    await wait("q('.todo-toolbar-button')?.getAttribute('aria-pressed')==='true' && document.activeElement===a()");
  };
  const tools=label=>Menu.getApplicationMenu().items.find(i=>i.label==='Outils').submenu.items.find(i=>i.label===label);
  const panel=async()=>{
    tools('Substitutions…').click();
    await wait("!!q('.substitutions[open]')");
  };
  const validate=async()=>{
    await click('.substitutions footer button:last-child');
    await wait("!q('.substitutions')");
    await delay(80);
  };
  const capture=async name=>{
    if(!process.argv.includes('--captures')) return;
    await delay(160);
    const dir=path.resolve('dist-electron/captures-069');
    fs.mkdirSync(dir,{recursive:true});
    fs.writeFileSync(path.join(dir,name+'.png'),(await wc.capturePage()).toPNG());
  };
  await js("window.q=s=>document.querySelector(s);window.a=()=>q('.content-editor');void 0");
  await wait("!!a()");
  await js('a().focus()');
  const settings=path.join(app.getPath('userData'),'substitutions.json');
  if(process.argv.includes('--profile')) {
    if(process.argv.includes('--broken')) {
      await wait("!!q('.substitution-warning')");
      await type('oe');
      assert.ok((await value()).includes('oe'));
      await panel();
      assert.ok(await js("q('.substitutions footer button:last-child').disabled"));
      await key('Escape',[]);
      assert.equal(fs.readFileSync(settings,'utf8'),'{');
    } else {
      await panel();
      assert.equal(await js("document.querySelectorAll('.rule-list button').length"),9);
      await validate();
      await type('oe');
      assert.ok((await value()).includes('œ'));
    }
    await key('S'); await saved();
    console.log('Profil distinct ou fichier illisible OK');
    return;
  }
  if(process.argv.includes('--again')) {
    assert.equal(body(6),quick);
    await role('todo_now');
    assert.equal(await value(),quick);
    assert.equal(await js('a().selectionStart'),quick.length);
    await panel();
    assert.equal(await js("document.querySelectorAll('.rule-list button').length"),0);
    await validate();
    await type('oe');
    assert.equal(await value(),quick+'oe');
    await key('S'); await saved();
    console.log('Relance, Quick, caret et liste vide OK');
    return;
  }
  assert.equal(await value(),source);
  await js("a().setSelectionRange(3,9,'backward')");
  await type('oe');
  assert.equal((await value()).slice(0,5),'🚀 œ\n');
  await saved();
  assert.equal(body(1),await value());
  await type('oe');
  assert.equal((await value()).slice(0,5),'🚀 Œ\n');
  await key('Z');
  assert.deepEqual(await js('[a().value.slice(0,8),a().selectionStart,a().selectionEnd]'),['🚀 oeoe\n',7,7]);
  await key('Y');
  assert.equal((await value()).slice(0,5),'🚀 Œ\n');
  await type('X'); await key('Z');
  assert.equal((await value()).slice(0,5),'🚀 Œ\n');
  await key('Z');
  let earlier=0;
  while(++earlier<=5) {
    await key('Z');
    if(await value() === '🚀 œ'+source.slice(9)) break;
  }
  assert.ok(earlier<=5);
  for(let i=0;i<earlier;i++) await key('Y');
  await type('!');
  const url=' https://example.org/coeur?mot=oeoe#--- www.example.org/ae';
  await type(' coeur créé aeae'+url);
  assert.equal(await value(),'🚀 oeoe! cœur créé Æ'+url+source.slice(9));
  await wc.insertText(' œoe --- ');
  assert.ok((await value()).includes(' œoe --- '));
  await type('o'); await key('Left',[]); await key('Right',[]); await type('e');
  assert.ok((await value()).includes(' --- oe\n'));
  console.log('Sélection, frappe lente, autosave, annulation, rétablissement, URL et accents OK');
  await type(' oe');
  await js("document.execCommand=()=>false; void 0");
  await type('oe ae');
  assert.ok((await value()).split('\n')[0].endsWith('--- oe oeoe ae'));
  await wait("!!q('.web-open-error')");
  await js("delete document.execCommand");
  await key('S'); await saved();
  assert.equal(body(1),await value());
  await js("a().setSelectionRange(0,0)");
  await type('---');
  assert.ok((await value()).startsWith(separator+'Voyage'));
  assert.ok((await value()).slice(await js('a().selectionEnd')).startsWith('🚀'));
  await key('Z');
  assert.ok((await value()).startsWith('---🚀'));
  assert.equal(await js('a().selectionStart'),3);
  await js("a().setSelectionRange(a().value.indexOf('coeur?'),a().value.indexOf('coeur?'))");
  await type('ae');
  assert.ok((await value()).includes('org/aecoeur?'));
  for (const selector of ['.title-input','.notes-editor']) {
    await js('q('+JSON.stringify(selector)+').focus();document.activeElement.select()');
    await type('ae---');
    assert.equal(await js('document.activeElement.value'),'ae---');
  }
  await js("a().focus()");
  await js("a().setSelectionRange(2700,2710,'backward');a().scrollTop=4000");
  const pos='[a().selectionStart,a().selectionEnd,a().selectionDirection,a().scrollTop]';
  const previous=await js(pos);
  await panel();
  await click('.substitutions section > label input');
  await js("q('.rule-form textarea').setSelectionRange(0,0)");
  await click('.rule-form div:last-of-type button:first-child');
  assert.ok(await js("q('.rule-form textarea').value.startsWith('{titre}-- ')"));
  await key('Escape',[]);
  assert.deepEqual(await js(pos),previous);
  assert.ok(await js('document.activeElement===a()'));
  await panel();
  const add=async (trigger,template)=>{
    await click('.substitutions section > button');
    await set('.rule-form input[type=text]',trigger);
    await set('.rule-form textarea',template);
  };
  await add('oe','{inconnue}');
  assert.ok(await js("q('.substitutions footer button:last-child').disabled"));
  await set('.rule-form input[type=text]','gpt');
  await set('.rule-form textarea','Salut');
  await add('gptt','Coucou mon GPTouille<3');
  await add('42','SECRET');
  const original=fs.writeFileSync;
  fs.writeFileSync=function(fd,...args) {
    if(typeof fd==='number') return original(fd,'{}');
    return original(fd,...args);
  };
  try {
    await click('.substitutions footer button:last-child');
    await wait("q('.substitutions [role=status]').textContent.includes('non confirmé')");
    assert.equal(fs.existsSync(settings),false);
    assert.equal(await js("q('.rule-form textarea').value"),'SECRET');
  } finally { fs.writeFileSync=original; }
  await validate();
  assert.deepEqual(await js(pos),previous);
  const old=await value();
  await type('gptt');
  assert.equal(await value(),old.slice(0,2700)+'Coucou mon GPTouille<3'+old.slice(2710));
  await key('Z');
  assert.equal(await value(),old.slice(0,2700)+'gptt'+old.slice(2710));
  tools('Calculatrice…').click();
  await wait("!!q('.calc-key')");
  for(const label of ['4','2','=','Insérer le résultat']) {
    await js("[...document.querySelectorAll('.calculator button')].find(b=>b.textContent==="+JSON.stringify(label)+").click()");
    await delay(30);
  }
  assert.ok((await value()).includes('gptt42'));
  await click('[aria-label="Fermer la calculatrice"]');
  await panel();
  await click('.rule-list button:nth-child(5)');
  await click('.rule-form input[type=checkbox]');
  await validate();
  await js('a().focus()');
  await type('oeae');
  assert.ok((await value()).includes('42oeæ'));
  await panel(); await click('.substitutions section > label input'); await validate();
  await type('ae'); assert.ok((await value()).includes('42oeæae'));
  await panel(); await click('.substitutions section > label input'); await validate();
  await key('S'); await saved();
  assert.equal(body(1),await value());
  assert.equal(JSON.parse(fs.readFileSync(settings,'utf8')).rules[4].enabled,false);
  console.log('Panneau, refus, reprise, sélection arrière, règles, calculatrice OK');
  for(const name of ['reminder','wish','ideas','todo']) {
    await role(name);
    await type('aeae');
    assert.equal(await value(),'Æ');
    await key('S'); await saved();
  }
  await role('todo_now');
  await js('window.minute=17;window.Date=class extends Date { constructor(...args){super(...(args.length?args:[2026,11,22,10,window.minute]))} };void 0');
  await set('.title-input','Carnet');
  await js('a().focus()');
  await type('---');
  assert.equal(await value(),quick.slice(0,quick.indexOf(separator,1)));
  await js('window.minute=18');
  await key('Z'); assert.equal(await value(),'---');
  await key('Y'); assert.ok((await value()).includes('10:17'));
  await set('.title-input','Quick');
  await js('a().focus()');
  await type('---');
  assert.equal(await value(),quick);
  gate.hold=true;
  await key('S');
  await wait("!!q('.title-dirty-marker')");
  assert.equal(body(6),quick);
  await key('Z');
  assert.equal(await value(),quick.slice(0,quick.indexOf(separator,1))+'---');
  gate.release(); await delay(80);
  assert.ok((await value()).endsWith('---'));
  await key('Y');
  assert.equal(await value(),quick);
  await saved();
  assert.equal(body(6),quick);
  assert.equal(await js('a().selectionStart'),quick.length);
  win.setSize(1440,850); await delay(150);
  for(const [theme,label] of [['light','clair'],['dark','sombre']]) {
    Menu.getApplicationMenu().getMenuItemById('theme-'+theme).click();
    await wait("document.documentElement.dataset.theme==='"+theme+"'");
    await capture('quick-'+label);
    await panel();
    await capture('panneau-'+label);
    win.setSize(980,640);
    await delay(150);
    assert.ok(await js("q('.substitutions footer').getBoundingClientRect().bottom<=innerHeight"));
    await key('Escape',[]);
    win.setSize(1440,850); await delay(150);
  }
  console.log('Cinq rôles, double en-tête, ancienne réponse, captures OK');
  const second=path.join(path.dirname(file),'B.sqlite');
  const {createNewTextothequeDatabase}=await import('../dist-electron/database.js');
  const other=createNewTextothequeDatabase(second);
  const doc=other.createDocument();
  other.updateDocument(doc.id,{title:'Autre',content:'B',notes:'',favorite:false,status:'active',folder_id:null});
  const trash=other.createDocument();
  other.updateDocument(trash.id,{title:'Archive',content:'oe---',notes:'',favorite:false,status:'active',folder_id:null});
  other.trashDocument(trash.id);
  other.close();
  win.webContents.send('library:menu-action',{action:'known',path:second});
  await wait("q('.library-name')?.textContent.includes('B.sqlite')");
  await click('.nav-view-button');
  await click('.document-item');
  await wait("a()?.dataset.documentId==='1'");
  await js('a().focus();a().select()');
  await type('gptt');
  assert.equal(await value(),'Coucou mon GPTouille<3');
  await key('S'); await saved();
  await js("[...document.querySelectorAll('.nav-view-button')].find(b=>b.textContent.includes('Corbeille')).click()");
  await click('.navigation-mode .document-item');
  await wait("a()?.readOnly");
  await js("a().focus()");
  await type('ae');
  assert.equal(await value(),'oe---');
  await panel();
  while(await js("!!q('.rule-list button')")) await click('.rule-form button');
  await validate();
  assert.deepEqual(JSON.parse(fs.readFileSync(settings,'utf8')).rules,[]);
  const events=await js("window.textotheque.diagnosticView().then(v=>v.events.filter(e=>e.action.startsWith('substitutions:')))");
  for(const status of ['success','error','unknown','cancelled']) assert.ok(events.some(e=>e.result===status));
  assert.doesNotMatch(JSON.stringify(events),/SECRET|gptt|GPTouille|Quick|sqlite|https:/i);
  win.webContents.send('library:menu-action',{action:'known',path:file});
  await wait("q('.library-name')?.textContent.includes('A.sqlite')");
  await role('todo_now');
  await wait("a()?.dataset.documentId==='6'");
  assert.equal(await value(),quick);
  console.log('Seconde bibliothèque, diagnostic et suppression complète OK');
}

async function fixture() {
  const {app,ipcMain}=require('electron');
  app.setPath('appData',path.dirname(file));
  if(!process.argv.includes('--again') && !process.argv.includes('--broken')) {
    const {createTextothequeDatabase}=await import('../dist-electron/database.js');
    const seed=createTextothequeDatabase(file);
    const doc=seed.createDocument();
    seed.updateDocument(doc.id,{title:'Voyage',content:source,notes:'',favorite:false,status:'active',folder_id:null});
    seed.close();
  }
  const register=ipcMain.handle, gate={};
  ipcMain.handle=function(channel,handler) {
    return register.call(this,channel,channel!=='documents:update'?handler:async(...args)=>{
      const result=await handler(...args);
      if(gate.hold) {
        gate.hold=false;
        await new Promise(resolve=>{gate.release=resolve;});
      }
      return result;
    });
  };
  app.once('browser-window-created',(_,win)=>win.webContents.once('did-finish-load',async()=>{
    const db=new (require('better-sqlite3'))(file,{readonly:true});
    try { await check(win,db,gate); db.close(); win.close(); }
    catch(error) { db.close(); console.error(error.stack.slice(0,900)); app.exit(1); }
  }));
  await import('../dist-electron/main.js');
}

async function run(){
  const server=await (await import('vite')).preview({preview:{port:5173,strictPort:true}});
  const root=createTestTempDirectory('substitutions');
  try {
    for(const flags of [process.argv.slice(2),['--again'],['--profile'],['--profile','--broken']]) {
      const profile=flags.includes('--profile')?path.join(root,'second'):root;
      if(flags.includes('--broken')) fs.writeFileSync(path.join(profile,'Textotheque-Dev','substitutions.json'),'{');
      fs.mkdirSync(profile,{recursive:true});
      const child=spawn(require('electron'),[__filename,'--fixture','--user-data-dir='+profile,...flags],{
        stdio:'inherit',timeout:55000,env:{...process.env,APPDATA:profile,LOCALAPPDATA:profile,TEXTOTHEQUE_DB_PATH:path.join(profile,'A.sqlite'),
          TEXTOTHEQUE_LIBRARY_HISTORY_PATH:path.join(profile,'history.json')},
      });
      const [code]=await once(child,'close');
      assert.equal(code,0);
    }
  } finally {await server.close();removeTestTempDirectory(root);}
}
(process.argv.includes('--fixture')?fixture():run()).catch(error=>{console.error(error);process.exitCode=1;});
