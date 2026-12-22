const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { createTestTempDirectory, removeTestTempDirectory } = require('./test-temp-directory.cjs');
const phase = process.argv[2];
const body = 'Ligne fictive de recette\n'.repeat(100);
const draft = {title:'PRIVE_TITRE',content:body+'PRIVE_CORPS',notes:'PRIVE_NOTES',favorite:1,status:'final',folder_id:null};

async function check(win) {
  const { Menu } = require('electron');
  let leaked = false;
  win.webContents.on('console-message', (_,details) => { if (/PRIVE_/.test(details.message)) leaked = true; });
  const read = code => win.webContents.executeJavaScript(code);
  const pause = ms => new Promise(resolve => setTimeout(resolve,ms));
  async function wait(code) {
    for(let i=0;i<200;i++) {
      if(await read(code)) return;
      await pause(20);
    }
    throw Error(code);
  }
  function key(keyCode, modifiers=[]) {
    for(const type of ['keyDown','keyUp']) win.webContents.sendInputEvent({type,keyCode,modifiers});
  }
  const open = async () => {
    Menu.getApplicationMenu().items.find(item => item.label==='Outils').submenu.items.find(item => item.label==='Diagnostic…').click();
    await wait("!!document.querySelector('.diagnostic[open] .diagnostic-path code')?.textContent");
  };
  const button = label => read("[...document.querySelectorAll('.diagnostic button')].find(e=>e.textContent==="+JSON.stringify(label)+").click()");
  const set = (selector,value) => read(`(() => {
    const e=document.querySelector('${selector}');
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(e),'value').set.call(e,${JSON.stringify(value)});
    e.dispatchEvent(new Event('input',{bubbles:true}));
  })()`);
  const events = () => read('window.textotheque.diagnosticView().then(v=>v.events)');
  const status = label => wait("document.querySelector('.status-bar').textContent.includes('"+label+"')");
  const editor = "document.querySelector('.content-editor')";
  win.focus();
  await status('fixture.sqlite');
  const db = new (require('better-sqlite3'))(process.env.TEXTOTHEQUE_DB_PATH);
  const row = () => db.prepare("SELECT title,content,notes,favorite,status,folder_id FROM documents WHERE special_role='todo'").get();
  try {
    const openTodo = async () => {
      await read("document.querySelector('.todo-toolbar-button').click()");
      await wait('!!'+editor);
    };
    if(phase==='restart') {
      await openTodo();
      assert.deepEqual(row(),draft);
      assert.equal(await read(editor+'.value'),draft.content);
      assert.equal((await events()).filter(e=>e.code==='SQLITE_CONSTRAINT_TRIGGER').length,1);
      console.log('Relance OK · document, métadonnées et incident');
      return;
    }
    await read("Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{if(window.refuse)throw Error();window.copied=text}}})");
    await open();
    if(phase==='broken') {
      await wait("!!document.querySelector('.diagnostic [role=alert]')");
      await button('Ouvrir le dossier des logs');
      await wait("document.querySelector('.diagnostic').textContent.includes('Dossier inaccessible')");
      await button('Copier le chemin');
      assert.equal(await read('window.copied'),await read("document.querySelector('.diagnostic code').textContent"));
      await read("window.copied=undefined");
    }
    await read("document.querySelector('.diagnostic header button').focus()");
    await open();
    await wait("document.activeElement.matches('.diagnostic-body > button')");
    assert.equal(await read("document.querySelectorAll('.diagnostic').length"),1);
    key('Tab');
    await wait("document.activeElement.closest('.diagnostic')!==null");
    await button('Quelque chose n’a pas fonctionné');
    await wait("document.querySelector('.diagnostic').textContent.includes('Aucune trace')");
    await button('Annuler');
    assert.equal(await read('window.copied'),undefined);
    assert.equal((await events())[0].result,'cancelled');
    key('Escape');
    await wait("!document.querySelector('.diagnostic')");
    await openTodo();
    await set('.content-editor',body);
    await status('Sauvegardé');
    assert.equal(row().content,body);
    assert.equal((await events())[0].result,'success');
    if(phase==='broken') {
      console.log('Écriture vérifiée malgré journal indisponible');
      return;
    }
    const before = row();
    await set('.content-editor',draft.content);
    await open();
    assert.ok(await read("!!document.querySelector('.title-dirty-marker')"));
    key('Escape');
    await wait("!document.querySelector('.diagnostic')");
    assert.equal(await read(editor+'.value'),draft.content);
    for(const [timing,sql,code] of [
      ['BEFORE',"SELECT RAISE(ABORT,'PRIVE_EXCEPTION')",'SQLITE_CONSTRAINT_TRIGGER'],
      ['BEFORE','SELECT RAISE(IGNORE)','MISMATCH'],
      ['AFTER',"UPDATE documents SET favorite=0 WHERE id=NEW.id",'MISMATCH'],
    ]) {
      db.exec('CREATE TRIGGER refusal '+timing+' UPDATE OF content ON documents BEGIN '+sql+'; END');
      const count = (await events()).length;
      if(timing==='BEFORE' && code!=='MISMATCH') {
        await set('.title-input','  '+draft.title+'  ');
        await set('.notes-editor',draft.notes);
        await read("document.querySelector('.info-favorite').click();document.querySelector('input[value=final]').click()");

      }
      key('S',['control']);
      await wait("window.textotheque.diagnosticView().then(v=>v.events.length>"+count+")");
      await status('Erreur');
      assert.deepEqual(row(),before);
      assert.equal(await read(editor+'.value'),draft.content);
      assert.ok(await read("!!document.querySelector('.title-dirty-marker')"));
      const log = await events();
      assert.equal(log[0].code,code);
      assert.equal(log[0].version,require('../package.json').version);
      assert.equal(log[0].environment,'TEST');
      assert.equal(log[0].step,code==='MISMATCH' ? 'relecture' : 'écriture');
      assert.equal(log.filter(e=>e.operation===log[0].operation && e.result!=='unknown').length,1);
      db.exec('DROP TRIGGER refusal');
    }
    key('S',['control']);
    await status('Sauvegardé');
    assert.deepEqual(row(),draft);
    const id = db.prepare("SELECT id FROM documents WHERE special_role='todo'").get().id;
    const input = JSON.stringify({...draft,favorite:true});
    await read("window.textotheque.updateDocument("+id+","+input+",document.querySelector('.library-name').title)");
    await assert.rejects(read("window.textotheque.updateDocument("+id+","+input+",'PRIVE_AUTRE')"));
    assert.equal((await events())[0].code,'WRONG_LIBRARY');
    assert.deepEqual(row(),draft);
    assert.equal((await events()).filter(e=>e.result==='error').length,4);
    assert.ok(!JSON.stringify(await events()).includes('PRIVE_') && !leaked);
    win.setSize(1130,855);
    await pause(150);
    await read(`{const e=${editor};e.focus();e.setSelectionRange(400,415,'backward');e.scrollTop=230;}`);
    const position = () => read(`(()=>{const e=${editor};return [e===document.activeElement,e.selectionStart,e.selectionEnd,e.selectionDirection,e.scrollTop]})()`);
    assert.ok((await position())[4]>0);
    for(const theme of ['clair','sombre']) {
      if(theme==='sombre') {
        Menu.getApplicationMenu().getMenuItemById('theme-dark').click();
        await wait("document.documentElement.dataset.theme==='dark'");
      }
      if(theme==='sombre') { win.setSize(980,670); await pause(120); }
      const previous = await position();
      await open();
      if(theme==='clair') {
        await button('Quelque chose n’a pas fonctionné');
        await wait("document.activeElement.matches('.diagnostic textarea')");
        const preview = "document.querySelector('.diagnostic textarea[readonly]').value";
        const frozen = await read(preview);
        assert.ok(frozen.includes('MISMATCH') && !frozen.includes('PRIVE_'));
        await read("window.textotheque.diagnosticEvent('interface')");
        await set('.diagnostic textarea','Retrouver ma prochaine ligne.');
        assert.equal((await read(preview)).split('Journal technique')[1],frozen.split('Journal technique')[1]);
        await button('Copier');
        await wait("document.querySelector('.diagnostic').textContent.includes('Copie effectuée')");
        assert.equal(await read('window.copied'),await read(preview));
        await read("document.querySelector('.diagnostic input').click(); window.refuse=true");
        await button('Copier');
        await wait("document.querySelector('.diagnostic').textContent.includes('Copie impossible')");
        await read("window.refuse=false");
        await button('Copier');
        await wait("document.querySelector('.diagnostic').textContent.includes('Copie effectuée')");
        assert.equal(await read('window.copied'),await read(preview));
        assert.ok(!(await read(preview)).includes('Journal technique'));
      } else {
        await button('Consulter le journal technique');
        await wait("!!document.querySelector('.diagnostic details')");
        await read("[...document.querySelectorAll('.diagnostic summary')].find(e=>e.textContent.includes('relecture')).click(); document.querySelector('.diagnostic details[open]').scrollIntoView()");
      }
      await pause(180);
      if(process.argv.includes('--captures')) {
        fs.mkdirSync('dist-electron/captures-065',{recursive:true});
        fs.writeFileSync('dist-electron/captures-065/'+theme+'.png',(await win.webContents.capturePage()).toPNG());
      }
      if(theme==='clair') {
        await set('.diagnostic textarea','PRIVE_COMMENTAIRE');
        await button('Annuler');
        await button('×');
      } else key('Escape');
      await wait("!document.querySelector('.diagnostic')");
      assert.deepEqual(await position(),previous);
      assert.deepEqual(row(),draft);
    }
    console.log('Diagnostic Electron OK · refus, absence d’effet, écart, reprise, cible, copie simulée, focus');
  } finally { db.close(); }
}

