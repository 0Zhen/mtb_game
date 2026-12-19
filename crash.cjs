const fs=require('fs'),assert=require('assert')
// Crash keeps simulating: bodies separate, stay finite and come to rest.
Function('assert',['linkage','air','physics','block'].map(n=>fs.readFileSync(n+'.js','utf8')).join('\n')+`
function after(q,sec){
 let top=0
 for(let i=0;i<sec*360;i++){q.step(1/360,{});top=max(top,q.p[1]-road(q.p[0]))}
 assert([q.x,q.y,q.t,...q.p,q.v,...q.q].every(Number.isFinite),'數值發散')
 return top
}
// 1. 方塊是地形：中立壓過 15 cm 不會摔；停踩、重心前移伸展撞 25 cm 會前翻，騎士往前飛
box.size=.15
let q=new Rig()
for(let i=0;i<6000&&!q.fail&&q.x<60;i++){q.step(1/360,{ArrowUp:true});checkBlock(q)}
console.log('15 cm 中立',q.crash||'沒摔',q.touched,q.x.toFixed(1))
assert(!q.crashed&&q.touched==='前輪'&&q.x>=60,'中立應能壓過 15 cm')
box.size=.25;q=new Rig()
for(let i=0;i<6000&&!q.fail;i++){q.step(1/360,q.x>7.2?{KeyD:true,KeyW:true}:q.x>6.5?{ArrowUp:true,KeyD:true,KeyW:true}:{ArrowUp:true});checkBlock(q)}
let top=after(q,8)
console.log('25 cm 前移',q.crash,'車 x',q.x.toFixed(2),'人 x',q.p[0].toFixed(2),'人最高',top.toFixed(2),'末速',q.v.toFixed(2),q.q.map(v=>v.toFixed(2)))
assert(['前翻','騎士落地'].includes(q.crash),q.crash)
assert(q.p[0]>box.x+1,'騎士應往前飛過方塊')
assert(abs(q.v)<.3&&hypot(...q.q)<.3,'應停下')
// 2. 高速前煞＋重心前移：前翻
q=new Rig();q.place(0,0)
for(let i=0;i<4000&&!q.fail;i++)q.step(1/360,q.x<6.5?{ArrowUp:true,KeyD:true}:{KeyE:true,KeyD:true,KeyS:true})
console.log('前煞',q.crash||'沒摔',q.x.toFixed(2),(q.t*57.3).toFixed(0))
if(q.crashed){after(q,8);console.log(' 停在 車',q.x.toFixed(2),'人',q.p[0].toFixed(2));assert(abs(q.v)<.3&&hypot(...q.q)<.3,'應停下')}
`)(assert)
