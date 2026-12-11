'use strict'
;(()=>{
 const slot='nail-muse.owner',main=document.querySelector('main')
 function open(){const s=document.createElement('script');s.src='bridge.js';document.head.append(s)}
 if(sessionStorage.getItem(slot))return open()
 main.innerHTML='<section class="invitation"><small>✧　 NAIL MUSE　 ✧</small><h1>Welcome back</h1><form><label>主人密码<input required type="password" autocomplete="current-password" maxlength="128"></label><button class="oval">打开我的美甲集　→</button><p role="alert"></p></form></section>'
 const form=main.querySelector('form'),input=form.querySelector('input'),button=form.querySelector('button')
 form.onsubmit=async e=>{
  e.preventDefault();button.disabled=true
  try{
   const r=await fetch('/api/gateway?op=owner/login',{method:'POST',redirect:'error',headers:{'Content-Type':'application/json'},body:JSON.stringify({password:input.value})})
   if(!r.ok)throw Error(r.status===429?'请稍后再试':r.status===401?'密码不匹配':'暂时无法登录')
   sessionStorage.setItem(slot,(await r.json()).token);main.replaceChildren();open()
  }catch(err){form.querySelector('p').textContent=err.message}
  finally{input.value='';button.disabled=false}
 }
})()
