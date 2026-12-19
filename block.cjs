const fs=require('fs')
Function(['linkage','air','physics','block'].map(n=>fs.readFileSync(n+'.js','utf8')).join('\n')+`
for(let at of [0,3,3.5,4,4.25,4.5,4.75,5,5.25,5.5,6]){
 let q=new Rig(),jump=false
 for(let i=0;i<6000&&!q.fail;i++){
 if(at&&!jump&&q.x>=at){if(!q.air)q.jump=.31;jump=true}
 q.step(1/360,{ArrowUp:true});checkBlock(q)
 }
 console.log(at,q.x.toFixed(2),q.hit||q.clear)
}
`)()
