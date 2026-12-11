// Verify the same fictional brief through the real owner service and the shareable example.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs'),os=require('os'),path=require('path'),cp=require('child_process')
const [url='http://127.0.0.1:8850/',out='/tmp/nail-editions']=process.argv.slice(2)
fs.mkdirSync(out,{recursive:true})
const db=path.join(fs.mkdtempSync(path.join(os.tmpdir(),'iris-')),'private.sqlite')
const args=['server/muse.py','--db',db],cli=(...a)=>JSON.parse(cp.execFileSync('python3',[...args,...a]))
;(async()=>{
 assert(cli('init','examples/local/iris.json').preview);assert(!fs.existsSync(db))
 cli('init','examples/local/iris.json','--approve')
 const srv=cp.spawn('python3',[...args,'serve','--port','0'])
 let browser
 try{
 const owner=JSON.parse(await new Promise((resolve,reject)=>{srv.stdout.once('data',resolve);srv.once('exit',()=>reject(Error('service failed')))})).owner
 browser=await chromium.launch(process.env.CHROME?{channel:'chrome'}:{})
 for(const [label,start] of [['mira',url+'#welcome'],['iris',url+'iris.html'],['owner',owner]]){
  for(const width of [1440,390]){
   const p=await browser.newPage({viewport:{width,height:900},isMobile:width===390,hasTouch:width===390}),errors=[]
   p.setDefaultTimeout(5000);p.on('pageerror',e=>errors.push(e.message))
   await p.goto(start);await p.waitForSelector('.spread')
   assert.equal(await p.innerText('.spread h2'),label==='mira'?'Pine Line':'Gilt Edge')
   for(const k of ['home','taste','inspire','studio','archive']){
    await p.click('nav [href="#'+k+'"]');await p.waitForSelector('nav [aria-current][href="#'+k+'"]')
    await p.evaluate(()=>Promise.all([...document.images].map(i=>{i.loading='eager';return i.decode()})))
    await p.waitForTimeout(420)
    const body=await p.innerText('body')
    assert.doesNotMatch(body,/创建我的|启动提示|我的空间|同步状态|已同步|数据与备份|导入|填写偏好|添加灵感|筹备中|主人设置|交接文件/)
    if(label!=='mira')assert.doesNotMatch(body,/Mira|咖啡|松针 · 聚会原款/)
    if(k==='taste'&&label!=='mira'){
     assert.match(body,/短方圆/);assert.match(body,/透茶棕/);assert.equal(await p.locator('.stick').count(),5)
    }
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),label+k+width)
    if(['home','taste'].includes(k))await p.screenshot({path:path.join(out,label+'-'+k+'-'+width+'.jpg'),fullPage:true})
   }
   if(label==='owner'){
    await p.click('nav [href="#taste"]');await p.click('.note [data-do=correct]');await p.fill('textarea','茶棕保留，金线再细一些');await p.click('dialog [type=submit]')
    await p.waitForFunction(()=>!window.MuseOwner.pending())
    assert.equal(cli('read').state.feedback.at(-1).text,'茶棕保留，金线再细一些')
   }
   assert.deepEqual(errors,[]);console.log(label,width,'passed');await p.context().close()
  }
 }
 }finally{srv.kill();if(browser)await browser.close()}
})().catch(e=>{console.error(e.message.slice(0,500));process.exitCode=1})
