// Run from extracted nail-muse with Playwright available. Only synthetic temporary databases.
const fs=require('fs'),cp=require('child_process'),os=require('os'),{chromium}=require('playwright')
const dir=fs.mkdtempSync(os.tmpdir()+'/personas-'),out=process.env.OUT||dir
let db,server,browser
const cli=(args,v)=>JSON.parse(cp.execFileSync('python3',['server/muse.py','--db',db,...args],{input:JSON.stringify(v),stdio:['pipe','pipe','pipe']}))
const click=(p,k)=>p.locator('[data-do="'+k+'"]').first().click()
const sync=p=>p.waitForFunction(()=>!MuseOwner.pending())
const shot=(p,k)=>p.screenshot({path:out+'/'+k+'.png',animations:'disabled',fullPage:true})
const nav=(p,k)=>p.click('nav a[href="#'+k+'"]')
const assert=require('node:assert/strict'),results={}
const log=(k,v)=>{results[k]=v;console.log(k,JSON.stringify(v))}
async function open(name,plan,width=390){
 if(server)server.kill()
 db=dir+'/'+name+'.sqlite';cli(['init','-','--approve'],plan)
 server=cp.spawn('python3',['server/muse.py','--db',db,'serve','--port','0'])
 const links=JSON.parse(await new Promise(ok=>server.stdout.once('data',ok)))
 const p=await browser.newPage({viewport:{width,height:850}});p.setDefaultTimeout(6000)
 p.on('pageerror',e=>log('JS',e.message))
 await p.clock.setFixedTime(new Date('2026-12-10T12:00:00'))
 await p.goto(links.owner);await p.waitForSelector('nav');return [p,links.visitor]
}
const read=()=>cli(['read'])
const update=v=>cli(['update','-','--approve'],{profile:read().profile,base:read().revision,...v})
const iris=()=>JSON.parse(fs.readFileSync('examples/local/iris.json'))
;(async()=>{
 browser=await chromium.launch({channel:'chrome'})
 const [n]=await open('novice',{name:'Noa',sources:[{id:'one',kind:'wish',text:'只知道喜欢银色弧线'}],picks:[{id:'rain',why:'先试一条银线',until:''}]},320)
 await shot(n,'novice');log('novice',await n.evaluate(()=>({brand:document.querySelector('.brand').textContent,cover:document.querySelector('main img').getAttribute('src'),recommended:document.querySelector('.spread h2').textContent,overflow:document.documentElement.scrollWidth-innerWidth})))
 await click(n,'rate:rain:admire');await sync(n);await n.reload();await n.waitForSelector('nav')
 log('after_admire',await n.innerText('#spread'));await nav(n,'inspire');await n.waitForSelector('.card em');log('catalogue',await n.locator('.card em').allTextContents())
 const plan=iris();plan.picks.forEach(x=>x.until='2026-12-31')
 plan.site.reports[0].date='2026-12-01'
 for(let i=0;i<120;i++)plan.sources.push({id:'ref'+i,kind:'saved',text:'只欣赏局部 '+i})
 const [p]=await open('collector',plan)
 log('sources',read().state.book.sources.length)
 await nav(p,'taste');await p.locator('.insight summary').last().click();await click(p,'vote:shape:3');await sync(p);await p.reload();await p.waitForSelector('.taste')
 log('rejected_shape',{status:read().state.book.notes.at(-1).status,stillVisible:(await p.innerText('main')).includes('我的甲型 · 短方圆'),voteCount:await p.locator('[data-do^="vote:shape:"]').count()})
 await shot(p,'rejected')
 await nav(p,'archive');await click(p,'shelf:wear');await click(p,'wear')
 await p.fill('[name=name]','茶金细边');await p.fill('[name=date]','2026-12-01');await p.selectOption('[name=look]','gilt');await p.selectOption('[name=repeat]','不再做');await p.check('[name=remind]');await p.click('dialog [type=submit]');await sync(p)
 await p.clock.setFixedTime(new Date('2026-12-13T12:00:00'))
 await nav(p,'home');await click(p,'followup:0:later');await sync(p)
 assert.equal(await p.locator('.checkin').count(),0)
 log('no_repeat_still_first',await p.innerText('.spread h2'))
 for(const [label,date] of [['month','2027-01-10'],['quarter','2027-03-10']]){
  await p.clock.setFixedTime(new Date(date+'T12:00:00'));await p.reload();await p.waitForSelector('#spread')
  log(label,{home:await p.innerText('#spread'),reminder:await p.locator('.checkin').count()})
  if(label==='quarter')await shot(p,'quarter')
  await nav(p,'inspire');await click(p,'tab:trends');log(label+'Reports',await p.locator('.report small').allTextContents());await nav(p,'home')
 }
 update({changes:[{op:'add',id:'ban',scope:'avoid',term:'金属色',text:'不要金属色',evidence:'用户说明'}],picks:[{id:'gilt',why:'金色',until:''}]})
 await p.reload();await nav(p,'taste');await p.locator('.insight summary').first().click();await click(p,'vote:ban:1');await sync(p);await nav(p,'home')
 log('synonymBan',await p.innerText('#spread'))
 update({changes:[{op:'edit',id:'ban',scope:'avoid',term:'金色',text:'不要金色',evidence:'用户说明'}]})
 await p.reload();await nav(p,'taste');await p.locator('.insight summary').first().click();await click(p,'vote:ban:1');await sync(p);await nav(p,'home')
 log('exactBan',await p.innerText('#spread'))
 update({changes:[{op:'add',id:'x',scope:'lasting',text:'喜欢绿色',evidence:'未给来源也可提交'},{op:'add',id:'y',scope:'lasting',text:'喜欢蓝色',evidence:'第二项'}]})
 await p.reload();await nav(p,'taste');log('olderVoteControls',await p.locator('[data-do^="vote:ban:"]').count())
 await click(p,'evidence');log('evidenceVoteControls',await p.locator('dialog [data-do^="vote:ban:"]').count());await click(p,'vote:ban:3');await sync(p)
 await click(p,'evidence');p.once('dialog',d=>d.accept());await click(p,'undoNotes');await sync(p)
 assert.equal(read().state.book.notes.find(x=>x.id==='ban').status,'很像我')
 assert.equal(read().state.wear.length,1)
 const [q,visitor]=await open('private',{name:'Lux',site:{title:'Neon',shape:2,paper:'#111111',ink:'#ffffff',accent:'#99ff22',layout:'editorial'},picks:[{id:'wine',why:'杏仁形',until:''}]},1440)
 const shape=p=>p.locator('.samples button').first().getAttribute('aria-label')
 const before=await shape(q)
 cli(['share','-','--approve'],{profile:read().profile,base:1,alias:'L',title:'Neon',mode:'public',looks:['wine']})
 const g=await browser.newPage();await g.goto(visitor);log('sharedSameLook',{owner:before,guest:await shape(g)})
 await q.goto(new URL(q.url()).origin+'/#maintenance');await click(q,'handoff');const [file]=await Promise.all([q.waitForEvent('download'),q.click('dialog [type=submit]')])
 const hand=JSON.parse(fs.readFileSync(await file.path()));log('handoffKeys',Object.keys(hand));log('catalogueKeys',Object.keys(hand.catalogue[0]))
 assert.equal(results.rejected_shape.stillVisible,false)
 assert.notEqual(results.no_repeat_still_first,'Gilt Edge')
 assert.equal(results.month.reminder+results.quarter.reminder,0)
 assert.match(results.quarterReports[0],/往期/)
 assert.doesNotMatch(results.synonymBan,/Gilt Edge/)
 assert(results.evidenceVoteControls>=4)
 assert.equal(results.sharedSameLook.owner,results.sharedSameLook.guest)
 assert.equal(hand.catalogue[0].recipe.length,10)
 assert(hand.site&&hand.maintenance&&!JSON.stringify(hand).includes('data:image'))
 assert.equal(results.novice.overflow,0)
 const perf=await browser.newPage({viewport:{width:390,height:850}})
 const cdp=await perf.context().newCDPSession(perf)
 await cdp.send('Network.enable')
 await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:100,downloadThroughput:200000,uploadThroughput:100000})
 // Open the same synthetic owner with a new session. Never log the link.
 const second=cp.spawn('python3',['server/muse.py','--db',db,'serve','--port','0'])
 try{
 const url=JSON.parse(await new Promise(ok=>second.stdout.once('data',ok))).owner
 for(let i=0;i<2;i++){
 const start=Date.now();if(i)await perf.reload();else await perf.goto(url);await perf.waitForSelector('.spread')
 await perf.evaluate(()=>Promise.all([...document.images].map(x=>x.decode())))
 log('simulatedNetwork',{run:i+1,wallMs:Date.now()-start,...await perf.evaluate(()=>({bytes:performance.getEntriesByType('resource').reduce((a,r)=>a+r.transferSize,0),external:performance.getEntriesByType('resource').filter(r=>r.name.startsWith('http')&&!r.name.startsWith(location.origin)).length}))})
 }
 }finally{second.kill()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{server?.kill();await browser?.close();fs.rmSync(dir,{recursive:true,force:true})})
