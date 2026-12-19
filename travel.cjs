const fs=require('fs'),assert=require('assert');Function('assert',['linkage','air','physics','drop'].map(n=>fs.readFileSync(n+'.js','utf8')).join('\n')+`
for(let f of [stock,example]) for(let [forkMax,shockMax] of [[80,25],[95,32],[130,45]]){active={...f,forkMax,shockMax};rearMax=maxRear();let e=experiment(.6);console.log(forkMax,shockMax,rearMax,e.peak);assert(e.peak[1]<=forkMax+.001&&e.peak[0]<=rearMax+.001&&Math.max(...e.samples.map(a=>a[6]))<=shockMax+.001)}
`)(assert)
