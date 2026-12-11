'use strict'
// Shared owner interface. Cloud credentials are never accepted from links.
;(async()=>{
 const cloud=document.documentElement.dataset.cloud==='yes'
 const slot='nail-muse.owner',fragment=new URLSearchParams(location.hash.slice(1)),secret=fragment.get('owner')
 if(secret&&!cloud){history.replaceState(null,'',location.pathname);sessionStorage.setItem(slot,secret)}
 let token=sessionStorage.getItem(slot),locked=false,queue=[]
 function exit(){sessionStorage.removeItem(slot);document.body.replaceChildren();history.replaceState(null,'','/');location.reload()}
 async function api(path,body){
  const res=await fetch((cloud?'/api/gateway?op=owner/':'/api/v1/')+path,{method:body?(path==='owner'?'PUT':'POST'):'GET',cache:'no-store',redirect:'error',
   headers:{Authorization:'Bearer '+token,...(body?{'Content-Type':'application/json'}:{})},body:body&&JSON.stringify(body),signal:AbortSignal.timeout(12000)})
  const data=await res.json()
  if(res.status===401){
   sessionStorage.removeItem(slot)
   if(queue.length)lock();else if(cloud||window.MuseOwner)exit()
  }
  if(!res.ok)throw Object.assign(Error(data.error||'服务暂不可用'),{status:res.status})
  return data
 }
 const refs=new Map(),loaded=new Map()
 async function transform(v,encode){
  if(Array.isArray(v)){const out=[];for(const x of v)out.push(await transform(x,encode));return out}
  if(v&&typeof v==='object'){
   const out=Object.create(null)
   for(const [k,x] of Object.entries(v))out[k]=await transform(x,encode)
   return out
  }
  if(typeof v!=='string')return v
  if(encode&&v.startsWith('data:image/jpeg;base64,')){
   if(!refs.has(v))refs.set(v,(await api('upload',{image:v})).ref)
   return refs.get(v)
  }
  if(!encode&&/^muse-jpeg:[a-f0-9]{64}$/.test(v)){
   if(!loaded.has(v))loaded.set(v,(await api('photo',{ref:v})).image)
   const image=loaded.get(v);refs.set(image,v);return image
  }
  return v
 }
 function delta(old,next){
  const changes=Object.fromEntries(Object.entries(next).filter(([k,v])=>JSON.stringify(old[k])!==JSON.stringify(v)))
  return changes
 }
 const raw=await api('owner')
 if(cloud&&raw.previousKey)raw.previous=(await api('previous')).previous
 if(cloud){
  const keys=[...new Set(JSON.stringify(raw).match(/muse-jpeg:[a-f0-9]{64}/g)||[])]
  if(keys.length)document.querySelector('main').textContent='正在打开私人档案…'
  const fetchNext=async()=>{while(keys.length)await transform(keys.pop(),false)}
  await Promise.all(Array.from({length:Math.min(4,keys.length)},fetchNext))
 }
 const doc=cloud?await transform(raw,false):raw
 let committed=doc.state
 const key='nail-muse.v1.'+doc.profile,prev='nail-muse.previous.v1.'+doc.profile
 const cache=new Map([[key,JSON.stringify(doc.state)]])
 if(doc.previous)cache.set(prev,JSON.stringify(doc.previous))
 const bar=document.createElement('div');bar.className='syncBar';bar.setAttribute('role','status')
 document.querySelector('header').after(bar)
 const note=(s,retry=false,refresh=false)=>{
  bar.hidden=!s;bar.textContent=s
  const add=(label,fn)=>{const b=document.createElement('button');b.className='link';b.textContent=label;b.onclick=fn;bar.append('　',b)}
  if(retry){add('导出本页',()=>document.dispatchEvent(new Event('muse-backup')));add('重试同步',flush)}
  if(refresh)add('刷新查看',()=>location.reload())
 }
 let revision=doc.revision,busy=false,failed=false
 const ready=()=>note('')
 function discard(){
  if(!confirm('放弃本页尚未同步的修改并清除此页登录？离线时服务器上的凭证会保留到过期，可改密撤销。'))return
  queue.length=0;exit()
 }
 function lock(){
  if(locked)return
  locked=true
  document.querySelector('dialog[open]')?.close()
  const content=document.createDocumentFragment()
  while(document.body.firstChild)content.append(document.body.firstChild)
  const gate=document.createElement('section')
  gate.className='invitation'
  gate.innerHTML='<h1>Locked</h1><p>登录已失效。未同步内容暂留本页。</p><form><label>'+(cloud?'主人密码':'同一服务地址的新主人链接')+'<input type="password" required></label><button class="oval">重新验证</button></form><button class="link">放弃更改并退出</button><p role="alert"></p>'
  const title=document.title;document.body.append(gate);document.title='Nail Muse'
  gate.querySelector('.link').onclick=discard
  gate.querySelector('form').onsubmit=async e=>{
   e.preventDefault()
   const input=gate.querySelector('input'),value=input.value;input.value=''
   try{
    if(cloud){
     const r=await fetch('/api/gateway?op=owner/login',{method:'POST',redirect:'error',headers:{'Content-Type':'application/json'},body:JSON.stringify({password:value})})
     if(!r.ok)throw Error()
     token=(await r.json()).token
    }else{
     const url=new URL(value);if(url.origin!==location.origin)throw Error()
     token=new URLSearchParams(url.hash.slice(1)).get('owner')
    }
    if((await api('owner')).profile!==doc.profile)throw Error()
    sessionStorage.setItem(slot,token);locked=false;document.body.replaceChildren(content);document.title=title
    await flush()
   }catch{gate.querySelector('[role=alert]').textContent='验证失败，请核对账号、服务和连接。'}
  }
 }
 async function flush(){
  if(locked||busy||!queue.length)return
  busy=true;failed=false;cloud?note('正在同步，请稍候再关闭页面。'):ready()
  try{
   while(queue.length){
    const item=queue[0]
    // A response can be lost after SQLite commits. Never replay it over newer work.
    if(item.sent){
     const latest=await api('owner')
     if(latest.revision===revision+1&&latest.state.book.rev===item.state.book.rev){
      revision=latest.revision;committed=item.state;queue.shift();continue
     }
    }
    item.sent=true
    const payload={profile:doc.profile,base:revision,restore:item.restore}
    if(cloud&&!item.restore){
     const changes=delta(committed,item.state)
     changes.book=delta(committed.book,item.state.book)
     payload.changes=await transform(changes,true)
    }else payload.state=cloud?await transform(item.state,true):item.state
    const result=await api('owner',payload)
    committed=item.state
    revision=result.revision;queue.shift()
   }
   ready()
  }catch(e){
   failed=true
   if(e.status===409){
    note('另一处已有更新，本页更改未同步。先导出本页，确认文件已保存，再刷新对照。请让 Agent 合并差异，避免整份覆盖。',true,true)
   }else note('本页有未同步更改。请保持本页打开，恢复连接后重试。关闭前请先导出备份。'+(e.status&&e.status!==401?' '+e.message:''),true)
  }finally{busy=false}
 }
 addEventListener('beforeunload',e=>{if(queue.length){e.preventDefault();e.returnValue=true}})
 async function poll(){
  if(document.hidden||locked||busy)return
  try{
   const current=await api('revision')
   if(busy||queue.length)return
   if(current.revision!==revision)note('有新的内容，刷新后再继续。',false,true)
   else ready()
  }catch{if(!busy&&!queue.length)note(cloud?'云端暂未连接，请检查网络。':'本机服务暂未连接。请保持服务运行。')}
 }
 // A disconnected tab owns the only pending copy. Retry in place on reconnect.
 addEventListener('online',()=>{if(!locked&&queue.length&&failed)flush();else poll()})
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)poll()})
 ready();setInterval(poll,cloud?15000:4500);addEventListener('focus',poll)
 addEventListener('pagehide',()=>{document.body.style.visibility='hidden'})
 addEventListener('pageshow',async e=>{
  if(!e.persisted)return
  if(locked){document.body.style.visibility='';return}
  try{await api('revision');document.body.style.visibility=''}
  catch{if(!queue.length)exit();else{document.body.style.visibility='';note('连接已失效，请导出未同步内容并关闭本页。',true)}}
 })
 window.MuseOwner={async logout(){
  if(busy)return note('正在提交，请稍候再退出。')
  if(queue.length){
   note('还有未同步更改。可导出、重试或放弃。',true)
   const b=document.createElement('button');b.className='link';b.textContent='放弃更改并退出'
   b.onclick=async()=>{if(!confirm('放弃未同步修改并退出？'))return;try{await api('logout',{});queue.length=0;exit()}catch{if(!locked)discard()}}
   bar.append('　',b);return
  }
  if(!confirm(cloud?'退出当前会话？':'退出会使本次启动的所有主人链接失效。请先确认其他窗口已同步。再次进入需重启服务。'))return
  try{await api('logout',{});exit()}catch{discard()}
 },id:doc.profile,site:doc.site,store:{
  getItem:k=>cache.get(k)??null,setItem:(k,v)=>cache.set(k,v),removeItem:k=>cache.delete(k)
 },enqueue(raw,restore){
  queue.push({state:JSON.parse(raw),restore})
  if(!failed)flush()
 },pending:()=>queue.length>0}
 window.dressEdition(doc.site)
 for(const file of ['journal.js','app.js'])await new Promise((resolve,reject)=>{
  const s=document.createElement('script');s.src=file;s.onload=resolve;s.onerror=reject;document.head.append(s)
 })
})().catch(()=>{
 if(document.documentElement.dataset.cloud)return document.querySelector('main').textContent='云端暂时无法打开，请刷新重试。'
 document.querySelector('main').textContent='请用本次启动服务时生成的私人链接打开。若服务已关闭，请让自己的 Agent 重新启动。'
})
