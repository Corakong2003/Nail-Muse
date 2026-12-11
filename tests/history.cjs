// Isolated browser contexts. Only the bundled fictional profile is changed in memory.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs')
const url=(process.argv[2]||'http://127.0.0.1:8850/')+'?space=demo'
;(async()=>{
 const browser=await chromium.launch(process.env.CHROME?{channel:'chrome'}:{})
 try{
 const ctx=await browser.newContext({viewport:{width:390,height:850}}),p=await ctx.newPage(),errors=[]
 p.setDefaultTimeout(4000);p.on('pageerror',e=>errors.push(e.message))
 let extra=''
 await p.route('**/profiles/mira.js',async r=>{const response=await r.fetch();await r.fulfill({response,body:await response.text()+'\nNailProfile.seed={};'+extra})})
 const k='nail-muse.v1.mira-demo-v1',raw=()=>p.evaluate(k=>localStorage.getItem(k),k),read=async()=>JSON.parse(await raw())
 const a=id=>p.locator('[data-do="'+id+'"]').last().click(),go=async h=>{await p.goto(url+'#'+h);await p.reload();await p.waitForSelector('nav')},submit=()=>p.click('dialog [type=submit]')
 const imp=v=>p.setInputFiles('#import',{name:'test.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(v))})
 const download=async id=>{const wait=p.waitForEvent('download');await a(id);return fs.readFileSync(await (await wait).path(),'utf8')}
 await go('home');await a('rate:pine:want');await a('try:pine');await a('save');await submit()
 await go('taste');await a('correct');await p.fill('textarea','保留细边');await submit()
 await p.evaluate(()=>location.hash='maintenance');await a('backup');const backup=JSON.parse(await download('json'));assert.deepEqual(backup.state,await read())
 extra="NailProfile.looks=NailProfile.looks.filter(x=>x.id!=='pine');NailProfile.name='Renamed'"
 await go('home');await a('rate:rain:admire');assert.equal((await read()).saved.length,1);assert.equal((await read()).feedback.length,1)
 await go('archive');assert.match(await p.innerText('main'),/往期评价.*|款式编号/);assert.equal((await read()).ratings.pine,'want')
 await go('inspire');await a('tab:trends');await p.evaluate(()=>location.hash='maintenance');await a('backup');const before=await read()
 for(const bad of [{...backup,profile:'other'},{...backup,version:2},{...backup,state:{...before,ratings:[]}},{...backup,state:{...before,saved:[null]}}]){
  await imp(bad);await p.waitForFunction(()=>document.querySelector('#import').value==='');assert.equal(await p.locator('[data-do=recover]').count(),0);assert.deepEqual(await read(),before)
 }
 await imp(backup);await a('recover');assert.deepEqual(await read(),backup.state)
 await p.evaluate(()=>location.hash='maintenance');await a('backup');await a('previous');await a('recover');assert.deepEqual(await read(),before)
 extra='';await go('archive');assert.equal(await p.locator('[data-do="detail:pine"]').count(),1)
 console.log('Removed/reintroduced look, rename, old backup, invalid imports and restore undo passed')
 extra='Object.assign(NailProfile,{looks:[],issue:[],reports:[]})'
 await go('home');assert.match(await p.innerText('main'),/本期还没有/);await go('studio');await a('save');await submit();assert.equal((await read()).saved.length,2)
 await p.evaluate(k=>localStorage.clear(),k);await go('studio');await a('save');await submit();assert.equal((await read()).draft.tips.length,10)
 extra='window.NailProfile={version:1,alias:null}';await p.reload();assert.match(await p.innerText('main'),/网页档案/)
 extra='';await p.evaluate(k=>localStorage.setItem(k,'broken{'),k);await go('home');await a('rate:pine:want');assert.equal(await raw(),'broken{')
 await p.evaluate(()=>location.hash='maintenance');await a('backup');assert.equal(await download('raw'),'broken{');await imp(backup);await a('recover');assert.deepEqual(await read(),backup.state)
 await p.evaluate(()=>location.hash='maintenance');await a('backup');assert.equal(await download('previousFile'),'broken{')
 const q=await p.context().newPage();await q.goto(url+'#inspire');await q.click('[data-do="rate:rain:skip"]')
 await a('close');await a('rate:pine:skip');assert.equal((await read()).ratings.rain,'skip');assert.equal((await read()).ratings.pine,'want');assert.match(await p.innerText('#storageNotice'),/刷新/)
 await go('home');const stable=await raw();await p.evaluate(()=>location.hash='maintenance');await a('backup');await imp(backup)
 await p.evaluate(k=>{const set=Storage.prototype.setItem;Storage.prototype.setItem=function(key,v){if(key===k)throw Error('quota');return set.call(this,key,v)}},k)
 await a('recover');assert.equal(await raw(),stable);assert.equal(await p.evaluate(()=>localStorage.getItem('nail-muse.previous.v1.mira-demo-v1')),'broken{');assert.equal(await p.locator('dialog[open]').count(),1)
 assert.deepEqual(errors,[]);console.log('Empty issue, fresh draft, invalid config, damaged data, stale tab and write failure passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
