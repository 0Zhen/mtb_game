const fs=require('fs'),assert=require('assert')
Function('assert','fs',fs.readFileSync('linkage.js','utf8')+fs.readFileSync('air.js','utf8')+fs.readFileSync('physics.js','utf8')+`
let a=['rear_mm,shock_mm,eye_mm,ratio,axle_dx_mm,rocker_deg']
for(let u=0;u<=120;u++){
 let b=solve(u)
 for(let e of [dist(P,b.a)-dist(P,A),dist(L,b.k)-dist(K,L),dist(b.k,b.a)-dist(K,A),dist(F,b.e)+b.s-190])assert(abs(e)<1e-6)
 assert(ratio(u)>0)
 a.push([u,b.s,190-b.s,1/ratio(u),b.dx,b.beta*180/PI].map(v=>v.toFixed(5)).join(','))
}
assert(abs(solve(120).s-45)<.001)
fs.writeFileSync('Linkage.csv',a.join('\\n'))
let r=new Rig()
for(let j=0;j<5400&&!r.fail;j++){
 r.step(1/360,{ArrowUp:j>720})
 if(j%360===0||r.fail)console.log([j,r.x,r.v,r.y,r.t,r.ax[0].u,r.ax[1].u,r.air].map(v=>v.toFixed(2)).join(' '))
 assert(Number.isFinite(r.y))
}
`)(assert,fs)
