const fs=require('fs')
Function(['linkage','air','physics'].map(n=>fs.readFileSync(n+'.js','utf8')).join('\n')+`
for(riderKg of [30,50,75,100,150]){
 let q=new Rig();console.log("initial",q.ax.map(w=>w.u))
 for(let k=0;k<1080;k++)q.step(1/360,{})
 console.log(riderKg,q.ax.map(w=>w.u),solve(q.ax[0].u).s,q.vy,q.x,q.t)
}
`)()
