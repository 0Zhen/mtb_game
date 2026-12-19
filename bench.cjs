const fs=require('fs'),assert=require('assert')
Function('assert','fs',['linkage','air','physics','drop'].map(n=>fs.readFileSync(n+'.js','utf8')).join('\n')+`
for(let h of [.05,.25,.50,1]){
 for(let d of [.15,.48,1.1]){
 tune[1]=tune[3]=d
 let e=experiment(h)
 assert(Math.abs(e.first/360-Math.sqrt(2*h/9.81))<.01)
 assert(e.samples.flat().every(Number.isFinite))
 console.log(h,d,e.first,...[...e.peak,...e.rebound,e.bounce,e.samples.at(-1)[1]].map(n=>n.toFixed(2)))
 }
}
`)(assert,fs)
