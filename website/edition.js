'use strict'
// Apply only presentation data selected for this edition. Source photos never enter the portrait.
window.dressEdition=function(site){
 const base=window.NailProfile
 for(const k of ['paper','ink','accent','leaf','title'])if(site[k])window.NailTheme[k]=site[k]
 for(const k of ['cover','journal'])if(site.media?.[k])window.NailTheme[k]=site.media[k]
 for(const design of site.designs||[]){
  const recipe=design.recipe.map(([hex,...rest])=>{
   let i=base.palette.findIndex(p=>p[1]===hex)
   if(i<0)i=base.palette.push([hex,hex,'本期配色'])-1
   return [i,...rest]
  })
  const twin=design.recipe.length===10,h=twin?460:315
  const nails=design.recipe.map(([c,p,f,s,a],i)=>{
   const j=i%5,y=95+(twin?Math.floor(i/5)*147:0)+[13,3,0,5,16][j]
   return '<g transform="translate('+(43+j*104)+' '+y+') rotate('+((j-2)*4)+' 48 60)">'+Nails.svg({c,p,f,s,a,w:2}).replace('<svg ','<svg width="96" height="120" ')+'</g>'
  }).join('')
  const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 '+h+'"><rect width="600" height="'+h+'" fill="'+NailTheme.paper+'"/><rect x="12" y="12" width="576" height="'+(h-24)+'" fill="none" stroke="'+NailTheme.ink+'" opacity=".3"/><g fill="'+NailTheme.ink+'" text-anchor="middle"><text x="300" y="62" font-family="Georgia,serif" font-size="18" letter-spacing="5">NAIL MUSE</text><text x="300" y="'+(h-44)+'" font-family="Georgia,serif" font-size="20" font-style="italic">'+(twin?'Left  /  Right':'For both hands')+'</text></g>'+nails+'</svg>'
  base.looks.unshift({...design,recipe,plate:!site.media?.[design.id],original:true,photo:site.media?.[design.id]||'data:image/svg+xml,'+encodeURIComponent(svg).replaceAll("'","%27")})
 }

 const theme=window.NailTheme
 theme.ritual=null
 theme.layout=site.layout||'classic'
 theme.followIssue=site.coverLook==='current'
 theme.cover=theme.followIssue?'assets/cafe.webp':site.media?.cover||('assets/'+(site.coverLook||'cafe')+'.webp')
 theme.journal=site.media?.journal||('assets/'+(site.journalLook||'notes')+'.webp')
 base.shape=site.shape??0
 base.shapeKnown=site.shape!==undefined
 base.mirror=site.mirrorLook?'assets/'+site.mirrorLook+'.webp':null
 base.tasteColors=(site.palette||[]).map(([name,hex,why])=>{
  let i=base.palette.findIndex(c=>c[1]===hex)
  if(i<0)i=base.palette.length
  base.palette[i]=[name,hex,why]
  return i
 })
 base.details=(site.details||[]).map(([label,look,finger,why])=>{
  const recipe=base.looks.find(l=>l.id===look)?.recipe
  return recipe?[label,recipe[finger%recipe.length],why]:null
 }).filter(Boolean)
 base.reports=site.reports||[]
 base.personalEdition=true
 if(theme.layout==='editorial')document.documentElement.classList.add('editorial')
}
