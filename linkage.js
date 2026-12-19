// mm, bottom bracket origin. Flex stay represented by a virtual joint at the axle.
const hypot=Math.hypot,angle=65.4*Math.PI/180,cs=Math.cos(angle),sn=Math.sin(angle)
const A=[-Math.sqrt(435**2-41**2),41],B=[A[0]+1183,41],P=[4,72],L=[8,248],K=[-67,265],J=[-45.148422621,260],F=[163,406]
const dist=(a,b)=>hypot(a[0]-b[0],a[1]-b[1]),phase=(a,b)=>Math.atan2(a[1]-b[1],a[0]-b[0])
const stock={A,P,L,K,J,F,reach:445,stack:601,hta:65.4,stay:435,forkMax:130,shockMax:45}
const offset0=(B[0]-445)*sn-(601-41)*cs
function dims(f=active){
 let t=f.hta*Math.PI/180,dx=Math.cos(t),dy=Math.sin(t)
 let front=f.reach+((f.stack-41)*dx+offset0)/dy
 return {t,dx,dy,front,base:front-f.A[0]}
}
function setStay(f){f.A=[-Math.sqrt(f.stay**2-41**2),41]}
let active=stock
function solve(u,frame=active){
 let {A,P,L,K,J,F}=frame
 let y=41+u,a=[P[0]-Math.sqrt(dist(A,P)**2-(y-P[1])**2),y]
 let r=dist(L,K),d=dist(a,L),t=phase(a,L)-Math.acos((d*d+r*r-dist(A,K)**2)/(2*d*r))
 let k=[L[0]+r*Math.cos(t),L[1]+r*Math.sin(t)],beta=t-phase(K,L)
 beta=Math.atan2(Math.sin(beta),Math.cos(beta))
 let p=phase(J,L)+beta,j=[L[0]+dist(L,J)*Math.cos(p),L[1]+dist(L,J)*Math.sin(p)]
 let l=dist(F,j),q=(dist(F,J)-190)/l,e=j.map((v,i)=>v+(F[i]-v)*q)
 return {a,k,j,e,beta,s:dist(F,J)-l,dx:a[0]-A[0]}
}
function ratio(u,frame=active){let lo=Math.max(0,u-.05),hi=Math.min(120,u+.05);return (solve(hi,frame).s-solve(lo,frame).s)/(hi-lo)}
function fork(v,f=active){let d=dims(f);return [d.front-d.dx*v,41+d.dy*v]}
function clampFork(a,f){let d=dims(f);return Math.min(f.forkMax,Math.max(0,(d.front-a[0])*d.dx+(a[1]-41)*d.dy))}
function checkFrame(f){
 const dim=dims(f)
 if(!Number.isFinite(dim.base)||dim.base<740)return '前後輪重疊，請增加軸距'
 if(dim.front<=158.44)return '重心超出前軸'
 if((f.stack-41)/dim.dy<=95+f.forkMax)return '前叉壓縮空間不足，請增加 Stack 或縮短行程'
 const zero=solve(0,f)
 if(!Number.isFinite(zero.s)||dist(zero.k,f.K)>.01||dist(zero.a,f.A)>.01)return '初始位置無法閉合，請調整 K 或 P'
 if(dist(f.J,f.F)<190)return '延長件空間不足'
 for(let n=0;n<=480;n++){
  let u=n/4,g=solve(u,f),j=ratio(u,f)
  if(!Number.isFinite(g.s)||!Number.isFinite(j))return u+' mm 連桿無法閉合'
  if(dist(g.a,fork(clampFork(g.a,f),f))<740)return '壓縮時前後輪重疊'
  if(n>0&&g.s>=f.shockMax)break
  if(g.s<-.001)return u+' mm 後避震行程超出範圍'
  if(j<.08||j>1.25)return u+' mm 傳動比超出本模型的求解範圍'
 }
 return ''
}
function axleSlope(u){
 const d=u+41-active.P[1]
 return d/Math.sqrt(dist(active.A,active.P)**2-d*d)
}
const example={...stock,J:[-38,260],P:[15,85]}

function maxRear(f=active){
 if(!f.shockMax)return 0
 let low=0,high=120
 if(solve(high,f).s<=f.shockMax+1e-6)return high
 for(let k=0;k<32;k++){
  let u=(low+high)/2
  if(solve(u,f).s>f.shockMax)high=u;else low=u
 }
 return low
}
let rearMax=maxRear()