async function fixture() {
  const { app } = require('electron');
  app.setPath('appData',path.dirname(process.env.TEXTOTHEQUE_DB_PATH));
  app.once('browser-window-created',(_,win)=>win.webContents.once('did-finish-load',async()=>{
    try { await check(win); win.close(); }
    catch(error) { console.error(error); app.exit(1); }
  }));
  await import('../dist-electron/main.js');
}

async function run() {
  const { preview } = await import('vite');
  const server = await preview({preview:{port:5173,strictPort:true}});
  const root = createTestTempDirectory('diagnostic-ui');
  try {
    for(const name of ['initial','restart','broken']) {
      const dir = name==='broken' ? path.join(root,'broken') : root;
      if(name==='broken') {
        fs.mkdirSync(dir);
        fs.writeFileSync(path.join(dir,'McSkys'),'obstacle');
      }
      const child = spawn(require('electron'),[__filename,name,'--fixture','--user-data-dir='+dir,...process.argv.slice(2)],{
        timeout:35000,env:{...process.env,TEXTOTHEQUE_DB_PATH:path.join(dir,'fixture.sqlite'),
          TEXTOTHEQUE_LIBRARY_HISTORY_PATH:path.join(dir,'history.json')},
      });
      let output = '';
      for(const stream of [child.stdout,child.stderr]) stream.on('data',data=>{output+=data});
      const code = await new Promise((resolve,reject)=>{child.once('error',reject);child.once('close',resolve)});
      assert.equal(code,0,output.slice(0,1600));
      assert.ok(!output.includes('PRIVE_'));
      assert.ok(!output.includes(dir));
      console.log(output.trim());
    }
    const logs = path.join(root,'McSkys','Logs','Textotheque','TEST');
    for(const name of fs.readdirSync(logs)) assert.ok(!fs.readFileSync(path.join(logs,name),'utf8').includes('PRIVE_'));
  } finally { await server.close(); removeTestTempDirectory(root); }
}
(process.argv.includes('--fixture') ? fixture() : run()).catch(error=>{console.error(error);process.exitCode=1;});
