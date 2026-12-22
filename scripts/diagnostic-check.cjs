const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createTestTempDirectory, removeTestTempDirectory } = require('./test-temp-directory.cjs');

async function check() {
  const { DiagnosticLog } = await import('../dist-electron/diagnostic.js');
  const root = createTestTempDirectory('diagnostic');
  try {
    let now = Date.now();
    const cutoff = now;
    const limits = { days: 14, fileBytes: 1000, totalBytes: 3000, events: 10 };
    const open = (dir = root) => new DiagnosticLog(dir, 'TEST', require('../package.json').version, limits, () => now);
    const log = open();
    const record = (target, code) => target.record('SQLite', 'documents:update', 'écriture', code);
    const foreign = path.join(root, 'autre.jsonl');
    fs.writeFileSync(foreign, 'intact');
    assert.deepEqual((await log.view()).events, []);
    for (const [offset, code] of [[-120001,'UNKNOWN'],[-120000,'SQLITE_BUSY'],[-1,'PENDING'],[1,'SQLITE_FULL']]) {
      now = cutoff + offset;
      record(log, code);
      await log.flush();
    }
    const snapshot = await log.view(cutoff);
    now += 190000;
    record(log, 'UNKNOWN');
    await log.flush();
    assert.deepEqual(snapshot.events.map(e => e.code), ['PENDING','SQLITE_BUSY']);
    const files = () => fs.readdirSync(root).filter(name => name.startsWith('textotheque-')).map(name => path.join(root,name));
    const last = files().sort().at(-1);
    fs.appendFileSync(last, JSON.stringify({...snapshot.events[0], detail:'SECRET'}) + '\n{"utc":');
    const restart = await open().view();
    assert.equal(restart.events.filter(e => e.result === 'unknown').length, 1);
    assert.ok(!JSON.stringify(restart).includes('SECRET'));
    now += 86400000;
    for (let i=0; i<15; i++) { record(log,'UNKNOWN'); await log.flush(); }
    assert.ok(files().length > 1);
    assert.ok(files().every(file => fs.statSync(file).size <= limits.fileBytes && file.includes(new Date(now).toISOString().slice(0,10))));
    assert.ok(files().reduce((sum,file) => sum + fs.statSync(file).size, 0) <= limits.totalBytes);
    now += 15*86400000;
    await open().initialize();
    assert.equal(files().length,0);
    const broken = open(foreign);
    await broken.initialize();
    for (let i=0; i<30; i++) record(broken,'UNKNOWN');
    assert.equal((await broken.view()).degraded,true);
    assert.equal((await broken.view()).events.length,10);
    assert.equal(fs.readFileSync(foreign,'utf8'),'intact');
    console.log('Journal OK · fenêtre, relance, interruption, rotation, purge, tampon dégradé');
  } finally { removeTestTempDirectory(root); }
}
check().catch(error => { console.error(error); process.exitCode = 1; });
