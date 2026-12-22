const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const {createTestTempDirectory,removeTestTempDirectory} = require('./test-temp-directory.cjs');

async function run() {
  const {defaults,validSettings,expand,typingContext} = await import('../dist-electron/substitutions.js');
  const {loadSettings,saveSettings} = await import('../dist-electron/substitution-store.js');
  const before = new Date(2026,11,31,23,59), after = new Date(2027,0,1,0,0);
  assert.equal(expand('{{{titre}}} {date} {heure} {heure}','{heure}',before), '{{heure}} 31/12/2026 23:59 23:59');
  assert.equal(expand('{titre} {date} {heure}',' ',after),'Sans titre 01/01/2027 00:00');
  const header = defaults.rules.find(r=>r.trigger==='---').template;
  assert.equal(expand(header,'Quick',new Date(2026,11,22,10,18)),
    '-- -----------------------------------------------------------------\n-  Quick : 22/12/2026 à 10:18\n');
  function type(input, settings=defaults, text='') {
    const context=typingContext(settings);
    for(const ch of input) {
      text+=ch;
      const match=context.type(text,text.length,ch,'Quick');
      if(match) text=text.slice(0,match.start)+match.result;
    }
    return text;
  }
  assert.equal(type('çç àà éé èè oe ae oeoe aeae coeur créé agréé'),'Ç À É È œ æ Œ Æ cœur créé agréé');
  for(const prev of ['字','𐐀','_','2','\u0301']) assert.equal(type(prev+'éé'),prev+'éé');
  assert.equal(type('oe',defaults,'œ'),'œœ');
  assert.equal(type('e',defaults,'o'),'oe');
  assert.equal(type('x---\n ---'),'x---\n ---');
  assert.ok(type('x\n---').startsWith('x\n-- ----'));
  const custom={...defaults,rules:[...defaults.rules,...['a','ab','abc'].map(trigger=>({
    trigger,enabled:true,position:'anywhere',template:'oe---'+trigger.length,
  }))]};
  assert.equal(type('abc',custom),'oe---3');
  assert.equal(type('oe',{...defaults,enabled:false}),'oe');
  for(const url of ['https://oe.org/ae---','http://ae','www.oe','https://example.org/coeur?mot=oeoe#---']) assert.equal(type(url),url);
  for(const bad of [{trigger:''},{trigger:'a b'},{trigger:'a\n'},{template:''},{template:'{'},{template:'{foo}'},
    {template:'}'},{position:'bad'},{enabled:1},{trigger:'oe'}]) {
    assert.equal(validSettings({...defaults,rules:[...defaults.rules,{...defaults.rules[0],trigger:'x',...bad}]}),false);
  }
  const root=createTestTempDirectory('rules');
  try {
    const a=path.join(root,'a'), b=path.join(root,'b');
    const empty={...defaults,enabled:false,rules:[]};
    saveSettings(a,defaults,empty);
    assert.deepEqual(loadSettings(a),empty);
    assert.deepEqual(loadSettings(b),defaults);
    assert.throws(()=>saveSettings(a,defaults,custom));
    assert.throws(()=>saveSettings(a,empty,{...defaults,version:2}));
    fs.writeFileSync(a,'{');
    assert.throws(()=>saveSettings(a,empty,defaults));
    assert.equal(fs.readFileSync(a,'utf8'),'{');
  } finally { removeTestTempDirectory(root); }
  console.log('Moteur, positions, minuit, variables, isolation, préférences et refus OK');
}
run().catch(error=>{console.error(error);process.exitCode=1;});
