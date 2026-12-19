let dropMode=false,height=.25
const settings=h=>JSON.stringify({air,tune,psi,active,h,riderKg,loadMode,pitchDeg})
function experiment(h){
 const empty=loadMode==='empty',flex=loadMode==='flex',kg=totalKg(),m=flex?13:kg,I=3.6+(m-13)*.379
 const H=empty||flex?.16:.62,dt=1/1440,D=dims(),span=[active.A[0],D.front].map(x=>x/1000-.15844)
 let t=pitchDeg*PI/180,y=.37+h+H*cos(t)-min(...span.map(x=>x*sin(t))),v=0,w=0,z=y,vz=0
 const caps=[rearMax,active.forkMax],u=[0,0],loads=[0,0],gaps=[0,0],hits=[0,0],locked=[false,false]
 // Tabulate suspension force along each axle path. Tire and damper act in series.
 const tables=caps.map((cap,i)=>Array.from({length:401},(_,k)=>{
 let a=cap*k/400,p=i?fork(a):solve(a).a
 return [(p[0]-158.44)/1000,(p[1]-41)/1000,i?springForce(1,a):springForce(0,solve(a).s)*ratio(a),i?1:ratio(a)/factor]
 }))
 let tipped=false,samples=[],peak=[0,0],first=-1,peakAt=[0,0],bounce=0,top=0,count=0,flying=false,last=0
 for(let j=0;j<=4320;j++){
 if(abs(t)>1.04){tipped=true;if(j%4===0)samples.push([j*dt,...samples.at(-1).slice(1)]);continue}
 let C=cos(t),S=sin(t),F=0,M=0
 for(let i=0;i<2;i++){
 let cap=caps[i],kT=58000*psi[i]/(i?21:24),a=0,b=cap,rx,N,x
 for(let n=0;n<17;n++){
 x=(a+b)/2
 let p=x*400/(cap||1),k=min(399,floor(p)),l=tables[i][k],r=tables[i][k+1],at=d=>mix(l[d],r[d],p-k)
 let X=at(0),Y=at(1)-H,def=.37-y-X*S-Y*C
 rx=X*C-Y*S
 let rate=max(.35,((r[1]-l[1])*C+(r[0]-l[0])*S)*400000/(cap||1))
 let du=(x-u[i])*.001/dt
 let damper=2*sqrt(spring[i]*44)*at(3)**2*tune[2*i+(du>0?0:1)]*du
 N=max(0,kT*def+max(0,def-.032)*240000)
 gaps[i]=max(0,-def)
 if(N*rate>at(2)+damper)a=x;else b=x
 }
 u[i]=x<.002?0:x;loads[i]=N;F+=N;M+=N*rx
 if(cap&&x>=cap-.01&&!locked[i]){hits[i]++;locked[i]=true}
 if(x<cap-1)locked[i]=false
 if(x>peak[i]){peak[i]=x;peakAt[i]=floor(j/4)}
 }
 let gap=min(...gaps)
 if(first<0&&F>0)first=Math.ceil(j/4)
 if(first>=0){
 bounce=max(bounce,v);top=max(top,gap)
 if(!flying&&gap>.001){count++;flying=true}
 if(F>0)flying=false
 if(abs(v)>.02||abs(w)>.04||flex&&abs(vz)>.02||!F)last=j
 }
 if(j%4===0)samples.push([j*dt,y,v,t*180/PI,...u,solve(u[0]).s,...loads,clamp((y-z)/.16),gap*1000,kg])
 if(flex){
 let d=y-z,leg=riderKg*(125*d+18*(v-vz)+1400*max(0,d-.16))
 vz+=dt*(leg/riderKg-9.81);z+=dt*vz;F-=leg
 }
 v+=dt*(F/m-9.81);y+=dt*v;w+=dt*M/I;t+=dt*w
 }
 const rebound=peak.map((p,i)=>p-min(...samples.slice(peakAt[i]).map(s=>s[i+4])))
 return {tipped,samples,first,peak,rebound,bounce,peakAt,h,settings:settings(h),empty,H,kg,top,count,hits,settle:tipped?"翻覆，停止計算":last>4032?'超過觀測期':((last/4-first)/360).toFixed(2)+' s'}
}
