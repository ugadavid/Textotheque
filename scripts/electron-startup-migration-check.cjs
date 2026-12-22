const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { app } = require('electron');
const Database = require('better-sqlite3');
const { createTestTempDirectory, removeTestTempDirectory } = require('./test-temp-directory.cjs');
const root = createTestTempDirectory('startup-v5');
const schema = fs.readFileSync(path.join(__dirname, 'fixtures/schema-v5.sql'), 'utf8');
function inspect(file, version, title) {
  const db = new Database(file, { readonly:true, fileMustExist:true });
  try {
    assert.equal(db.pragma('integrity_check',{simple:true}), 'ok');
    assert.equal(db.pragma('user_version',{simple:true}), version);
    assert.deepEqual(db.prepare("SELECT id,title FROM documents WHERE special_role='todo'").get(), {id:1,title});
    assert.equal(db.prepare("SELECT count(*) FROM documents_fts WHERE documents_fts MATCH 'noisettes'").pluck().get(),1);
  } finally { db.close(); }
}

async function test(external) {
  const { ActiveLibraryManager } = await import('../dist-electron/library-manager.js');
  const { LibraryHistoryRegistry } = await import('../dist-electron/library-history.js');
  const { saveSquirrelState } = await import('../dist-electron/transition.js');
  const dir = path.join(root,String(external));
  const profile = path.join(dir,'profile');
  fs.mkdirSync(profile,{recursive:true});
  const files = [path.join(profile,'textotheque.sqlite'),path.join(dir,'other.sqlite')];
  const history = new LibraryHistoryRegistry(path.join(profile,'library-history.json'));
  const current = files[Number(external)];
  const handles = [];
  try {
    for (const file of files) {
      const db = new Database(file);
      handles.push(db);
      db.pragma('journal_mode=WAL');
      db.exec(schema + 'PRAGMA application_id=1413830735; PRAGMA user_version=5;');
      db.prepare("INSERT INTO documents(title,content,special_role) VALUES (?,'Noisettes','todo')").run(path.basename(file));
      history.recordActivation(file);
    }
    history.recordActivation(current);
    await saveSquirrelState(profile,files[0],history.filePath);
  } finally { for(const h of handles) h.close(); }
  const saved = path.join(dir,fs.readdirSync(dir).find(n=>n.startsWith('Textotheque-reprise-')));
  const records = JSON.parse(fs.readFileSync(path.join(saved,'reprise.json')));
  assert.equal(records.length, external ? 2 : 1);
  for (const {original,backup} of records) inspect(path.join(saved,backup),5,path.basename(original));
  const before = fs.readFileSync(history.filePath);
  const manager = new ActiveLibraryManager(files[0],undefined,history);
  try {
    assert.equal(await manager.prepareStartup(async()=>false),false);
    assert.deepEqual(before,fs.readFileSync(history.filePath));
    for (const f of files) inspect(f,5,path.basename(f));
    assert.equal(await manager.prepareStartup(async src=>src.path===current),true);
    assert.equal(manager.getDatabase().getLibraryInfo().path,current);
  } finally { manager.close(); }
  assert.equal(new LibraryHistoryRegistry(history.filePath).getLastActivePath(),current);
  for (const f of files) inspect(f,f===current?6:5,path.basename(f));
  const parent = path.dirname(current);
  inspect(path.join(parent,fs.readdirSync(parent).find(n=>n.includes('pre-migration'))),5,path.basename(current));
}
app.whenReady().then(async()=>{
  try { await test(false); await test(true); console.log('Startup v5, consent, WAL, rollback snapshots and active library OK'); }
  finally { removeTestTempDirectory(root); }
  app.quit();
}).catch(e=>{ console.error(e); app.exit(1); });
