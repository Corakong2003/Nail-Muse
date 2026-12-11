'use strict'
;(async()=>{
 const cloud=document.documentElement.dataset.cloud==='yes'
 const key='nail-muse.visit',main=document.querySelector('main')
 const request=async(path,body)=>{
  const token=sessionStorage.getItem(key)
  const r=await fetch((cloud?'/api/gateway?op=guest/':'/api/v1/')+path,{method:body?'POST':'GET',redirect:'error',cache:'no-store',
   headers:{...(token?{Authorization:'Bearer '+token}:{}),...(body?{'Content-Type':'application/json'}:{})},
   body:body&&JSON.stringify(body),signal:AbortSignal.timeout(8000)})
  if(r.status>=500)throw Error('offline')
  return [r.status,await r.json()]
 }
 function reopen(){history.replaceState(null,'',cloud?'/visit.html':'/');location.reload()}
 function reset(){sessionStorage.removeItem(key);document.body.replaceChildren();reopen()}
 function gate(title,content){
  main.innerHTML='<section class="invitation"><small>✧　 NAIL MUSE　 ✧</small><h1>'+title+'</h1>'+content+'</section>'
 }
 if(cloud&&sessionStorage.getItem('nail-muse.owner')){
  return gate('Private','<p>当前标签页仍有主人权限。请先退出主人访问，或让访客用独立浏览器打开选集。</p><a href="/">返回主人页面</a>')
 }
 const [code,data]=await request('visit')
 if(code!==200){
  sessionStorage.removeItem(key)
  // A visitor may already have the invitation open when access changes.
  const refreshGate=async()=>{
   if(document.hidden)return
   try{const [status]=await request('access');if(status!==code)reopen()}catch{}
  }
  setInterval(refreshGate,cloud?15000:3000);addEventListener('pageshow',refreshGate)
  if(code!==401)return gate('Private','<p>主人暂未开放这本美甲集。</p><a href="">重新查看</a>')
  for(const k of ['paper','ink','accent'])if(data.theme?.[k])document.documentElement.style.setProperty('--'+k,data.theme[k])
  gate('An Invitation','<form><label>请输入访客密码<input required type="password" autocomplete="current-password" maxlength="128"></label><button class="oval">翻开美甲集　→</button><p role="alert"></p></form>')
  const f=main.querySelector('form'),b=f.querySelector('button'),i=f.querySelector('input'),msg=f.querySelector('p')
  f.onsubmit=async e=>{
   e.preventDefault();b.disabled=true;msg.textContent=''
   try{
    const [status,v]=await request('login',{password:i.value})
    if(status===200&&v.token){sessionStorage.setItem(key,v.token);reopen();return}
    msg.textContent=status===429?'尝试次数较多，请稍后再试。':status===401?'密码不匹配，请再试一次。':'访问方式已变化，请刷新。'
   }catch{msg.textContent='暂时无法连接，请重试。'}
   finally{i.value='';i.focus();b.disabled=false}
  }
  return
 }
 const {edition:e,epoch,mode}=data
 if(mode==='public')sessionStorage.removeItem(key)
 window.dressEdition(e.site)
 const p=window.NailProfile,m=new Map()
 Object.assign(p,{id:'visit-'+epoch,name:e.alias,demo:false,seed:{},motto:e.site.motto||'',note:'',evidence:[],issue:e.looks,
  looks:e.looks.map(id=>({...p.looks.find(l=>l.id===id),why:''}))})
 for(const look of p.looks)if(e.recipes?.[look.id]){
  look.recipe=e.recipes[look.id].map(([hex,...rest])=>{
   let i=p.palette.findIndex(x=>x[1]===hex)
   if(i<0)i=p.palette.push([hex,hex,'选集配色'])-1
   return [i,...rest]
  })
 }
 if(!e.site.media.cover&&!e.site.coverLook)window.NailTheme.cover=(p.looks.find(l=>!l.plate)||p.looks[0]).photo
 if(!e.site.media.journal&&!e.site.journalLook)window.NailTheme.journal=p.looks.at(-1).photo
 window.MuseGuest={taste:e.taste,store:{getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)},
  logout:mode==='password'?async()=>{await request('logout',{});reset()}:null}
 let checking=false
 async function check(){
  if(checking||(cloud&&document.hidden))return
  checking=true
  try{
   const [status,v]=await request('access')
   if(status!==200||v.epoch!==epoch)return reset()
   if(!document.hidden)document.body.style.visibility=''
  }catch{document.body.replaceChildren();reopen()}
  finally{checking=false}
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)document.body.style.visibility='hidden';else check()})
 addEventListener('pagehide',()=>document.body.style.visibility='hidden')
 addEventListener('pageshow',check);addEventListener('focus',check);setInterval(check,cloud?15000:3000)
 for(const src of ['journal.js','app.js'])await new Promise((resolve,reject)=>{
  const s=document.createElement('script');s.src=src;s.onload=resolve;s.onerror=reject;document.head.append(s)
 })
})().catch(()=>{document.body.innerHTML='<main class="invitation"><p>暂时无法打开美甲集。</p><a href="">重新连接</a></main>'})
