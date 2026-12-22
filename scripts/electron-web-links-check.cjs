const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const { createTestTempDirectory, removeTestTempDirectory } = require('./test-temp-directory.cjs');

const file = process.env.TEXTOTHEQUE_DB_PATH;
const one = 'https://example.org/a?x=1&y=2#fin';
const two = 'www.example.org/été';
const encoded = 'https://www.example.org/%C3%A9t%C3%A9';
const long = 'https://example.org/' + 'chemin/'.repeat(21) + 'fin';
const source = ['Notes de voyage', '🚀\tVoir '+one+'. Puis « '+two+' »', 'Une adresse longue : '+long,
  'Texte sans adresse', 'ftp://www.example.org', 'Suite du carnet', 'Ligne suivante',
  ...Array.from({length:250},(_,i)=>'Note '+i), 'Après défilement '+one].join('\n');
const refused = ['ftp://www.example.org','mailto:www.example.org','file:///C:/www.example.org',
  'javascript:alert(1)','https://','https:///example.org','https://@example.org',
  'https://login:SECRET@www.example.org','https://example.org:65536','https://example.org:0',
  'https://-test.org','https://example..org','https://example.org\\@other.org','https://%65xample.org',
  'http://127.1','https://example.org/%00','https://example.org/%ZZ','https://www.','https://a\u0000b',
  'x@www.example.org','example.org','www.invalid','C:\\www.example.org','//example.org'];
async function syntax() {
  const {webLinks,webDestination} = await import('../dist-electron/web-url.js');
  const cases = [
    ['Voir '+one+'.',one,one],
    ['(https://example.org/wiki/Test_(A))','https://example.org/wiki/Test_(A)','https://example.org/wiki/Test_(A)'],
    ['« '+two+' »',two,encoded],
    ['[http://example.org:8080/a%20b#c],','http://example.org:8080/a%20b#c','http://example.org:8080/a%20b#c'],
    ['https://café.example/été','https://café.example/été','https://xn--caf-dma.example/%C3%A9t%C3%A9'],
    ['https://example.org/haut\nbas','https://example.org/haut','https://example.org/haut'],
    ['«https://[::1]:8000/»','https://[::1]:8000/','https://[::1]:8000/'],
  ];
  for (const [text,raw,expected] of cases) {
    const start=text.indexOf(raw);
    assert.deepEqual(webLinks(text),[{start,end:start+raw.length,destination:expected}]);
  }
  assert.deepEqual(webLinks(one+' et '+two).map(l=>l.destination),[one,encoded]);
  for(const [index,text] of refused.entries()) {
    assert.equal(webDestination(text),null,'validation '+index);
    assert.equal(webLinks(text).length,0,'détection '+index);
  }
  console.log('Syntaxe, ponctuation, bornes UTF-16, refus et Unicode OK');
}

