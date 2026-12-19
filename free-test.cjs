const fs=require('fs'),assert=require('assert')
Function('assert',['linkage','air','physics','drop'].map(n=>fs.readFileSync(n+'.js','utf8')).join('\n')+`
for(let [forkMax,shockMax] of [[0,0],[250,100],[130,0],[0,45]]){
 active={...stock,reach:525,stack:700,stay:485,hta:60,forkMax,shockMax};setStay(active);rearMax=maxRear()
 assert(!checkFrame(active));let e=experiment(.25);assert(e.samples.flat().every(Number.isFinite))
 let q=new Rig();for(let i=0;i<720;i++)q.step(1/360,{ArrowUp:true})
 console.log(forkMax,shockMax,e.peak,q.x);assert(Number.isFinite(q.x))
}
`)(assert)
