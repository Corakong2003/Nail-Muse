// Fictional demonstration only. Colours, looks, notes and history belong to this profile.
// Recipes use [palette index, pattern, finish, shape, accent hex]. A five-tip recipe repeats on the right.
window.NailProfile={
 id:'mira-demo-v1',name:'Mira',demo:true,shape:0,mirror:'assets/blush.webp',
 motto:'短甲，偏爱平整的细线。',note:'你喜欢细线的位置。这次把它画平，穿针织衫时就少一分勾挂。',
 evidence:['你说短一点打字很顺，平面细线愿意再做。短方圆是这次的试搭起点。','你欣赏偏侧的线条。金色和银色都值得试，暂时没有固定偏好。','墨绿来自一次聚会的选择。酒红和琥珀留在试色盘里，等你确认。'],
 palette:[['酒红','#681d24','试色'],['裸杏','#deb39e','日常底色候选'],['乳白','#f2e5d4','试色'],['橄榄','#777039','试色'],['松绿','#42482a','聚会选过'],['烟灰','#a29a95','探索中'],['琥珀','#ae621d','仅有兴趣线索']],
 details:[['偏侧细线',[1,1],'保留线条的位置，把金属丝换成平绘。'],['透色留白',[1,2,0,0,'#626529'],'试着把橄榄绿收在指尖，让底色透出来。'],['柔光甲面',[0,0,1],'同一支酒红，换成柔光会更喜欢吗？']],
 categories:[['Signature','个人风格'],['The Edit','趋势探索'],['The Occasion','特别场合']],
 looks:[
 {id:'pine',en:'Pine Line',cn:'松针金线',photo:'assets/pine.webp',cat:0,tags:'墨绿 绿色 橄榄 金色 细线 短方圆',why:'沿用你喜欢的偏侧细线，让松绿和透裸交替。金线只画在甲面，保留平整的手感。',recipe:[[4],[1,1],[4],[1,1],[4],[4],[1,1],[4],[1,1],[4]]},
 {id:'rain',en:'Silver Rain',cn:'烟雨银弧',photo:'assets/rain.webp',cat:1,tags:'灰色 烟灰 银色 弧线 冷调',why:'沿用短甲，把左手无名指的细线换成一小段银弧。先试银色，看看你更在意线的位置还是金属的颜色。',recipe:[[5],[5],[5],[5,3,0,0,'#d7dce2'],[5],[5],[5],[5],[5],[5]]},
 {id:'wine',en:'After Hours',cn:'晚宴酒红',photo:'assets/wine.webp',cat:2,tags:'红色 酒红 晚宴 金线',why:'晚餐灯光下，深酒红衬一枚裸色。把细线留在无名指，和金色戒指呼应。',recipe:[[0],[0],[0],[1,1],[0]]},
 {id:'edge',en:'Olive Tip',cn:'橄榄细法式',photo:'assets/edge.webp',tags:'绿色 橄榄 法式 裸色',why:'把深色收在指尖，短甲也能留出足够的透色。',recipe:Array.from({length:5},()=>[1,2,0,0,'#64642b'])},
 {id:'amber',en:'Amber Glass',cn:'琥珀糖',photo:'assets/amber.webp',tags:'棕色 琥珀 蜂蜜 亮面',why:'琥珀还在探索中。先用薄涂的蜜糖色感受暖调，试搭以近似色表示。',recipe:[[6],[6],[6],[6],[6]]},
 {id:'blush',en:'Bare Silk',cn:'裸色绸光',photo:'assets/blush.webp',tags:'裸色 粉色 短甲 日常 纯色',why:'把图案全部留白，单独比较短甲的轮廓与柔和反光。',recipe:[[1],[1],[1],[1],[1]]}],
 issue:['pine','rain','wine'],
 reports:[{date:'2026.04',en:'A finer line',title:'把金属线画得更细',text:'观察线条的宽度、位置和凸起程度。对经常打字的人，可以保留反光，把立体金属丝换成平绘。',ids:['rain','pine']},{date:'2026.03',en:'The quiet edge',title:'短甲上的窄法式',text:'在相同长度下比较整面深色和细边。想保留自然甲床时，可以先缩窄指尖的色带。',ids:['edge','blush']}],
 seed:{ratings:{rain:'want',amber:'admire'},wear:[{name:'松针 · 聚会原款',date:'2026-04-04',note:'第十二天，打字顺手。短甲和平面细线愿意再做。',repeat:'愿意复做'}]}
}
