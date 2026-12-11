// End-to-end with a disposable SQLite owner and a simulated, explicitly approved Agent.
const fs=require('fs'),os=require('os'),path=require('path'),assert=require('node:assert/strict'),cp=require('child_process'),{chromium}=require('playwright')
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'nail-owner-')),db=path.join(dir,'owner.sqlite'),script=['server/muse.py','--db',db]
const cli=(args,input)=>JSON.parse(cp.execFileSync('python3',[...script,...args],{input:input&&JSON.stringify(input),encoding:'utf8',stdio:['pipe','pipe','pipe']}))
const delay=n=>new Promise(r=>setTimeout(r,n))
;(async()=>{
 const first=['init','examples/local/first.json']
 assert(cli(first).preview);assert(!fs.existsSync(db))
 const init=cli([...first,'--approve']);assert.equal(init.revision,1);assert.throws(()=>cli([...first,'--approve']))
 const server=cp.spawn('python3',[...script,'serve','--port','0'])
 server.stderr.pipe(process.stderr);let browser
 try{
 const link=JSON.parse(await new Promise((resolve,reject)=>{server.stdout.once('data',resolve);server.once('exit',reject)})).owner
 const url=new URL(link).origin,auth={Authorization:'Bearer '+link.split('owner=')[1]}
 assert.equal((await fetch(url+'/api/v1/owner')).status,401)
 assert.equal((await fetch(url+'/api/v1/owner',{headers:{...auth,Origin:'https://example.invalid'}})).status,403)
 for(const f of ['owner.sqlite','server/muse.py','.env','api/public','assets/other.jpg'])assert.equal((await fetch(url+'/'+f,{headers:auth})).status,404)
 browser=await chromium.launch(process.env.CHROME?{channel:'chrome'}:{})
 const p=await browser.newPage({viewport:{width:390,height:850},isMobile:true}),errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
 p.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(url+'/'))errors.push('external')})
 p.setDefaultTimeout(5500)
 const a=k=>p.locator('[data-do="'+k+'"]').first().click(),nav=k=>p.click('nav [href="#'+k+'"]'),submit=()=>p.click('dialog [type=submit]')
 const synced=()=>p.waitForFunction(()=>!window.MuseOwner.pending(),null,{timeout:6000})
 await p.goto(link);await p.waitForSelector('.spread');await p.waitForTimeout(500)
 assert(!p.url().includes('owner='));assert.match(await p.title(),/June.*Ink & Linen/)
 assert.equal(await p.innerText('.spread h2'),'Ink Margin')
 await p.evaluate(()=>document.querySelector('.lookPhoto img').decode())
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1))
 if(process.argv[2]){
  await p.screenshot({path:path.join(process.argv[2],'owner.jpg'),fullPage:true})
  const desk=await browser.newPage({viewport:{width:1440,height:960}})
  await desk.goto(link);await desk.waitForSelector('.spread');await desk.evaluate(()=>Promise.all([...document.images].map(i=>i.decode())));await desk.waitForTimeout(650)
  await desk.screenshot({path:path.join(process.argv[2],'desktop.jpg'),fullPage:true});await desk.close()
 }
 await a('try:ink-01');await a('save');await submit();await nav('home')
 await a('rate:ink-01:want');await a('reason:ink-01');await p.fill('textarea','想把蓝线换成银色');await submit();await synced()
 const doc=cli(['read','--since','1']);assert.equal(doc.state.saved.length,1);assert.equal(doc.state.saved[0].tips[3].p,2);assert.equal(doc.state.book.reasons[0].reason,'想把蓝线换成银色')
 assert(doc.events.some(e=>e.fields.includes('book.reasons')))
 const update={profile:doc.profile,base:doc.revision,changes:[{op:'add',id:'silver',scope:'unknown',text:'想试银色',evidence:'本期反馈'}],picks:[{id:'rain',why:'这次试银色',until:''}]}
 assert(cli(['update','-'],update).preview);assert.equal(cli(['status']).revision,doc.revision)
 assert.throws(()=>cli(['update','-','--approve'],{...update,profile:'other'}))
 const applied=cli(['update','-','--approve'],update);assert.throws(()=>cli(['update','-','--approve'],update))
 await p.waitForFunction(()=>document.querySelector('.syncBar').textContent.includes('刷新'),null,{timeout:10000})
 await a('rate:ink-01:skip');await p.waitForFunction(()=>document.querySelector('.syncBar').textContent.includes('未同步'))
 assert.equal(cli(['status']).revision,applied.revision)
 await p.evaluate(()=>{window.onbeforeunload=null});p.on('dialog',d=>d.accept());await p.reload();await p.waitForSelector('.spread')
 assert.equal(await p.innerText('.spread h2'),'Silver Rain');await nav('taste');await p.waitForSelector('.journal');assert.match(await p.innerText('main'),/想试银色/);assert.match(await p.innerText('main'),/最近有什么变化/)
 assert.equal(await p.evaluate(()=>localStorage.length),0)
 // Force a disconnect and retry without dropping the edit.
 await p.route('**/api/v1/owner',r=>r.abort());await p.locator('.insight summary').first().click();await a('vote:silver:1')
 await p.waitForFunction(()=>document.querySelector('.syncBar').textContent.includes('未同步'))
 await p.unroute('**/api/v1/owner');await p.getByRole('button',{name:'重试同步'}).click();await synced()
 assert.equal(cli(['read']).state.book.notes.at(-1).status,'很像我')
 const backup=path.join(dir,'copy.json');cli(['backup',backup])
 const copy=path.join(dir,'new.sqlite')
 cp.execFileSync('python3',['server/muse.py','--db',copy,'migrate',backup,'--approve'])
 assert.equal(JSON.parse(cp.execFileSync('python3',['server/muse.py','--db',copy,'read'])).site.designs[0].id,'ink-01')
 const rev=cli(['status']).revision
 cli(['rollback',String(doc.revision),'--base',String(rev),'--approve'])
 assert.deepEqual(cli(['read']).state.book.notes,doc.state.book.notes)
 assert.deepEqual(errors,[])
 console.log('Owner setup, private access, custom recipe, feedback, review, conflict, retry, migration and rollback passed')
 }finally{server.kill();if(browser)await browser.close()}
})().catch(e=>{console.error(String(e.stack||e).slice(0,800));process.exitCode=1})
