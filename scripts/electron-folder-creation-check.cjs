const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const { createTestTempDirectory, removeTestTempDirectory } = require('./test-temp-directory.cjs');
const file = process.env.TEXTOTHEQUE_DB_PATH;
const delay = ms => new Promise(resolve=>setTimeout(resolve,ms));

async function check(win,db,phase) {
  const { Menu }=require('electron');
  const wc=win.webContents;
  wc.setBackgroundThrottling(false);
  win.focus();
  const read=code=>wc.executeJavaScript(code);
  const wait=async code=>{
    for(let i=0;i<200;i++){
      if(await read(code)) return;
      await delay(20);
    }
    throw Error(code);
  };
  const click=async selector=>{
    await wait('!!q('+JSON.stringify(selector)+')');
    await read('q('+JSON.stringify(selector)+').click()');
    await delay(45);
  };
  const item=id=>Menu.getApplicationMenu().getMenuItemById(id);
  async function capture(name) {
    if(!process.argv.includes('--captures')) return;
    const directory=path.resolve('dist-electron/captures-070');
    fs.mkdirSync(directory,{recursive:true});
    await delay(120);
    fs.writeFileSync(path.join(directory,name+'.png'),(await wc.capturePage()).toPNG());
  }
  await read('window.q=s=>document.querySelector(s);window.all=s=>[...document.querySelectorAll(s)];void 0');
  await wait("!!q('.library-name')?.textContent");
  await click('.navigation-home');
  await wait("!!q('.folder-section-header')");
  if(phase==='before'||phase==='after'){
    win.setSize(980,640);
    await delay(180);
    await click('.folder-row .folder-button');
    await wait("!!q('.folder-button.selected')");
    for(const [theme,label] of [['light','clair'],['dark','sombre']]){
      item('theme-'+theme).click();
      await wait("document.documentElement.dataset.theme==='"+theme+"'");
      await capture(phase+'-'+label);
      console.log(phase,label,await read("['.navigation-pane','.folder-section-header','.folder-row'].map(s=>{const r=q(s).getBoundingClientRect();return [r.x,r.y,r.width,r.height]})"));
    }
    if(phase==='before') return;
  }
  const toggle='.folder-toggle-all', header='.folder-section-header > span', menu='.folder-context-menu';
  const root='Nouveau dossier racine', child='Nouveau dossier';
  const folderLabels=[child,root,'Renommer','Supprimer'];
  const docLabels=[child,root,'Renommer','Mettre à la corbeille'];
  const folder=id=>'[data-folder-id="'+id+'"] .folder-button';
  const arrow=id=>'[data-folder-id="'+id+'"] .folder-toggle-button';
  const doc=id=>'[data-folder-id="'+id+'"] .tree-document-button';
  const rows=()=>db.prepare('SELECT id,parent_id,name FROM folders ORDER BY id').all();
  const key=async(keyCode,modifiers=[])=>{
    wc.sendInputEvent({type:'keyDown',keyCode,modifiers});
    if(keyCode==='Return') wc.sendInputEvent({type:'char',keyCode:'\r'});
    wc.sendInputEvent({type:'keyUp',keyCode,modifiers});
    await delay(55);
  };
  const mouse=async(selector,button='right',bottom=false)=>{
    const point=await read("(()=>{const e=q("+JSON.stringify(selector)+");e.scrollIntoView({block:'nearest'});const r=e.getBoundingClientRect();return {x:Math.floor(r.x+r.width/2),y:Math.floor("+ (bottom?'r.bottom-5':'r.y+r.height/2') +")}})()");
    await delay(45);
    for(const type of ['mouseDown','mouseUp']) wc.sendInputEvent({type,button,...point,clickCount:1});
    await delay(55);
  };
  const open=async(selector,labels,keyboard=false,bottom=false)=>{
    if(keyboard){
      await read("q("+JSON.stringify(selector)+").focus()");
      await key('F10',['shift']);
    }else await mouse(selector,'right',bottom);
    await wait("!!q('.folder-context-menu')");
    assert.deepEqual(await read("all('.folder-context-menu button').map(e=>e.textContent)"),labels);
    assert.ok(await read("all('.folder-context-menu').length===1 && all('.folder-context-menu button').every(e=>getComputedStyle(e).textAlign==='left' && e.clientWidth===e.parentElement.clientWidth-8)"));
    assert.ok(await read("(()=>{const r=q('.folder-context-menu').getBoundingClientRect();return r.left>=0 && r.top>=0 && r.bottom<=innerHeight && r.right<=innerWidth})()"));
    assert.equal(await read('document.activeElement.textContent'),labels[0]);
  };
  const choose=async label=>{await read("all('.folder-context-menu button').find(e=>e.textContent==="+JSON.stringify(label)+").click()");await delay(60);};
  const create=async(parent,keyboard=false)=>{
    const old=rows();
    if(keyboard) await key('Return');
    else {
      const index=await read("all('.folder-context-menu button').findIndex(e=>e.textContent==="+JSON.stringify(parent===null?root:child)+")");
      await mouse(menu+' button:nth-of-type('+(index+1)+')','left');
      await wait("!!q('.folder-button.selected')");
    }
    const now=rows();
    assert.deepEqual(now.slice(0,-1),old);
    assert.equal(now.length,old.length+1);
    const added=now.at(-1);
    assert.equal(added.name,child);
    assert.equal(added.parent_id,parent);
    const selected=folder(added.id)+'.selected';
    await wait("!!q("+JSON.stringify(selected)+")");
    assert.ok(await read("(()=>{const r=q('.folder-button.selected').getBoundingClientRect(),p=q('.navigation-scroll-region').getBoundingClientRect();return r.top>=p.top && r.bottom<=p.bottom && r.right<=p.right && !q('.error-message')})()"));
    return added.id;
  };
  const state=async expanded=>{
    const action=expanded?'Tout replier':'Tout déplier';
    assert.deepEqual(await read("[q('.folder-toggle-all').title,q('.folder-toggle-all').ariaLabel,q('.folder-toggle-all').textContent]"),[action,action,expanded?'▾':'▸']);
  };
  const events=()=>read("window.textotheque.diagnosticView().then(v=>v.events.filter(e=>e.action==='folders:create'))");
  const save=async()=>{
    await key('S',['control']);
    await wait("!q('.title-dirty-marker')");
  };
  if(phase==='after'){
    assert.ok(await read("q('.navigation-scroll-region').scrollHeight>q('.navigation-scroll-region').clientHeight && q('.navigation-scroll-region').scrollWidth===q('.navigation-scroll-region').clientWidth"));
    await open(folder(13)+' .folder-label',folderLabels);
    await capture('bas-sombre');
    await create(13);
    return;
  }
  if(phase==='restart'){
    assert.deepEqual(rows(),JSON.parse(fs.readFileSync(path.join(path.dirname(file),'rows.json'))));
    await state(true);
    console.log('Relance et hiérarchie SQLite OK');
    return;
  }
  await state(false);
  assert.ok(await read("q('.folder-toggle-all').disabled"));
  if(phase==='keyboard'){
    await open(header,[root],true);
    await create(null,true);
    console.log('Première racine au clavier OK');
    return;
  }
  await open('.folder-empty',[root]);
  await capture('racine');
  const a=await create(null);
  await open(header,[root]);
  const b=await create(null);
  await click(toggle);
  await state(false);
  await click(folder(a));
  assert.equal(await read("q("+JSON.stringify(arrow(b))+").textContent"),'▸');
  await open(arrow(b),folderLabels);
  assert.ok(await read("q('.folder-button.selected').closest('.folder-row').dataset.folderId==='1'"));
  await capture('dossier');
  const c=await create(b);
  await open(folder(c)+' .folder-icon',folderLabels);
  const d=await create(c);
  await open(folder(d)+' strong',folderLabels);
  await create(null);
  await click(toggle);
  await state(false);
  await capture('replie');
  await read("q('.folder-toggle-all').focus()");
  await key('Return');
  await state(true);
  assert.ok(await read("document.activeElement===q('.folder-toggle-all') && getComputedStyle(document.activeElement).outlineStyle==='solid'"));
  await click(arrow(b));
  for(const id of [1,5]) await click(arrow(id));
  await state(false);
  assert.ok(await read("!q('[data-folder-id=\"3\"]')"));
  await click(toggle); await state(true);
  assert.ok(await read("!!q('[data-folder-id=\"4\"]')"));
  await click(folder(c));
  await key('N',['control']);
  await wait("!!q('.content-editor')");
  await read("q('.title-input').focus();q('.title-input').select()");
  await wc.insertText('Carnet du jardin');
  await save();
  await click(folder(a));
  await open(doc(c),docLabels);
  await capture('document');
  const e=await create(c);
  await open(folder(e),folderLabels,true);
  await key('Down');
  assert.equal(await read('document.activeElement.textContent'),root);
  await key('Up'); await key('Escape');
  assert.ok(await read("document.activeElement===q("+JSON.stringify(folder(e))+")"));
  await open('.pseudo-folder-row .folder-button',[root]);
  await key('Escape');
  await click('.pseudo-folder-row .folder-button');
  await click('.icon-button');
  await wait("q('.content-editor')?.dataset.documentId==='2'");
  await wc.insertText('Note libre');
  await save();
  await open('.unfiled-tree-section .tree-document-button',docLabels.slice(1));
  await key('Escape');
  await click(toggle);
  assert.ok(await read("!!q('.unfiled-tree-section .tree-document-button')"));
  await open('.navigation-scroll-region',[root],false,true);
  await key('Escape');
  await click(toggle);
  item('explorer-order-alphabetical').click();
  await delay(100);
  await open(doc(c),docLabels,true);
  await key('Down');
  await create(null,true);
  await click(doc(c));
  await wait("q('.content-editor')?.dataset.documentId==='1'");
  await read("q('.content-editor').focus()");
  await wc.insertText('Brouillon privé fictif');
  await read("q('.content-editor').setSelectionRange(1,6,'backward')");
  const snap=()=>read("[q('.content-editor').value,q('.content-editor').selectionStart,q('.content-editor').selectionEnd,q('.content-editor').selectionDirection,localStorage.getItem('textotheque:expanded-folders:v2')]");
  const prior=await snap(), previous=rows();
  await open(folder(b),folderLabels);
  await key('Escape');
  assert.deepEqual(await snap(),prior);
  await open(folder(b),folderLabels); await choose(child);
  await wait("!!q('.confirm-dialog')");
  await click('.confirm-dialog .secondary-button');
  assert.deepEqual(rows(),previous);
  assert.equal((await snap())[0],prior[0]);
  await click(toggle);
  await wait("!q('.title-dirty-marker')");
  await state(false);
  const recent=Menu.getApplicationMenu().items.find(i=>i.label==='Fichier').submenu.items[0].submenu.items;
  recent.find(i=>i.label.includes('Carnet du jardin')).click();
  await wait("!!q('.tree-document-button.selected')");
  await state(true);
  assert.equal(db.prepare('SELECT content FROM documents WHERE id=1').get().content,prior[0]);
  assert.deepEqual(db.prepare('SELECT folder_id FROM documents ORDER BY id').all().map(row=>row.folder_id),[c,null]);
  console.log('Cibles, homonymes, clavier, sélection, brouillon, autosave et Récents OK');
  db.exec("CREATE TRIGGER refus BEFORE INSERT ON folders BEGIN SELECT RAISE(ABORT,'REFUS_PRIVE'); END");
  await open(folder(b),folderLabels); await choose(child);
  await wait("q('.error-message')?.textContent.includes('Création impossible')");
  db.exec('DROP TRIGGER refus');
  assert.deepEqual(rows(),previous);
  db.exec('CREATE TRIGGER wrong_parent AFTER INSERT ON folders BEGIN UPDATE folders SET parent_id=NULL WHERE id=NEW.id; END');
  await open(folder(b),folderLabels); await choose(child);
  await wait("q('.error-message')?.textContent.includes('Création impossible')");
  db.exec('DROP TRIGGER wrong_parent');
  assert.deepEqual(rows(),previous);
  await read("q('.content-editor').focus()");
  await wc.insertText('suite');
  await open(folder(e),folderLabels); await choose(child);
  await wait("!!q('.confirm-dialog')");
  db.prepare('DELETE FROM folders WHERE id=?').run(e);
  await click('.confirm-dialog .danger-button');
  await wait("q('.error-message')?.textContent.includes('Création impossible')");
  assert.deepEqual(rows(),previous.filter(row=>row.id!==e));
  await save();
  const count=rows().length;
  await read("document.head.insertAdjacentHTML('beforeend','<style id=mask>.folder-button.selected{display:none!important}</style>')");
  await open(folder(b),folderLabels);
  await read("(()=>{const first=q('.folder-context-menu button');first.click();first.click()})()");
  await wait("q('.error-message')?.textContent.includes('Dossier créé')");
  await read("q('#mask').remove()");
  assert.equal(rows().length,count+1);
  assert.equal(rows().at(-1).parent_id,b);
  await click(doc(c));
  await read("q('.content-editor').focus()");
  await wc.insertText('suite');
  await open(folder(b),folderLabels); await choose(child);
  await wait("!!q('.confirm-dialog')");
  const second=path.join(path.dirname(file),'B.sqlite');
  const {createNewTextothequeDatabase}=await import('../dist-electron/database.js');
  const other=createNewTextothequeDatabase(second);
  other.createFolder(); other.createFolder(); other.close();
  const switchTo=f=>read("window.textotheque.openLibrary("+JSON.stringify(f)+",false).then(r=>r.status)");
  assert.equal(await switchTo(second),'opened');
  await click('.confirm-dialog .danger-button');
  await wait("q('.error-message')?.textContent.includes('Création impossible')");
  assert.equal(await read("window.textotheque.listFolders().then(r=>r.length)"),2);
  assert.equal(await switchTo(file),'opened');
  await save();
  assert.equal(rows().length,count+1);
  const log=await events();
  console.log('Diagnostic',log.map(e=>e.code));
  for(const code of ['FOLDER_CANCELLED','FOLDER_VISIBLE','FOLDER_HIDDEN','FOLDER_MISSING','WRONG_LIBRARY','SQLITE_CONSTRAINT_TRIGGER']) assert.ok(log.some(e=>e.code===code),code);
  assert.doesNotMatch(JSON.stringify(log),/Brouillon|Carnet|REFUS_PRIVE|sqlite\b|A\.sqlite/i);
  fs.writeFileSync(path.join(path.dirname(file),'rows.json'),JSON.stringify(rows()));
  console.log('Refus, parent disparu, bibliothèque périmée, affichage et diagnostic OK');
}

