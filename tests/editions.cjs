// Exercise a real generated shortcut twice, capturing the browser handoff privately.
const fs=require('fs'),os=require('os'),cp=require('child_process'),assert=require('assert/strict')
const {chromium}=require('playwright'),dir=fs.mkdtempSync(os.tmpdir()+'/muse-issue-'),db=dir+"/Lin's notes.sqlite"
const cli=(args,v)=>JSON.parse(cp.execFileSync('python3',['server/muse.py','--db',db,...args],{input:JSON.stringify(v),stdio:'pipe'}))
const read=()=>cli(['read'])
function update(v){let d=read();return cli(['update','-','--approve'],{profile:d.profile,base:d.revision,...v})}
let service,browser
async function start(file){
 const target=dir+'/link'
 fs.rmSync(target,{force:true})
 service=cp.spawn(file,[],{env:{...process.env,BROWSER:dir+'/capture'},stdio:'ignore'})
 for(let i=0;i<100&&!fs.existsSync(target);i++)await new Promise(r=>setTimeout(r,50))
 return fs.readFileSync(target,'utf8').trim()
}
async function run(){
 const plan=JSON.parse(fs.readFileSync('examples/local/iris.json')),old=plan.picks[0],fresh=plan.picks[1]
 plan.site.coverLook='current';plan.picks=[old]
 plan.changes.push({op:'add',id:'once',scope:'issue',text:'杏奶只试一次',evidence:'用户明确只试这一期',until:''})
 cli(['init','-','--approve'],plan)
 const file=cli(['launcher']).launcher
 assert.equal(cli(['launcher']).launcher,file)
 assert(!fs.readFileSync(file,'utf8').includes('#owner='))
 fs.writeFileSync(dir+'/capture','#!/bin/sh\nprintf "%s" "$1" > "'+dir+'/link"\n',{mode:0o700})
 const first=await start(file)
 browser=await chromium.launch({channel:'chrome'})
 let p=await browser.newPage();p.setDefaultTimeout(8000)
 await p.goto(first);await p.waitForSelector('.singleIntro')
 await p.click('nav a[href="#taste"]');await p.waitForSelector('text=仅本期')
 await p.click('[data-do=correct]');await p.fill('dialog textarea','重启后仍保留');await p.click('dialog [type=submit]')
 await p.waitForFunction(()=>!MuseOwner.pending());assert.equal(read().state.feedback.length,1)
 await p.close();service.kill()
 update({picks:[old]});assert(!read().state.book.notes.at(-1).ended)
 assert.throws(()=>update({newIssue:true}))
 assert.throws(()=>update({changes:[{...plan.changes.at(-1),id:'bad',until:'2030-01-01'}]}))
 update({newIssue:true,picks:[fresh]})
 const d=read();assert(d.state.book.notes.at(-1).ended);assert(!d.state.book.history.at(-1).notes.at(-1).ended)
 assert.equal(d.state.feedback.length,1)
 assert(d.state.book.notes.some(n=>n.scope==='lasting'&&!n.ended))
 const second=await start(file),token=u=>new URLSearchParams(new URL(u).hash.slice(1)).get('owner')
 assert(token(first)!==token(second))
 for(const width of [1440,390]){
  p=await browser.newPage({viewport:{width,height:900}});p.setDefaultTimeout(8000)
  assert.equal((await p.request.get(new URL('/api/v1/owner',second).href,{headers:{Authorization:'Bearer '+token(first)}})).status(),401)
  await p.goto(second);await p.waitForSelector('.singleIntro')
  assert.equal(await p.locator('.spread .pager').count(),0)
  assert.equal(await p.locator('.spread .lookPhoto img').count(),1)
  await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(750)
  if(process.env.OUT)await p.screenshot({path:process.env.OUT+'/single-'+width+'.png',fullPage:true})
  await p.click('nav a[href="#taste"]');await p.waitForSelector('.taste');assert(!(await p.locator('.insight').allTextContents()).join('').includes('杏奶只试一次'))
  await p.click('nav a[href="#inspire"]')
  await p.waitForSelector('.lookGroup')
  const group=t=>p.locator('.lookGroup').filter({hasText:t})
  assert.equal(await group('本期推荐').locator('[data-do="detail:'+fresh.id+'"]').count(),1)
  assert.equal(await group('往期设计').locator('[data-do="detail:'+old.id+'"]').count(),1)
  assert(await group('通用灵感').count())
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  await p.evaluate(async()=>{
   for(const img of document.querySelectorAll('.lookGroup img')){
    img.loading='eager';await img.decode()
   }
   await document.fonts.ready
  })
  if(process.env.OUT)await p.screenshot({path:process.env.OUT+'/groups-'+width+'.png',fullPage:true,animations:'disabled'})
  if(width===390){
   await p.click('[data-do="rate:'+fresh.id+':admire"]')
   await group('只欣赏与暂停推荐').waitFor()
   assert.equal(await group('只欣赏与暂停推荐').locator('[data-do="detail:'+fresh.id+'"]').count(),1)
   await p.waitForFunction(()=>!MuseOwner.pending())
  }
  await p.close()
 }
 console.log('Restart, key rotation, feedback, issue boundaries, grouped looks and single layout passed')
}
run().catch(e=>{console.error(e.stack.replace(/owner=[\w-]+/g,'owner=…'));process.exitCode=1}).finally(async()=>{service?.kill();await browser?.close();fs.rmSync(dir,{recursive:true,force:true})})
