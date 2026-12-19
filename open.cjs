const fs=require('fs'),assert=require('assert')
// Open course: no finish line, the bike can roll backward, and standing at the start with both brakes
// held does not flip the bike when the rider moves.
Function('assert',['linkage','air','physics'].map(n=>fs.readFileSync(n+'.js','utf8')).join('\n')+`
riderKg=75
for(let [name,k] of [['A',{KeyA:true}],['A+S',{KeyA:true,KeyS:true}],['A+W',{KeyA:true,KeyW:true}],['D',{KeyD:true}],['D+W',{KeyD:true,KeyW:true}]]){
 let q=new Rig(),tm=0;for(let i=0;i<1440&&!q.fail;i++){q.step(1/360,{...k,KeyQ:true,KeyE:true});tm=max(tm,abs(q.t))}
 console.log('起跑前雙煞',name,q.crash||'沒摔',(tm*57.3).toFixed(0)+'°');assert(!q.fail&&tm<.35,name+' 站著不應翻車')
}
let q=new Rig();q.place(20,3);let minv=0
for(let i=0;i<2160&&!q.fail;i++){q.step(1/360,{});minv=min(minv,q.v)}
console.log('24 m 坡上停踩最低速',(minv*3.6).toFixed(1),'km/h');assert(minv<-1,'坡上停住應倒退')
q=new Rig();for(let i=0;i<360*25&&!q.fail;i++)q.step(1/360,{ArrowUp:true})
console.log('全程踩踏 25 s',q.x.toFixed(1),'m');assert(!q.fail&&q.x>120,'應能騎超過 60 m')
`)(assert)