async function fixture(phase){
  const {app}=require('electron');
  app.setPath('appData',path.dirname(file));
  const {createTextothequeDatabase}=await import('../dist-electron/database.js');
  const seed=createTextothequeDatabase(file);
  if(phase==='before'||phase==='after'){
    for(const name of ['Atelier','Balades','Carnets','Dessins','Écriture','Forêt','Idées','Jardin','Lecture','Musique','Noisettes','Photos','Voyages'])
      seed.renameFolder(seed.createFolder().id,name);
  }
  seed.close();
  app.once('browser-window-created',(_,win)=>win.webContents.once('did-finish-load',async()=>{
    const db=new (require('better-sqlite3'))(file);
    try {await check(win,db,phase); db.close(); win.close();}
    catch(error){db.close();console.error(error);app.exit(1);}
  }));
  await import('../dist-electron/main.js');
}
async function run(){
  const server=await (await import('vite')).preview({preview:{port:5173,strictPort:true}});
  const root=createTestTempDirectory('folder-creation');
  try {
    for(const phase of process.argv.includes('--before')?['before']:['after','keyboard','empty','restart']){
      const dir=path.join(root,phase==='restart'?'empty':phase);
      fs.mkdirSync(dir,{recursive:true});
      const child=spawn(require('electron'),[__filename,'--fixture',phase,'--user-data-dir='+dir,...process.argv.slice(2)],{
        stdio:'inherit',timeout:45000,env:{...process.env,APPDATA:dir,LOCALAPPDATA:dir,TEXTOTHEQUE_DB_PATH:path.join(dir,'A.sqlite'),
          TEXTOTHEQUE_LIBRARY_HISTORY_PATH:path.join(dir,'history.json')},
      });
      const [code]=await once(child,'close');
      assert.equal(code,0,phase);
    }
  } finally {await server.close();removeTestTempDirectory(root);}
}
const index=process.argv.indexOf('--fixture');
(index<0?run():fixture(process.argv[index+1])).catch(error=>{console.error(error);process.exitCode=1;});
