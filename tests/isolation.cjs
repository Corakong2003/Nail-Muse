// Swap trusted fixture files in an isolated test context. The served files remain untouched.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch(process.env.CHROME?{channel:'chrome'}:{})
 try{
 const p=await browser.newPage({viewport:{width:320,height:760},hasTouch:true,isMobile:true})
 const url=(process.argv[2]||'http://127.0.0.1:8850/')+'?space=demo'
 let second=false
 await p.route('**/profiles/mira.js',async r=>{const response=await r.fetch();await r.fulfill({response,body:await response.text()+(second?"\nObject.assign(NailProfile,{id:'second-test-only',name:'June',seed:{},note:'Second profile'});":"")})})
 await p.route('**/themes/cafe.js',async r=>{const response=await r.fetch();await r.fulfill({response,body:await response.text()+(second?"\nObject.assign(NailTheme,{title:'Studio',ink:'#103344',ritual:null});":"")})})
 await p.goto(url);await p.click('[data-do="rate:pine:want"]')
 await p.click('nav [href="#taste"]');await p.click('[data-do=correct]');await p.fill('textarea','isolated-note');await p.click('dialog [type=submit]')
 second=true;await p.reload();await p.waitForSelector('.note')
 assert.match(await p.title(),/June’s Studio/)
 assert.doesNotMatch(await p.innerText('body'),/isolated-note|Mira/)
 await p.click('nav [href="#archive"]');await p.waitForSelector('.archive');assert.equal(await p.locator('.card').count(),0)
 for(const k of ['home','taste','inspire','archive','studio']){
  await p.click('nav [href="#'+k+'"]');await p.waitForSelector('[aria-current][href="#'+k+'"]')
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),k)
 }
 second=false;await p.goto(url+'#taste');await p.reload();await p.waitForSelector('.note')
 assert.match(await p.innerText('.note'),/isolated-note/)
 await p.click('nav [href="#archive"]');await p.waitForSelector('.archive');assert.equal(await p.locator('.card').count(),2)
 console.log('Separate state, theme override, return to first profile and 320px layout passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