async function check(win,db,calls,rejectNext) {
  const { Menu, BrowserWindow } = require('electron');
  const wc = win.webContents;
  wc.setBackgroundThrottling(false);
  const read = code => wc.executeJavaScript(code);
  const delay = ms => new Promise(resolve=>setTimeout(resolve,ms));
  async function until(fn,label) {
    for(let i=0;i<200;i++) {
      if(await fn()) return;
      await delay(20);
    }
    throw Error(label);
  }
  const wait = code=>until(()=>read(code),code);
  const sync = ()=>read('new Promise(resolve=>setTimeout(()=>resolve(true),35))');
  const key = (keyCode,modifiers=[])=>{
    for(const type of ['keyDown','keyUp']) wc.sendInputEvent({type,keyCode,modifiers});
  };
  const ctrl = down=>wc.sendInputEvent({type:down?'keyDown':'keyUp',keyCode:'Control',modifiers:down?['control']:[]});
  function mouse(type,point,modifiers=['control'],count=1,button='left') {
    wc.sendInputEvent({type,...point,modifiers,button,clickCount:count});
  }
  function click(point,modifiers=['control'],count=1,button='left') {
    mouse('mouseDown',point,modifiers,count,button);
    mouse('mouseUp',point,modifiers,count,button);
  }
  const move = (point,mods=['control'])=>mouse('mouseMove',point,mods);
  const cursor = pointer=>wait("getComputedStyle(area()).cursor"+(pointer?'===':'!==')+"'pointer'");
  const sql = ()=>db.prepare('SELECT * FROM documents ORDER BY id').all();
  const state = ()=>read('[area().value,area().selectionStart,area().selectionEnd,area().selectionDirection,area().scrollTop,area().scrollLeft,!!document.querySelector(".title-dirty-marker")]');
  const events = ()=>read("window.textotheque.diagnosticView().then(v=>v.events.filter(e=>e.action==='web:open'))");
  async function open(point,expected) {
    const count=calls.length;
    move(point);
    await cursor(true);
    click(point);
    await until(()=>calls.length>count,'remise au système');
    await sync();
    assert.equal(calls.length,count+1);
    assert.ok(calls[count]===expected,'destination exacte');
  }
  async function capture(name) {
    if(!process.argv.includes('--captures')) return;
    const dir=path.join(__dirname,'../dist-electron/captures-068');
    fs.mkdirSync(dir,{recursive:true});
    fs.writeFileSync(path.join(dir,name+'.png'),(await wc.capturePage()).toPNG());
  }
  win.focus();
  await wait("document.querySelector('.content-editor')?.dataset.documentId==='1'");
  // Independent probe: no production detector or geometry helper. Locate a
  // literal range in a second, content-box layout at the textarea's origin.
  await read('window.area=()=>document.querySelector(".content-editor");area().focus();void 0');
  async function boxes(literal,last=false) {
    return read('('+function(literal,last){
      const a=area(),css=getComputedStyle(a),rect=a.getBoundingClientRect();
      const p=document.createElement('div');
      const left=parseFloat(css.paddingLeft), top=parseFloat(css.paddingTop);
      Object.assign(p.style,{position:'fixed',visibility:'hidden',whiteSpace:'pre-wrap',overflowWrap:'break-word',
        width:(a.clientWidth-left-parseFloat(css.paddingRight))+'px',tabSize:css.tabSize,font:css.font,
        left:(rect.left+a.clientLeft+left-a.scrollLeft)+'px',top:(rect.top+a.clientTop+top-a.scrollTop)+'px'});
      p.textContent=a.value;
      document.body.append(p);
      const start=last?a.value.lastIndexOf(literal):a.value.indexOf(literal);
      const range=document.createRange();
      range.setStart(p.firstChild,start);
      range.setEnd(p.firstChild,start+literal.length);
      const result=Array.from(range.getClientRects(),r=>({x:Math.floor(r.x+r.width/2),y:Math.floor(r.y+r.height/2),
        left:Math.ceil(r.left),right:Math.floor(r.right)}));
      p.remove();
      return result;
    }.toString()+')('+JSON.stringify(literal)+','+last+')');
  }
  function point({x,y}){return {x,y};}
  const first = async literal=>point((await boxes(literal))[0]);
  assert.equal((await state())[0],source);
  const initialUrl=wc.getURL();
  const old=sql();
  const p=await first(one), q=await first(two);
  const style=()=>read("['color','font','textDecoration','backgroundColor'].map(k=>getComputedStyle(area())[k])");
  const plain=await style();
  move(p,[]);
  await cursor(false);
  ctrl(true);
  await cursor(true);
  assert.deepEqual(await style(),plain);
  await capture('clair');
  ctrl(false);
  await cursor(false);
  await read("area().setSelectionRange(2,12,'backward')");
  const before=await state();
  ctrl(true);
  await open(p,one);
  await open(q,encoded);
  const wrapped=await boxes(long);
  assert.ok(wrapped.length>=3);
  for(const box of wrapped) await open(point(box),long);
  assert.deepEqual(await state(),before);
  assert.deepEqual(sql(),old);
  const count=calls.length;
  console.log('Adresses et fragments OK');
  const wrong=[await first('Puis'),await first('ftp://www.example.org'),{x:wrapped[0].left-15,y:wrapped[0].y},
    {x:wrapped.at(-1).right+15,y:wrapped.at(-1).y},{x:Math.ceil(await read('area().getBoundingClientRect().left'))+4,y:p.y}];
  for(const blank of wrong) {
    move(blank);
    await cursor(false);
    click(blank);
  }
  move(p);
  mouse('mouseDown',p);
  await sync();
  assert.equal(calls.length,count);
  move(q,['control','leftButton']);
  mouse('mouseUp',q);
  mouse('mouseDown',p);
  move({x:p.x+20,y:p.y},['control','leftButton']);
  mouse('mouseUp',p);
  mouse('mouseDown',p);
  ctrl(false);
  mouse('mouseUp',p,[]);
  click(p,['control','shift']);
  console.log('Annulations OK');
  click(p,['control'],1,'right');
  key('Escape');
  move(p,[]);
  click(p,[]);
  await sync();
  const caret=await state();
  assert.ok(caret[1]>source.indexOf(one) && caret[1]<source.indexOf(one)+one.length && caret[1]===caret[2]);
  click(p,[],2);
  await sync();
  assert.ok(await read('area().selectionEnd>area().selectionStart'));
  await read('area().setSelectionRange(0,0)');
  mouse('mouseDown',p,[]);
  move(q,['leftButton']);
  mouse('mouseUp',q,[]);
  await sync();
  assert.ok(await read('area().selectionEnd-area().selectionStart>10'));
  assert.equal(calls.length,count);
  console.log('Clics, sélection native, gestes abandonnés et fragments OK',wrapped.length);
  move(p);
  await cursor(true);
  await read('area().scrollTop=area().scrollHeight;void 0');
  await cursor(false);
  const bottom=point((await boxes(one,true))[0]);
  const scrolled=await state();
  await open(bottom,one);
  assert.deepEqual(await state(),scrolled);
  key('Up',['control']);
  await wait('area().scrollTop<'+scrolled[4]);
  key('G',['control','shift']);
  await wait("!!document.querySelector('.go-to-line input')");
  const prior=calls.length;
  move(p);
  await cursor(false);
  await wc.insertText('2');
  key('Return');
  await wait('area().selectionStart===16');
  key('F',['control','shift']);
  await wait("document.activeElement.matches('.toolbar-search input')");
  await wc.insertText('voyage');
  await wait('area().selectionEnd-area().selectionStart===6');
  key('Escape');
  await wait("document.activeElement===area()");
  assert.equal(calls.length,prior);
  key('L',['control','shift']);
  await wait("!!document.querySelector('.line-gutter')");
  win.setSize(1120,760);
  await sync();
  await read('area().scrollTop=0;void 0');
  Menu.getApplicationMenu().getMenuItemById('theme-dark').click();
  await wait("document.documentElement.dataset.theme==='dark'");
  const newPoint=await first(one);
  const gutter=await read("Math.round(document.querySelector('.line-gutter').getBoundingClientRect().left+8)");
  move({x:gutter,y:newPoint.y});
  click({x:gutter,y:newPoint.y});
  await cursor(false);
  await sync();
  assert.equal(calls.length,prior);
  await open(newPoint,one);
  await capture('sombre');
  const current=await state();
  win.blur();
  await cursor(false);
  win.focus();
  await until(()=>win.isFocused(),'retour de focus');
  assert.deepEqual(await state(),current);
  assert.deepEqual(sql(),old);
  assert.equal(wc.getURL(),initialUrl);

  // The actual preload and main handler are called, including by a foreign window.
  const refusedCount=calls.length;
  for(const address of [...refused,'www.example.org',null,{},'https://example.org/\nSECRET']) {
    assert.equal(await read('window.textotheque.openWebUrl('+JSON.stringify(address)+')'),false);
  }
  const foreign=new BrowserWindow({show:false,webPreferences:{preload:path.join(__dirname,'../dist-electron/preload.cjs'),contextIsolation:true,nodeIntegration:false}});
  try {
    await foreign.loadURL('data:text/html,<p>Fixture</p>');
    assert.equal(await foreign.webContents.executeJavaScript('window.textotheque.openWebUrl('+JSON.stringify(one)+')'),false);
  } finally {foreign.destroy();}
  assert.equal(calls.length,refusedCount);
  assert.equal((await events())[0].code,'WEB_REFUSED');

  await read("document.querySelector('.todo-toolbar-button').click()");
  await wait("area()?.dataset.documentId==='2' && document.activeElement===area()");
  await cursor(false);
  const line='Brouillon '+one;
  await wc.insertText(line);
  await wait("!!document.querySelector('.title-dirty-marker')");
  await read("area().setSelectionRange(1,7,'backward')");
  const draft=await state(), beforeOpen=sql();
  const draftPoint=await first(one);
  rejectNext();
  await open(draftPoint,one);
  await wait("!!document.querySelector('.web-open-error')");
  assert.equal((await events())[0].code,'WEB_FAILED');
  assert.deepEqual(await state(),draft);
  assert.deepEqual(sql(),beforeOpen);
  await open(draftPoint,one);
  assert.deepEqual(await state(),draft);
  await wait("!document.querySelector('.title-dirty-marker')");
  assert.equal(sql()[1].content,line);
  assert.equal(sql()[1].last_opened_at,beforeOpen[1].last_opened_at);
  assert.deepEqual(sql()[0],old[0]);
  key('Z',['control']);
  await wait("area().value===''");
  const log=await events();
  assert.ok(log.some(e=>e.code==='WEB_ACCEPTED' && e.result==='success'));
  assert.doesNotMatch(JSON.stringify(log),/example|SECRET|https?:|Brouillon|sqlite|chemin/i);
  for(const id of new Set(log.map(e=>e.operation))) {
    assert.equal(log.filter(e=>e.operation===id && e.result!=='unknown').length,1);
  }
  console.log('IPC, rejet, diagnostic, retour focus simulé, autosave, annulation et navigation OK');

  key('L',['control','shift']);
  await wait("!document.querySelector('.line-gutter')");
  // Preview remains local. Do not copy or send anything.
  Menu.getApplicationMenu().items.find(item=>item.label==='Outils').submenu.items.find(item=>item.label==='Diagnostic…').click();
  await wait("!!document.querySelector('.diagnostic-path code')?.textContent");
  await read("document.querySelector('.diagnostic .primary-button').click()");
  await wait("document.querySelector('.diagnostic textarea[readonly]')?.value.includes('WEB_FAILED')");
  assert.equal(await read("/example|SECRET|https?:|Brouillon|chemin/i.test(document.querySelector('.diagnostic textarea[readonly]').value)"),false);
  key('Escape');
  await wait("!document.querySelector('.diagnostic')");
  key('S',['control']);
  await wait("!document.querySelector('.title-dirty-marker')");
  for (const [index,role] of ['reminder','wish','ideas','todo_now'].entries()) {
    await read("document.querySelector('.special-arrow').click()");
    await wait("!!document.querySelector('.special-menu')");
    await read("document.querySelector('.special-menu [data-role="+role+"]').click()");
    await wait("area()?.dataset.documentId==='"+(3+index)+"' && document.activeElement===area()");
    await wc.insertText(two);
    await open(await first(two),encoded);
    await read('area().setSelectionRange(0,3)');
    await wc.insertText('ftp');
    const invalid=await first('ftp.example.org');
    move(invalid);
    await cursor(false);
    const previous=calls.length;
    click(invalid);
    await sync();
    assert.equal(calls.length,previous);
    key('S',['control']);
    await wait("!document.querySelector('.title-dirty-marker')");
    assert.equal(sql()[index+2].content,'ftp.example.org/été');
  }
  console.log('Aperçu expurgé, cinq rôles et URL modifiées OK');
  // Long draft: verify a single layout survives repeated Ctrl-hover events.
  console.log('Préparation du texte long');
  const hot=await read(`(()=>{
    const a=area();
    const text='Texte '+${JSON.stringify(one)}+'\\n'+'Longue ligne de test.\\n'.repeat(10000);
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(a,text);
    a.dispatchEvent(new Event('input',{bubbles:true}));
    a.scrollTop=0;
    const rect=a.getBoundingClientRect();
    return {x:Math.round(rect.left+125),y:Math.round(rect.top+32)};
  })()`);
  await sync();
  console.log('Mesure du survol');
  const elapsed=await read('('+function({x,y}){
    const t=performance.now();
    const seen=new Set();
    for(let i=0;i<100;i++){
      area().dispatchEvent(new MouseEvent('mousemove',{ctrlKey:true,clientX:x+i%3,clientY:y}));
      seen.add(Array.from(document.body.children).find(e=>e.style.visibility==='hidden' && e.firstChild?.length>200000));
    }
    return [seen.size,seen.has(undefined),Math.round(performance.now()-t)];
  }.toString()+')('+JSON.stringify(hot)+')');
  assert.deepEqual(elapsed.slice(0,2),[1,false]);
  console.log('10 001 lignes, 100 mouvements, un miroir, durée en ms',elapsed[2]);
  key('S',['control']);
  await wait("!document.querySelector('.title-dirty-marker')");
  assert.equal(wc.getURL(),initialUrl);
}

