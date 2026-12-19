const fs=require('fs'),assert=require('assert')
Function('assert',['linkage','air','physics','drop'].map(n=>fs.readFileSync(n+'.js','utf8')).join('\n')+`
for(loadMode of ['empty','fixed','flex'])for(riderKg of [30,65,75,150])for(pitchDeg of [0,-12,12])for(let h of [.25,1]){
 let e=experiment(h)
 assert(e.samples.flat().every(Number.isFinite))
 if(!pitchDeg&&h===.25)console.log(loadMode,riderKg,e.top.toFixed(4),e.count,e.settle,e.peak.map(Math.round))
 if(Math.max(...e.samples.map(s=>Math.abs(s[3])))>60)console.log('extreme',loadMode,riderKg,pitchDeg,h)
}
`)(assert)
