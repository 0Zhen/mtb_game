const fs=require('fs'),assert=require('assert')
Function('assert',['linkage','air','physics'].map(n=>fs.readFileSync(n+'.js','utf8')).join('\n')+`
for(let key of ['KeyQ','KeyE','ArrowDown']){
 let q=new Rig();q.place(-30,20/3.6);let pitch=q.t,peak=0,n=0
 while(q.v>1e-5&&n++<2000){
 q.step(1/360,{[key]:true});pitch=min(pitch,q.t);peak=max(peak,q.ax[1].u)
 if(key!='ArrowDown')assert(q.ax[key==='KeyQ'?1:0].brakeN===0)
 }
 assert(q.v<=1e-5&&!q.fail)
 console.log(key, (q.x+30).toFixed(2), (pitch*180/PI).toFixed(1),peak.toFixed(1))
 assert(abs(q.x+30-{KeyQ:6.20,KeyE:3.83,ArrowDown:3.43}[key])<.15,key)
 assert(abs(q.offset()[0])<.05,'騎士應留在車上')
}
`)(assert)
