const fs=require('fs'),assert=require('assert')
// Manual: coast, then throw the hips back with legs extended (A+W 0.3 s), then hold A. Front wheel must come up and balance angle
// with hips fully back must be a real manual angle (15–25°).
Function('assert',['linkage','air','physics'].map(n=>fs.readFileSync(n+'.js','utf8')).join('\n')+`
riderKg=75
let rear=solve(0).a.map(v=>v/1000),hx=RIDER.home[0]+RIDER.reach[0],th=0
for(;th<1.2;th+=.001){let C=cos(th),S=sin(th),x=0
 for(let [a,b,m] of [[BIKE.com[0]-rear[0],BIKE.com[1]-rear[1],BIKE.kg],[hx-rear[0],RIDER.home[1]-rear[1],riderKg]])x+=m*(a*C-b*S)
 if(x<=0)break}
console.log('manual 平衡角',(th*57.3).toFixed(1)+'°');assert(th>15/57.3&&th<25/57.3)
let q=new Rig(),up=0,best=0;q.place(-40,0)
for(let i=0;i<360*6&&!q.fail;i++){
 let t=i/360,k=t<3?{ArrowUp:true}:t<3.3?{KeyA:true,KeyW:true}:{KeyA:true}
 q.step(1/360,k)
 if(q.ax[1].Fz<1&&q.ax[0].Fz>1){up+=1/360;best=max(best,up)}else up=0
}
console.log('前輪離地最長',best.toFixed(2)+' s');assert(best>.3,'manual 應能拉起前輪')
`)(assert)
