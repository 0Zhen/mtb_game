const fs=require('fs'),assert=require('assert')
// Hold Space for 1.2 m, release at bike COM x = rel. No assist: clearing comes from the rider body model.
Function('assert',['linkage','air','physics','block'].map(n=>fs.readFileSync(n+'.js','utf8')).join('\n')+`
function run(rel){
 let q=new Rig()
 for(let i=0;i<6000&&!q.fail&&!q.clear;i++){q.step(1/360,{ArrowUp:true,Space:q.x>=rel-1.2&&q.x<rel});checkBlock(q)}
 if(q.clear)for(let i=0;i<1500&&!q.fail;i++)q.step(1/360,{ArrowUp:true})
 return q.clear&&!q.touched&&!q.fail?'clear':q.touched?q.touched+'碰到':q.crash||'未通過'
}
for(let size of blockSizes){
 box.size=size;let ok=[]
 for(let rel=4.4;rel<=5.6;rel+=.02)if(run(rel)==='clear')ok.push(+rel.toFixed(2))
 console.log(size,ok.length?ok[0]+'–'+ok.at(-1)+' m，'+ok.length+' 點':'無')
 if(size===.15){assert(ok.length>=15,'15 cm 窗口太窄');assert(ok[0]>=zone.release-.1&&ok.at(-1)<=zone.late+.05,'15 cm 窗口與提示區不符')}
 if(size===.2)assert(ok.length>=4,'20 cm 應可通過')
}
// Keyboard only: S to crouch, W 0.3 s to extend, S 0.6 s to tuck. Same physics as Space.
function keys(rel){
 let q=new Rig(),t0=null
 for(let i=0;i<6000&&!q.fail&&!q.clear;i++){
  let k={ArrowUp:true}
  if(q.x>=rel-1.2&&q.x<rel)k.KeyS=true
  else if(q.x>=rel){if(t0===null)t0=i;let a=(i-t0)/360;if(a<.3)k.KeyW=true;else if(a<.9)k.KeyS=true}
  q.step(1/360,k);checkBlock(q)
 }
 if(q.clear)for(let i=0;i<1500&&!q.fail;i++)q.step(1/360,{ArrowUp:true})
 return q.clear&&!q.touched&&!q.fail
}
box.size=.15;let wasd=0;for(let rel=4.4;rel<=5.6;rel+=.02)wasd+=keys(rel)?1:0
console.log('WASD 15 cm',wasd,'點');assert(wasd>=15,'純鍵盤應能跳過 15 cm')
box.size=.15;assert.notEqual(run(4.5),'clear','太早放開應失敗');assert.notEqual(run(5.6),'clear','太晚放開應失敗')
`)(assert)
