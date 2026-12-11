// Optional browser smoke tests. Install Playwright separately or set NODE_PATH.
const pw=require('playwright'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path')
const [url='http://127.0.0.1:8850/',engine='chromium',dir='/tmp/muse-check']=process.argv.slice(2)
fs.mkdirSync(dir,{recursive:true})
;(async()=>{const browser=await pw[engine].launch(engine==='chromium'&&process.env.CHROME?{channel:'chrome'}:{});try{
 for(const width of [1440,390]){
 const p=await browser.newPage({viewport:{width,height:900},hasTouch:width===390,isMobile:width===390,reducedMotion:width===390?'reduce':'no-preference',acceptDownloads:true})
 p.setDefaultTimeout(4500)
 const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});p.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(url))errors.push('external request')})
 const c=s=>p.locator(s).first().click(),a=k=>c('[data-do="'+k+'"]'),nav=k=>c('nav [href="#'+k+'"]'),close=()=>a('close'),submit=()=>c('dialog [type=submit]')
 await p.goto(url+"?space=demo");await p.waitForSelector('.spread')
 for(const page of ['home','taste','studio','inspire','archive']){
 await nav(page);await p.waitForFunction(k=>document.title.startsWith(k),({home:'首页',taste:'我的审美',studio:'设计室',inspire:'灵感馆',archive:'我的收藏'})[page])
 await p.evaluate(()=>Promise.all([...document.images].map(im=>{im.loading='eager';return im.decode()})))
 await p.waitForTimeout(450)
 await p.screenshot({path:path.join(dir,page+width+'.jpg'),fullPage:true})
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),page+' overflow')
 }
 await nav('home');await a('ritual');await close();await a('look:1');await a('look:-1');await a('rate:pine:want');await a('try:pine')
 await a('lock');await a('select:1');await a('base:#681d24');await a('edit:p:4');await a('edit:f:2');await a('edit:s:2');await a('all')
 assert.match(await p.locator('[data-do="select:0"]').getAttribute('aria-label'),/已锁定.*松绿/)
 await a('undo');await a('redo');await a('copy');await a('paste:4');await a('compare');await a('pin')
 await a('save');await p.fill('input[name=name]','测试手稿');await submit()
 const download=async(k,n)=>{const d=p.waitForEvent('download',{timeout:8000});await a(k);await (await d).saveAs(path.join(dir,n))}
 await download('export','sheet'+width+'.png');assert(fs.statSync(path.join(dir,'sheet'+width+'.png')).size>20000)
 await nav('taste');await a('fan');await a('fan');await a('color:3');await close();await a('shape:1');await a('mirror');await close();await a('motif:1');await close()
 await a('correct');await p.fill('textarea','只喜欢平面细线');await submit();await p.reload();await p.waitForSelector('.note');assert.match(await p.locator('.note').innerText(),/只喜欢平面/)
 await a('evidence');await a('withdraw:0');await close()
 await nav('inspire');await p.fill('.search','琥珀');assert.equal(await p.locator('.card').count(),1);await a('detail:amber');await close();await a('tab:trends');assert.equal(await p.locator('.report').count(),2)
 await nav('archive');await a('shelf:want');await p.waitForSelector('[data-do="detail:pine"]');await a('shelf:saved');await a('wear:0');await p.fill('[name=date]','2026-04-22');await submit();await a('shelf:wear');await a('review:0');await p.fill('textarea','很舒服');await submit()
 await p.evaluate(()=>location.hash='maintenance');await a('backup');await download('json','backup'+width+'.json');await p.setInputFiles('#import',path.join(dir,'backup'+width+'.json'));await a('recover')
 await nav('archive');await a('shelf:saved');await a('restore:0');if(await p.locator('dialog[open]').count())await a('restoreAll:0')
 await p.waitForSelector('.board');assert.deepEqual(errors,[]);console.log(engine,width,'passed');await p.context().close()
 }
 }finally{await browser.close()}})().catch(e=>{console.error(e.message.slice(0,800));process.exitCode=1})
