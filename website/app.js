'use strict'
const owner=window.MuseOwner,guest=window.MuseGuest,store=()=>owner?.store||guest?.store||localStorage
const J=window.Journal,P=J.profile(),T=window.NailTheme,N=window.Nails,$=s=>document.querySelector(s),main=$('main'),dlg=$('dialog')
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
if(typeof P?.id!=='string'||!P.id.trim() || !Array.isArray(P.looks) || !Array.isArray(P.issue) || !(P.palette?.length>=2)){
 main.innerHTML='<section class="wrap"><h1>还需要一份网页档案</h1><p>请检查 profiles 配置、独立档案编号和至少两种底色。手册里的 profile.json 需要先转换成网页配置。</p><p>没有写入本机记录。请参阅 website/README.md。</p></section>'
}else start()
function start(){
const clone=x=>JSON.parse(JSON.stringify(x)),find=id=>P.looks.find(l=>l.id===id),key='nail-muse.v1.'+P.id
const pages={home:'首页',inspire:'灵感馆',studio:'设计室',taste:'我的审美',archive:'我的收藏'}
if(guest){delete pages.archive;if(!guest.taste)delete pages.taste}

const nail=([c,p=0,f=0,s=P.shape,a='#b28a39'])=>({c:P.palette[c][1],p,f,s,a,w:2,lock:false})
const set=l=>Array.from({length:10},(_,i)=>nail(l.recipe[i%l.recipe.length]))
let issue=[]
const brand=P.name+'’s '+T.title
const reports=(P.reports||[]).map(r=>({...r,ids:r.ids.filter(find)})).filter(r=>r.ids.length)
const first=P.issue.map(find).find(Boolean)||{cn:'我的第一副',recipe:[[1]]}
let state={ratings:{},wear:[],saved:[],feedback:[],...clone(P.seed||{}),draft:{name:first.cn,tips:set(first)}}
const rates={want:'♡ 想做',admire:'只欣赏',skip:'不太喜欢'},digits=['拇指','食指','中指','无名指','小指'],finger=i=>(i<5?'左':'右')+'手'+digits[i%5]
const previousKey='nail-muse.previous.v1.'+P.id
let original,damaged=false,warning=''
try{
 original=store().getItem(key)
 if(original!==null){
  const saved=parseState(original)
  if(saved)state=saved
  else{damaged=true;warning='原存档无法完整读取，已暂停写入。请先下载原始记录，再选择备份恢复。'}
 }
}catch{warning='无法读取浏览器存档。请在离开前导出本页记录。'}
if(J.id&&!state.book){
 damaged=true;warning='个人档案暂时无法读取。请从备份恢复。'
 state.book=J.blank('待恢复')
}
let page='',idx=0,sel=0,mirror=P.shape,expanded=true,tab='looks',shelf='want',query='',undo=[],redo=[],toastTimer,compare=null
const btn=(label,action,cls='',attr='')=>`<button type="button" class="${cls}" data-do="${esc(action)}" ${attr}>${label}</button>`
const pressed=v=>'aria-pressed="'+!!v+'"',nameOf=n=>[N.shapes[n.s],P.palette.find(c=>c[1]===n.c)?.[0]||n.c,N.patterns[n.p],N.finishes[n.f]].join(' · ')
const img=(src,alt,cls='',eager=false)=>`<img class="${cls}" src="${esc(src)}" alt="${esc(alt)}" ${eager?'fetchpriority="high"':'loading="lazy"'}>`
const link=(label,action)=>btn(label,action,'link')
const title=(tag,en,cn='')=>`<div class="heading"><small class="rule">${tag}</small><h1>${en}</h1>${cn?'<p>'+cn+'</p>':''}</div>`
const pager=(k,i,n,label)=>`<div class="pager" data-swipe="${k}">${btn('←',k+':-1','','aria-label="上一个"')}<span aria-live="polite">${label||String(i+1).padStart(2,'0')+'　/　'+String(n).padStart(2,'0')}</span>${btn('→',k+':1','','aria-label="下一个"')}</div>`
function say(msg){
 clearTimeout(toastTimer)
 document.querySelectorAll('output').forEach(el=>el.textContent='')
 if(dlg.open&&!dlg.querySelector('output'))dlg.append(document.createElement('output'))
 const out=dlg.open?dlg.querySelector('output'):$('body>output')
 out.textContent=msg;toastTimer=setTimeout(()=>out.textContent='',2600)
}
function parseState(raw){
 try{const v=JSON.parse(raw);return valid(v)?v:null}catch{return null}
}
function notice(){
 const box=$('#storageNotice')
 box.hidden=!warning
 box.innerHTML=warning?esc(warning)+' '+link('数据与备份','backup'):''
}
function warn(msg){warning=msg;notice();say(msg);return false}
function save(msg,next=state,restoring=false){
 if(damaged&&!restoring)return warn('原存档受保护，本页更改尚未保存。请分别下载原始记录和本页备份。')
 if(!valid(next))return warn('本页记录格式异常，未写入。请导出并检查。')
 try{
  if(original===undefined||store().getItem(key)!==original)return warn('存档已变化或无法核对。请先导出本页记录，再刷新核对，避免覆盖。')
  const revision=next.book?J.uid():null
  const raw=JSON.stringify(revision?{...next,book:{...next.book,rev:revision}}:next)
  if(restoring){
   // Preserve the exact unreadable bytes, or the current editable state on a normal restore.
   const before=damaged&&original!==null?original:JSON.stringify(state)
   const prior=store().getItem(previousKey)
   store().setItem(previousKey,before)
   try{
    if(store().getItem(previousKey)!==before||store().getItem(key)!==original)throw Error()
    store().setItem(key,raw)
   }catch(error){
    if(store().getItem(previousKey)===before){
     if(prior===null)store().removeItem(previousKey)
     else store().setItem(previousKey,prior)
    }
    throw error
   }
  }else store().setItem(key,raw)
  if(store().getItem(key)!==raw)throw Error()
  if(owner)owner.enqueue(raw,restoring)
  if(revision)next.book.rev=revision
  original=raw;damaged=false;warning='';notice()
  if(msg)say(owner&&msg.includes('保存')?'记下了':msg)
  return true
 }catch{return warn('无法确认保存成功。请导出本页备份，检查浏览器空间和存储权限。')}
}
function summary(v){
 return [Object.keys(v.ratings).length+' 条评价',v.saved.length+' 份手稿',v.wear.length+' 次实做',v.feedback.length+' 条纠正'].join(' · ')
}
function exportState(v,name){
 download(new Blob([JSON.stringify({version:1,profile:P.id,state:v,...(owner?{site:owner.site}:{})},null,2)],{type:'application/json'}),name)
}
function confirmRestore(v){
 pending=v
 modal('恢复这份记录？','<p>即将载入 '+summary(v)+'</p><p>当前页面 '+summary(state)+'</p><p>确认后将替换当前记录和试搭。可从这里回到上次恢复前的记录。'+(damaged?'本次保留受保护的原始记录，请先另存本页更改。':'')+'</p>'+btn('先导出本页','json')+'　'+btn('确认恢复','recover','oval'))
}
function backups(){
 pending=null
 let previous=null
 try{previous=store().getItem(previousKey)}catch{}
 const old=previous===null?'':'<h3>上次恢复前</h3>'+btn('下载上次副本','previousFile')+(parseState(previous)?'　'+btn('回到上次副本','previous'):'')
 modal(document.documentElement.dataset.cloud?'我的云端数据':'我的本机数据','<p>'+esc(P.name)+' · '+summary(state)+'</p>'+(warning?'<p>'+esc(warning)+'</p>':'')+(damaged?btn('下载原始记录','raw','oval'):'')+btn('导出本页 JSON 备份','json','oval')+'<label>从同一档案恢复<input type="file" accept=".json" id="import"></label>'+old+'<p class="muted">'+(owner?(document.documentElement.dataset.cloud?'记录保存在你的云端数据库。备份含手记和网站配置。此处仅恢复手记，上传分步完成，成功后才替换当前版本。完整迁移请让 Agent 使用备份建立新库。':'记录保存在本机数据库。此处恢复仅替换手记，网站配置请由 Agent 从检查点恢复。'):'记录和恢复副本仅存于当前浏览器。')+'换设备、地址或清理数据前请另存备份。文件含私人反馈，请勿公开。未连接外部 AI 或提醒服务。</p>')
}
function modal(head,body){dlg.innerHTML=btn('×','close','close','aria-label="关闭"')+'<h2 id="dialogTitle">'+head+'</h2>'+body;if(!dlg.open)dlg.showModal();dlg.scrollTop=0}
function animate(el,dx=0){if(el&&!matchMedia('(prefers-reduced-motion: reduce)').matches)el.animate([{opacity:.35,transform:'translate('+dx+'px,7px)'},{opacity:1,transform:'none'}],{duration:350,easing:'ease-out'})}
function go(p){if(dlg.open)dlg.close();if(page===p){render();scrollTo(0,0)}else location.hash=p}
for(const k of ['paper','ink','accent','leaf','script','display'])document.documentElement.style.setProperty('--'+k,T[k])
const journal=J.bind({P,S:()=>state,commit:next=>{if(!save('',next))return false;state=next;idx=0;issue=journal.ranked();return true},validState:valid,modal,close:()=>dlg.close(),say,btn,link,esc,download,go,draw:render,summary})
issue=journal.ranked()
const headingName=esc(P.name)+'’s'
function hero(taste=false){
 if(T.layout==='editorial')return '<section class="folio"><div class="folioText"><small>'+esc(P.name.toUpperCase())+'　 /　 '+(taste?'PERSONAL NOTES':'NAIL ATELIER')+'</small><h1>'+(taste?'Nail <i>Notes</i>':esc(T.title))+'</h1><p>'+(journal.display('motto',P.motto)?esc(P.motto):'这部分审美正在重新确认。')+'</p>'+(taste?(guest?'':link('查看判断依据 ↗','evidence')):'<a class="link" href="#studio">进入设计室　↗</a>')+'</div>'+img(taste?T.journal:T.cover,taste?'审美手记':'本期封面','',true)+'</section>'
 const r=T.ritual
 return `<section class="hero ${taste?'notes':''}">${img(taste?T.journal:T.cover,taste?'美甲灵感照片':'本期封面','cover',true)}<div class="heroText"><h1><em>${headingName}</em>${taste?'Nail Notes':esc(T.title)}</h1>${taste?'<p>'+(journal.display('motto',P.motto)?esc(P.motto):'这部分审美正在重新确认。')+'</p>'+(guest?'':link('查看判断依据 ↗','evidence')):'<a class="link" href="#studio">进入设计室　→</a>'}</div>${!taste&&r?btn(esc(r.label)+'<svg viewBox="0 0 100 38" aria-hidden="true"><path d="M2 3Q42 36 95 26M83 17L96 26L84 35" stroke="currentColor" stroke-width="2" fill="none"/></svg>','ritual','coffee','aria-label="'+esc(r.name)+'"'):''}</section>`
}
function ratings(id){if(guest)return "";return '<div class="ratings">'+Object.entries(rates).map(([k,v])=>btn(v,'rate:'+id+':'+k,'',pressed(state.ratings[id]===k))).join('')+(J.id&&state.ratings[id]?link('补充原因 ↗','reason:'+id):'')+'</div>'}
function spread(){
 if(!issue.length)return '<p class="empty">'+(J.id?'这一期暂时没有其他推荐。可以请 Agent 根据最近反馈更新。<br>':'本期还没有选款。')+'<a href="#studio">去设计室试搭 →</a>　<a href="#archive">查看我的收藏 →</a></p>'
 const l=issue[idx],cat=journal.category(l)
 return `<div class="spread${l.plate?' plate':''}"><div><div class="lookPhoto" data-swipe="look">${img(l.photo,l.cn+(l.original?' · 配方示意':' · 上手示意'),'',true)}</div>${issue.length>1?pager('look',idx,issue.length):''}</div><div class="info" aria-live="polite"><span class="rule">${cat.join(' · ')}</span><h2>${esc(l.en)}</h2><h3>${esc(l.cn)}</h3><div class="samples">${set(l).slice(0,5).map((n,i)=>btn(N.svg(n),'try:'+l.id+':'+i,'','aria-label="试搭'+finger(i)+' · '+esc(nameOf(n))+'"')).join('')}</div>${btn('试搭这副　→','try:'+l.id,'oval')}${ratings(l.id)}${guest?"":`<details ${l.plate?'open':''}><summary>为什么选它？</summary><p>${journal.why(l)}</p></details>`}</div></div>`
}
function home(){
 if(T.followIssue)T.cover=issue[0]?.photo||'assets/cafe.webp'
 const merged=issue.length===1&&T.cover===issue[0].photo&&!T.ritual
 const intro=merged?'<div class="singleIntro"><small>THE MONTHLY EDIT</small><h1>'+esc(T.title)+'</h1>'+(journal.display('motto',P.motto)&&P.motto?'<p>'+esc(P.motto)+'</p>':'')+'</div>':hero()
 return journal.reminders()+intro+`<section class="wrap monthly">${merged?'':title('THE MONTHLY EDIT','Made for '+esc(P.name))}<div id="spread">${spread()}</div>${journal.archivePicks()}</section>`}
function cards(list){return list.length?'<div class="grid">'+list.map(l=>`<article>${btn(img(l.photo,l.cn)+'<em>'+esc(l.en)+'</em><span>'+esc(l.cn)+'　↗</span>','detail:'+l.id,'card')}${ratings(l.id)}</article>`).join('')+'</div>':'<p class="empty">这里暂时没有款式。<a href="#home">去看本期推荐 →</a></p>'}
function tabs(items,current,k){return '<div class="tabs">'+Object.entries(items).map(([id,v])=>btn(v,k+':'+id,'',pressed(id===current))).join('')+'</div>'}
function filtered(){
 const list=P.looks.filter(l=>[l.cn,l.en,l.tags].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
 if(!list.length||guest)return cards(list)
 const labels=['本期推荐','通用灵感','往期设计','只欣赏与暂停推荐']
 return journal.groups(list).map((items,i)=>items.length?'<section class="lookGroup"><h3>'+labels[i]+'</h3>'+cards(items)+'</section>':'').join('')
}
function reportMeta(r){
 const d=r.observed||(/^\d{4}-\d{2}-\d{2}$/.test(r.date)?r.date:'')
 const now=new Date(),day=[now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-')
 const old=r.until?r.until<day:d&&Date.parse(day)-Date.parse(d)>30*86400000
 const source=r.source||''
 const attribution=/^https:\/\/[^\s]+$/.test(source)?'<a rel="noreferrer noopener" target="_blank" href="'+esc(source)+'">查看来源 ↗</a>':esc(source)
 return [old?'往期参考':d?'观察手记':'风格手记',esc(r.date),d&&d!==r.date?esc(d):'',esc(r.region),attribution].filter(Boolean).join(' · ')
}
function inspire(){return `<section class="wrap">${title('THE INSPIRATION FILES','Inspiration','灵感馆')}${tabs({looks:'款式灵感',trends:'趋势手记'},tab,'tab')}${tab==='looks'?'<input class="search" type="search" aria-label="搜索灵感" placeholder="搜颜色、图案或款式" value="'+esc(query)+'"><div id="results">'+filtered()+'</div>':(reports.length?(P.demo?'<p class="muted">示例期刊 · 虚构选题</p>':''):'<p class="empty">本期手记尚未刊出。</p>')+reports.map(r=>'<article class="report">'+btn(img(find(r.ids[0]).photo,r.title),'detail:'+r.ids[0])+'<div><small>'+reportMeta(r)+'</small><h2>'+esc(r.en)+'</h2><h3>'+esc(r.title)+'</h3><p>'+esc(r.text)+'</p>'+r.ids.map(id=>link(esc(find(id).cn)+' ↗','detail:'+id)).join('　')+'</div></article>').join('')}</section>`}
function taste(){
 const colors=(P.tasteColors??(J.id?[]:P.palette.map((_,i)=>i))).filter(i=>journal.display('palette',P.palette[i][0]))
 const shape=(P.shapeKnown??!J.id)&&journal.display('shape')
 const fan=colors.length?'<section><h2>My Palette</h2><h3>我的色盘</h3><div class="fan '+(expanded?'open':'')+'">'+colors.map((i,j)=>btn(N.svg(nail([i])),'color:'+i,'stick','style="--a:'+((j-(colors.length-1)/2)*Math.min(17,106/Math.max(1,colors.length-1)))+'deg;--delay:'+j*23+'ms" aria-label="'+esc(P.palette[i][0])+'" '+(expanded?'':'disabled'))).join('')+btn('','fan','pivot','aria-label="展开或收起色扇" aria-expanded="'+expanded+'"')+'</div>'+link(expanded?'收起色扇 ↖':'展开试色 ↗','fan')+'</section>':''
 const glass=shape?'<section><h2>My Shape</h2><h3>我的甲型 · '+N.shapes[P.shape]+'</h3><div id="mirror" data-swipe="shape">'+mirrorView()+'</div></section>':''
 const visible=P.details.filter(([label])=>journal.display('details',label))
 const details=visible.length&&(!J.id||P.personalEdition)?'<section class="details"><h2 class="rule">Little Details</h2><div class="samples">'+visible.map(item=>btn(N.svg(nail(item[1]))+'<span>'+esc(item[0])+'</span>','motif:'+P.details.indexOf(item))).join('')+'</div></section>':''
 if(guest)return hero(true)+'<section class="wrap taste"><div class="objects">'+fan+glass+'</div></section>'
 const message=state.feedback.length?'你最近说过「'+esc(state.feedback.at(-1).text)+'」':(journal.display('note',P.note)?esc(P.note):'等下一次复盘，再更新这段手记。')
 return hero(true)+'<section class="wrap taste"><div class="objects">'+fan+glass+'</div>'+details+journal.journal()+'<aside class="note"><em>A note for '+esc(P.name)+'</em><p>'+message+'</p>'+link('纠正一下 ↗','correct')+'</aside>'+link('查看判断与反馈记录','evidence')+'</section>'
}
function mirrorView(){return btn('<span class="glass">'+(mirror===P.shape&&P.mirror?img(P.mirror,N.shapes[mirror]):N.svg(nail([1,0,0,mirror])))+'</span>','mirror','mirror','aria-label="试搭'+N.shapes[mirror]+'"')+pager('shape',mirror,N.shapes.length,N.shapes[mirror])}
function row(tips){return '<div class="strip">'+tips.map(n=>N.svg(n)).join('')+'</div>'}
function editor(){
 const n=state.draft.tips[sel],opts=(key,arr,k)=>arr.map((a,i)=>btn(a,'edit:'+key+':'+i,'',pressed(n[key]===i))).join('')
 return `<section class="wrap studio">${title('THE DESIGN STUDIO','Nail Studio','设计室')}<div class="studioGrid"><section class="board"><div class="tools">${btn('↶ 撤销','undo','',undo.length?'':'disabled')}${btn('重做 ↷','redo','',redo.length?'':'disabled')}${btn('对比','compare')}${btn('新一副','new')}</div>${['左手','右手'].map((side,j)=>'<div class="hand"><small>'+side+'　 /　 拇指到小指</small><div>'+state.draft.tips.slice(j*5,j*5+5).map((m,i)=>{const k=j*5+i;return btn(N.svg(m)+'<span>'+(m.lock?'◆ ':'')+digits[i]+'</span>','select:'+k,'',pressed(sel===k)+' aria-label="'+finger(k)+(m.lock?' 已锁定':'')+' '+esc(nameOf(m))+'" draggable="'+!m.lock+'"')}).join('')+'</div></div>').join('')}<p class="muted">点击选指 · 拖动交换 · ◆ 已锁定</p><div class="tools">${btn('复制到…','copy')}${btn('应用到未锁定甲片','all')}</div></section><aside class="controls"><div class="current">${N.svg(n)}<div><h3>${finger(sel)}</h3>${link(n.lock?'解锁这枚':'锁定这枚','lock')}</div></div><fieldset ${n.lock?'disabled':''}><legend>甲型</legend>${opts('s',N.shapes)}<h4>底色</h4><div class="swatches">${P.palette.map(([label,c])=>btn('','base:'+c,'swatch','style="--c:'+c+'" aria-label="'+esc(label)+'" title="'+esc(label)+'" '+pressed(n.c===c))).join('')}<label>自选 <input type="color" value="${n.c}" data-field="c"></label></div><h4>图案</h4>${opts('p',N.patterns)}${n.p?'<div class="accent"><label>点缀色 <input type="color" data-field="a" value="'+n.a+'"></label>'+([1,3,4,5].includes(n.p)?'<label>粗细 <input type="range" min="1" max="6" data-field="w" value="'+n.w+'"></label>':'')+'</div>':''}<h4>光泽</h4>${opts('f',N.finishes)}</fieldset></aside></div><div class="actions">${guest?'刷新后试搭会清空，可先导出。':btn('保存手稿','save','oval')}${link('导出十指图 ↓','export')}${link('给美甲师的说明 ↗','brief')}</div></section>`
}
function archive(){
 let list
 if(shelf==='saved')list=state.saved.length?state.saved.map((v,i)=>'<article class="record"><h3>'+esc(v.name)+'</h3>'+row(v.tips.slice(0,5))+row(v.tips.slice(5))+link('打开手稿','restore:'+i)+'　'+link('记录实做','wear:'+i)+'　'+link('移除','delete:'+i)+'</article>').join(''):'<p class="empty">在设计室保存后，十指手稿会留在这里。</p>'
 else if(shelf==='wear')list=btn('＋ 记录一副','wear','oval')+state.wear.map((v,i)=>'<article class="record"><small>'+esc(v.date)+'</small><h3>'+esc(v.name)+'</h3><p>'+esc(v.note)+'</p><p>'+esc(v.repeat)+'</p>'+journal.follow(v,i)+link('补充体验','review:'+i)+'</article>').join('')
 else{
  const current=P.looks.filter(l=>state.ratings[l.id]===shelf)
  const old=Object.keys(state.ratings).filter(id=>state.ratings[id]===shelf&&!find(id))
  list=current.length||!old.length?cards(current):''
  if(old.length)list+='<h3>往期评价</h3><p>这些款式已下架。评价仍保留，同编号款式回归后会重新显示。</p>'+old.map(id=>'<p>款式编号 · '+esc(id)+'</p>').join('')
 }
 return `<section class="wrap archive">${title('THE PERSONAL ARCHIVE','My Cabinet','我的收藏')}${tabs({want:'想做',admire:'只欣赏',saved:'设计手稿',wear:'实做记录',skip:'暂时避开'},shelf,'shelf')}${list}</section>`
}
document.addEventListener('pointermove',e=>{
 const b=e.target.closest('.samples button')
 if(!b||e.pointerType==='touch')return
 const r=b.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5
 b.style.setProperty('--tilt',(x*30)+'deg')
 b.style.setProperty('--shine',(x*22)+'px')
})
function maintenanceTools(){
 let extra=''
 if(!owner){
  try{
   for(let i=0;i<localStorage.length;i++){
    const k=localStorage.key(i),v=k?.replace(/^nail-muse\.v1\./,'')
    if(k?.startsWith('nail-muse.v1.')&&J.personal(v)&&v!==J.id){
     extra+=' <a class="link" href="?space='+v+'#maintenance">旧档 '+v.slice(-4)+'</a>'
    }
   }
  }catch{}
 }
 return '<p>'+link('数据与备份','backup')+(J.id?'　'+link('导出交接','handoff')+'　'+link('导入更新','learn'):'')+extra+'</p>'
}
document.addEventListener('muse-backup',()=>{if(main.isConnected)exportState(state,'nail-muse-unsynced.json')})
function render(){
 const next=location.hash.slice(1),old=page
 const maintenance=!guest&&next==='maintenance'
 $('header').hidden=false;$('footer').hidden=false
 if(J.id&&page!=='home'&&(next==='home'||!next)){issue=journal.ranked();idx=0}
 page=Object.hasOwn(pages,next)?next:'home'
 document.title=pages[page]+' · '+brand
 $('header').innerHTML='<a class="brand" href="#home">'+esc(brand)+'</a><nav>'+Object.entries(pages).map(([k,v])=>'<a href="#'+k+'" '+(page===k?'aria-current="page"':'')+'>'+v+'</a>').join('')+'</nav>'+(guest?'':'<a class="heart" href="#archive" aria-label="我的收藏">♡</a>')
 const focus=document.activeElement?.dataset.do
 main.innerHTML=({home,inspire,studio:editor,taste,archive})[page]()
 $('footer').innerHTML='<span>'+esc(brand)+'</span>'+(P.demo?'　·　虚构示例，含 AI 示意图':'')+(maintenance?maintenanceTools():'')+((owner||guest)?.logout?btn(owner?'退出主人访问':'退出访问','logout','link sessionExit'):'')
 if(old!==page){scrollTo(0,0);animate(main)}else if(focus)main.querySelector('[data-do="'+CSS.escape(focus)+'"]')?.focus({preventScroll:true})
}
function change(fn,message){
 undo.push(clone(state.draft));if(undo.length>60)undo.shift();redo=[];fn();save(message);render()
}
function edit(fn){if(state.draft.tips[sel].lock)return say('请先解锁这枚甲片');change(()=>fn(state.draft.tips[sel]))}
function loadSet(v,slot=0,exact=false){
 const locked=state.draft.tips.some(n=>n.lock)
 change(()=>{state.draft={name:v.name,look:v.look||'',tips:v.tips.map((n,i)=>!exact&&state.draft.tips[i].lock?state.draft.tips[i]:clone(n))};sel=slot},locked&&!exact?'已保留锁定甲片，可撤销':'已载入，可撤销')
 go('studio')
}
function download(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)}
async function exportSheet(){
 const v=clone(state.draft),c=document.createElement('canvas');c.width=1800;c.height=1460;const g=c.getContext('2d')
 g.fillStyle=T.paper;g.fillRect(0,0,c.width,c.height);g.fillStyle=T.ink;g.textAlign='center';g.font='italic 74px Georgia';g.fillText(brand,900,110)
 g.font='36px serif';g.fillText(v.name+'　·　十指设计示意',900,190,1650)
 for(let i=0;i<10;i++){
  const n=v.tips[i],im=new Image(),x=250+i%5*325,y=255+Math.floor(i/5)*570
  im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(N.svg(n).replace('<svg ','<svg width="400" height="480" '))
  await im.decode();g.drawImage(im,x-125,y,250,300);g.font='32px serif';g.fillText(finger(i),x,y+357)
  g.font='24px serif';g.fillText(nameOf(n),x,y+405,310);g.fillText(n.c+(n.p?'  /  '+n.a:''),x,y+450)
 }
 g.font='23px serif';g.fillText('从拇指到小指　·　色值依次为底色和点缀色，实做请以现场试色为准',900,1410)
 c.toBlob(blob=>blob?download(blob,'Nail-Muse.png'):say('导出失败，请重试'))
}
function feedback(){
 return state.feedback.slice().reverse().map((v,i)=>'<p>'+esc(v.text)+'　'+link('撤回','withdraw:'+(state.feedback.length-1-i))+'</p>').join('')||'<p>还没有新的纠正。</p>'
}
const submit=label=>'<button class="oval" type="submit">'+label+'</button>'
function wearForm(i,review){
 const v=review?state.wear[i]:{look:state.saved[i]?.look||'',name:state.saved[i]?.name||'',date:'',note:'',repeat:'待回访'}
 modal(review?'补充佩戴体验':'记录实做',`<form data-form="wear" data-index="${review?i:-1}" data-saved="${review?-1:i}"><label>款式名称<input name="name" required maxlength="60" value="${esc(v.name)}"></label><label>实做日期<input name="date" type="date" required value="${esc(v.date)}"></label><label>戴起来怎么样？<textarea name="note" maxlength="500">${esc(v.note)}</textarea></label><label>复做意愿<select name="repeat">${['待回访','愿意复做','想改一改','不再做'].map(x=>'<option '+(x===v.repeat?'selected':'')+'>'+x+'</option>').join('')}</select></label>${journal.wearFields(v)}${submit('保存记录')}</form>`)
}
function switcher(k,delta){
 if(k==='look'){
 if(!issue.length)return
 idx=(idx+delta+issue.length)%issue.length
 $('#spread').innerHTML=spread();animate($('.info'),delta*12);animate($('.lookPhoto'),delta*15)
 }else{mirror=(mirror+delta+N.shapes.length)%N.shapes.length;$('#mirror').innerHTML=mirrorView();animate($('.glass'))}
 main.querySelector('[data-do="'+k+':'+delta+'"]')?.focus({preventScroll:true})
}
function act(action){
 const [k,a,b]=action.split(':'),i=Number(a),n=state.draft.tips[sel],l=find(a)
 if(k==='logout')return (owner||guest).logout().catch(()=>say('退出未完成，请检查连接后重试'))
 if(guest&&!'close detail try fan mirror useShape color useColor select lock edit base all copy paste new undo redo compare pin export brief look shape tab'.split(' ').includes(k))return
 try{if(journal.action(k,a,b)!==false)return}catch(err){say(err.message);return}
 switch(k){
 case 'close':return dlg.close()
 case 'ritual':{
  const pick=issue[Math.floor(Math.random()*issue.length)]
  return pick?modal('Coffee pick',img(pick.photo,pick.cn,'detailPhoto')+'<h3>'+esc(pick.cn)+'</h3><p>'+journal.why(pick)+'</p>'+btn('试搭这副 →','try:'+pick.id,'oval')):go('studio')
 }
 case 'monthly':dlg.close();$('.monthly').scrollIntoView();return
 case 'look':case 'shape':return switcher(k,i)
 case 'tab':tab=a;return render()
 case 'shelf':shelf=a;return render()
 case 'rate':
  if(state.ratings[a]===b)delete state.ratings[a];else state.ratings[a]=b
  save(state.ratings[a]?'已更新「我的收藏」':'已取消选择')
  if(dlg.open)dlg.querySelector('.ratings').outerHTML=ratings(a)
  if(page==='home')$('.ratings').outerHTML=ratings(a);else render()
  if(J.id&&['skip','admire'].includes(state.ratings[a]))say('已记录，下次进入首页会跳过这款。')
  return
 case 'detail':return modal(esc(l.en),img(l.photo,l.cn,'detailPhoto',true)+'<h3>'+esc(l.cn)+'</h3><p>'+journal.why(l)+'</p>'+ratings(a)+btn('试搭这副 →','try:'+a,'oval'))
 case 'try':return loadSet({name:l.cn,look:l.id,tips:set(l)},Number(b||0))
 case 'fan':expanded=!expanded;$('.fan').classList.toggle('open',expanded);$('.pivot').setAttribute('aria-expanded',expanded);document.querySelectorAll('.stick').forEach(el=>el.disabled=!expanded);$('.fan + button').textContent=expanded?'收起色扇 ↖':'展开试色 ↗';return
 case 'mirror':return modal(N.shapes[mirror],N.svg(nail([1,0,0,mirror]))+'<p>轮廓示意 · 锁定的甲片会保留。</p>'+btn('应用到未锁定甲片','useShape','oval'))
 case 'useShape':if(state.draft.tips.every(t=>t.lock))return say('请先在设计室解锁甲片');change(()=>state.draft.tips.forEach(t=>{if(!t.lock)t.s=mirror}));return go('studio')
 case 'color':return modal(esc(P.palette[i][0]),N.svg(nail([i]))+'<p>'+esc(P.palette[i][2])+'</p>'+btn('试到'+finger(sel),'useColor:'+i,'oval'))
 case 'motif':return modal(esc(P.details[i][0]),N.svg(nail(P.details[i][1]))+'<p>'+esc(P.details[i][2])+'</p>'+btn('试到'+finger(sel),'useMotif:'+i,'oval'))
 case 'useColor':case 'useMotif':
  if(n.lock)return say('请先在设计室解锁'+finger(sel))
  edit(t=>k==='useColor'?t.c=P.palette[i][1]:Object.assign(t,nail(P.details[i][1]),{s:n.s}));return go('studio')
 case 'evidence':return modal('我为什么这样判断',journal.evidence()+P.evidence.map(x=>'<p>'+esc(x)+'</p>').join('')+'<h3>我的纠正</h3>'+feedback()+link('补充反馈 ↗','correct'))
 case 'correct':return modal('纠正我的判断','<form data-form="correct"><label>你更喜欢哪一处？<textarea name="text" maxlength="400" required placeholder="例如，喜欢偏侧细线，但颜色可以换。"></textarea></label><p class="muted">可以说说你想保留什么，或哪一点我理解错了。</p>'+submit('记下来')+'</form>')
 case 'withdraw':state.feedback.splice(i,1);save('已撤回');render();return act('evidence')
 case 'select':sel=i;return render()
 case 'lock':return change(()=>n.lock=!n.lock)
 case 'edit':return edit(t=>t[a]=Number(b))
 case 'base':return edit(t=>t.c=a)
 case 'all':return change(()=>state.draft.tips=state.draft.tips.map(t=>t.lock?t:{...n,lock:false}),'已应用，锁定甲片保持原样')
 case 'copy':return modal('复制'+finger(sel)+'到…','<div class="choices">'+state.draft.tips.map((t,j)=>btn(finger(j),'paste:'+j,'',t.lock||j===sel?'disabled':'')).join('')+'</div>')
 case 'paste':if(!state.draft.tips[i].lock)change(()=>state.draft.tips[i]={...n,lock:false});return dlg.close()
 case 'new':return loadSet({name:'新手稿',tips:Array.from({length:10},()=>nail([1]))})
 case 'undo':case 'redo':{
  const [from,to]=k==='undo'?[undo,redo]:[redo,undo];if(!from.length)return
  to.push(state.draft);state.draft=from.pop();save();return render()}
 case 'compare':return modal('对比手稿',(compare?'<h3>对照版本</h3>'+row(compare.slice(0,5))+row(compare.slice(5)):'<p>先记下这一版，调整后再打开对比。</p>')+'<h3>当前版本</h3>'+row(state.draft.tips.slice(0,5))+row(state.draft.tips.slice(5))+btn('将当前版设为对照','pin','oval')+'<p class="muted">对照仅保留至本次页面关闭或刷新。</p>')
 case 'pin':compare=clone(state.draft.tips);dlg.close();return say('已记下对照版本')
 case 'save':return modal('保存到我的收藏','<form data-form="save"><label>手稿名称<input required maxlength="60" name="name" value="'+esc(state.draft.name)+'"></label>'+submit('保存副本')+'</form>')
 case 'export':return exportSheet().catch(()=>say('导出失败，请重试'))
 case 'brief':return modal('给美甲师的说明','<p>按左右手分别从拇指开始。颜色和线宽以现场试色为准。</p>'+state.draft.tips.map((t,j)=>'<p>'+finger(j)+'　'+esc(nameOf(t))+'　'+t.c+(t.p?' / '+t.a:'')+'</p>').join('')+link('导出十指图 ↓','export'))
 case 'restore':if(state.draft.tips.some(t=>t.lock))return modal('载入完整手稿？','<p>会替换当前十指及锁定状态，可以撤销。</p>'+btn('完整载入','restoreAll:'+i,'oval'));return loadSet(state.saved[i],0,true)
 case 'restoreAll':return loadSet(state.saved[i],0,true)
 case 'delete':return modal('移除这份手稿？','<p>'+esc(state.saved[i].name)+' · 已有实做记录会保留。</p>'+btn('确认移除','remove:'+i,'oval'))
 case 'remove':state.saved.splice(i,1);save('已移除');dlg.close();return render()
 case 'wear':case 'review':return wearForm(i,k==='review')
 case 'backup':return backups()
 case 'json':return exportState(state,'nail-muse-backup.json')
 case 'raw':return download(new Blob([original??''],{type:'text/plain'}),'original-record.txt')
 case 'previous':case 'previousFile':{
  try{
   const raw=store().getItem(previousKey),v=parseState(raw)
   if(k==='previous'&&v)return confirmRestore(v)
   if(k==='previousFile'&&raw!==null)return v?exportState(v,'previous-backup.json'):download(new Blob([raw]),'previous-record.txt')
  }catch{}
  return say('无法读取副本，请检查浏览器存储。')
 }
 case 'recover':
  if(pending&&save('',pending,true)){state=pending;pending=null;undo=[];redo=[];compare=null;idx=0;issue=journal.ranked();dlg.close();if(!owner&&J.id&&state.book.name!==P.name){location.reload();return}render();say(owner?'已载入':'已恢复，可在数据与备份中回到上次副本')}
  return
 }
}
let pending=null
function valid(v,profile=P.id){
 const str=x=>typeof x==='string'&&x.length<=1000,hex=x=>/^#[0-9a-f]{6}$/i.test(x),list=(xs,fn)=>Array.isArray(xs)&&xs.every(fn)
 const design=x=>x&&str(x.name)&&Array.isArray(x.tips)&&x.tips.length===10&&list(x.tips,t=>t&&hex(t.c)&&hex(t.a)&&typeof t.lock==='boolean'&&[t.p,t.s,t.f,t.w].every(Number.isInteger)&&N.patterns[t.p]&&N.shapes[t.s]&&N.finishes[t.f]&&t.w>=1&&t.w<=6)
 return !!v&&(J.personal(profile)?J.valid(v.book):v.book===undefined)&&!!v.ratings&&typeof v.ratings==="object"&&!Array.isArray(v.ratings)&&design(v.draft)&&list(v.saved,design)&&list(v.feedback,x=>x&&str(x.text))&&list(v.wear,x=>x&&[x.name,x.date,x.note,x.repeat].every(str)&&(!x.photo||J.photo(x.photo))&&(x.look===undefined||str(x.look))&&(x.comfort===undefined||str(x.comfort))&&(!x.remind||(/^[a-f0-9]{24}$/.test(x.id)&&/^\d{4}-\d\d-\d\d$/.test(x.date))))&&Object.entries(v.ratings).every(([id,x])=>id.length>0&&typeof x==="string"&&Object.hasOwn(rates,x))
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-do]');if(b)act(b.dataset.do);else if(e.target===dlg){const r=dlg.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dlg.close()}})
document.addEventListener('input',e=>{if(e.target.matches('.search')){query=e.target.value;$('#results').innerHTML=filtered()}})
document.addEventListener('change',async e=>{
 const el=e.target,k=el.dataset.field
 if(k)edit(n=>n[k]=k==='w'?Number(el.value):el.value)
 if(el.id==='import'&&el.files[0])try{
  pending=null
  const v=JSON.parse(await el.files[0].text())
  if(!dlg.open||!el.isConnected)return
  if(v.version!==1||!valid(v.state))throw Error()
  if(v.profile!==P.id){el.value='';return say('档案编号不同，未改动当前记录。请切换回原档案。')}
  confirmRestore(v.state)
 }catch{el.value='';say('无法读取这份网页备份。请检查文件内容和版本。当前记录未改动。')}
})
dlg.addEventListener('submit',async e=>{
 e.preventDefault();const form=e.target
 if(form.dataset.j){
  const submitter=e.submitter;if(submitter)submitter.disabled=true
  try{await journal.form(form)}catch(err){say(err.message)}finally{if(submitter)submitter.disabled=false}
  return
 }
 const v=Object.fromEntries(new FormData(form));delete v.photo;for(const k in v)v[k]=v[k].trim()
 if(v.name===''||v.text==='')return say('请填写内容')
 switch(form.dataset.form){
 case 'correct':state.feedback.push({...v,at:new Date().toISOString()});break
 case 'save':state.draft.name=v.name;state.saved.unshift(clone(state.draft));shelf='saved';break
 case 'wear':{
   const i=+form.dataset.index,old=state.wear[i],next=clone(state)
   if(form.dataset.busy)return
   form.dataset.busy='1'
   try{
    v.photo=await J.thumbnail(form.elements.photo.files[0])||old?.photo||''
    if(!form.isConnected||!dlg.open)return
    const source=state.saved[Number(form.dataset.saved)]
    v.tips=old?.tips||source?.tips||null
    v.initial=old?.initial||v.initial
    v.resume=!!old?.resume&&old.look===v.look&&old.repeat===v.repeat
    v.snooze=old?.date===v.date?old.snooze||'':''
    v.id=old?.id||J.uid();v.remind=!!v.remind;v.done=!!v.done
    if(i<0)next.wear.unshift(v);else next.wear[i]=v
    if(save('',next)){state=next;issue=journal.ranked();idx=0;dlg.close();render();say(owner?'已记下这次实做':'实做已保存在本机')}
   }catch(err){say(err.message)}finally{delete form.dataset.busy}
   return
  }
 }
 if(save(owner?'已记下':'已保存在本机')){dlg.close();render()}
})
let drag=-1,start=null
document.addEventListener('dragstart',e=>{const b=e.target.closest('[data-do^="select:"]');drag=b?+b.dataset.do.split(':')[1]:-1})
document.addEventListener('dragover',e=>{if(drag>=0)e.preventDefault()})
document.addEventListener('drop',e=>{const b=e.target.closest('[data-do^="select:"]');if(!b||drag<0)return;e.preventDefault();const i=+b.dataset.do.split(':')[1],j=drag,ts=state.draft.tips;if(!ts[i].lock&&!ts[j].lock)change(()=>{[ts[i],ts[j]]=[ts[j],ts[i]]});drag=-1})
document.addEventListener('dragend',()=>drag=-1)
document.addEventListener('touchstart',e=>{const region=e.target.closest('[data-swipe]');start=region&&e.touches.length===1?{k:region.dataset.swipe,x:e.touches[0].clientX,y:e.touches[0].clientY}:null},{passive:true})
document.addEventListener('touchend',e=>{if(!start)return;const dx=e.changedTouches[0].clientX-start.x,dy=e.changedTouches[0].clientY-start.y,k=start.k;start=null;if(Math.abs(dx)>45&&Math.abs(dx)>1.5*Math.abs(dy))switcher(k,dx<0?1:-1)},{passive:true})
document.addEventListener('keydown',e=>{const k=e.target.closest('.pager')?.dataset.swipe;if(k&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();switcher(k,e.key==='ArrowLeft'?-1:1)}})
addEventListener('hashchange',()=>{if(!main.isConnected)return;if(dlg.open)dlg.close();render()})
render()
notice()
if(J.id){
 let day=new Date().toDateString()
 const rollover=()=>{
  if(!main.isConnected||dlg.open||document.hidden||day===new Date().toDateString())return
  day=new Date().toDateString();issue=journal.ranked();idx=0;render()
 }
 setInterval(rollover,60000);addEventListener('focus',rollover)
}
}
