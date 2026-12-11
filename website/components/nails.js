// Shared vector renderer. Ten independent records feed thumbnails, the editor and PNG export.
window.Nails=(()=>{
 const shapes=['短方圆','椭圆','杏仁','短圆'],patterns=['纯色','偏侧细线','细法式','侧弧','微点','双线','小星芒'],finishes=['水光','柔光','细闪']
 const outline=['M13 98 Q11 59 16 25 Q19 6 50 6 Q81 6 84 25 Q89 59 87 98 Q86 111 75 112 Q50 116 25 112 Q14 111 13 98Z','M50 2 C80 2 89 67 85 97 Q84 115 50 116 Q16 115 15 97 C11 67 20 2 50 2Z','M50 1 C65 3 91 61 84 101 Q82 116 50 116 Q18 116 16 101 C9 61 35 3 50 1Z','M50 14 Q87 14 87 67 L87 98 Q85 115 50 115 Q15 115 13 98 L13 67 Q13 14 50 14Z']
 let serial=0
 function svg(n,label=''){
 const id='n'+(++serial),url=k=>'url(#'+id+k+')',d=outline[n.s],a=n.a,f=n.f
 const grad=(k,stops,dir='')=>'<linearGradient id="'+id+k+'" '+dir+'>'+stops.map(([x,c,o=1])=>'<stop offset="'+x+'" stop-color="'+c+'" stop-opacity="'+o+'"/>').join('')+'</linearGradient>'
 const motif=['','M30 0L30 120','M0 9 Q50 '+(n.s===3?32:16)+' 100 9 L100 -10H0Z','M20 117Q15 44 81 12','', 'M28 0V120 M35 0V120','M50 36 Q53 55 65 57 Q53 59 50 78 Q48 59 35 57 Q48 55 50 36Z'][n.p]
 const fill=n.p===2||n.p===6
 const glint=Array.from({length:43},(_,i)=>'<circle cx="'+(12+i*31%76)+'" cy="'+(8+i*43%104)+'" r="'+(.45+(i%4)/5)+'" fill="#fff6d7" opacity=".62"/>').join('')
 return `<svg xmlns="http://www.w3.org/2000/svg" class="tip" viewBox="0 0 100 120" aria-hidden="true"><defs><clipPath id="${id}c"><path d="${d}"/></clipPath>${grad('g',[[0,'#301610',.47],[.09,'#fff',.19],[.2,'#fff',.01],[.42,'#fff',f===1?.17:.09],[.72,'#fff',0],[.92,'#240d06',.22],[1,'#fff',.25]])}${grad('v',[[0,'#fff',.23],[.22,'#fff',0],[.89,'#481f11',.1],[1,'#fff',.32]],'x2="0" y2="1"')}${grad('a',[[0,a],[.28,'#fff6cc'],[.42,a],[.57,a],[.73,'#fff6cc'],[1,a]],'x2="0" y2="1"')}</defs><g clip-path="${url('c')}"><path d="${d}" fill="${n.c}"/><path d="${d}" fill="${url('v')}"/><path d="${d}" fill="${url('g')}"/>${motif?'<path d="'+motif+'" stroke="'+(fill?a:url('a'))+'" stroke-width="'+(n.p===2?4:n.w)+'" fill="'+(fill?a:'none')+'"/>':''}${n.p===4?[36,55,74].map(y=>'<circle cx="50" cy="'+y+'" r="'+(+n.w+1)+'" fill="'+a+'"/>').join(''):''}${f===2?glint:''}<g class="reflection" opacity="${f===1?.15:.83}" fill="white"><ellipse cx="65" cy="34" rx="2.1" ry="11" transform="rotate(-10 65 34)"/><ellipse cx="67" cy="52" rx="1.3" ry="3"/><path d="M23 30Q17 65 21 98Q20 57 25 30Z" opacity=".6"/></g><path d="${d}" fill="none" stroke="#522612" stroke-opacity=".18" stroke-width="1.6"/></g></svg>`
 }
 return {shapes,patterns,finishes,svg}
})()