async function fixture() {
  const {app,shell}=require('electron');
  app.setPath('appData',path.dirname(file));
  const calls=[];
  let reject=false;
  const intercept=async destination=>{
    calls.push(destination);
    if(reject){reject=false;throw Error('SECRET '+destination);}
  };
  shell.openExternal=intercept;
  assert.equal(shell.openExternal,intercept);
  const {createTextothequeDatabase}=await import('../dist-electron/database.js');
  const seed=createTextothequeDatabase(file);
  try {
    const doc=seed.createDocument();
    seed.updateDocument(doc.id,{title:'Carnet de voyage',content:source,notes:'',favorite:false,status:'active',folder_id:null});
  } finally {seed.close();}
  app.once('browser-window-created',(_,win)=>{
    win.webContents.once('did-finish-load',async()=>{
      const db=new (require('better-sqlite3'))(file,{readonly:true});
      try {
        await check(win,db,calls,()=>{reject=true;});
        db.close();
        win.close();
      } catch(error) {
        db.close();
        console.error('Échec du contrôle',error.stack.split('\n').filter(l=>l.trim().startsWith('at ')).slice(0,3));
        app.exit(1);
      }
    });
  });
  await import('../dist-electron/main.js');
}

async function run(){
  await syntax();
  const server=await (await import('vite')).preview({preview:{port:5173,strictPort:true}});
  const root=createTestTempDirectory('web-links');
  try {
    const child=spawn(require('electron'),[__filename,'--fixture','--user-data-dir='+root,...process.argv.slice(2)],{
      stdio:'inherit',timeout:55000,env:{...process.env,TEXTOTHEQUE_DB_PATH:path.join(root,'fixture.sqlite'),
        TEXTOTHEQUE_LIBRARY_HISTORY_PATH:path.join(root,'history.json')},
    });
    const [code]=await once(child,'close');
    assert.equal(code,0);
  } finally {await server.close();removeTestTempDirectory(root);}
}
(process.argv.includes('--fixture')?fixture():run()).catch(error=>{console.error(error);process.exitCode=1;});
