const {sin,cos,abs,sqrt,min,max,exp,floor,atan2,PI}=Math,tau=PI*2,clamp=(x,a=0,b=1)=>max(a,min(b,x)),mix=(a,b,t)=>a+(b-a)*t
function road(x){
 if(typeof challenge!=="undefined"&&challenge&&x<7.6)return 0
 let h=0
 for(let [at,height,width] of [[4,.062,.17],[5,.09,.24],[6,.065,.22],[11,.16,.85],[12.7,.14,.67],[14.4,.17,.85],[34,.095,.5],[35,.11,.52],[36,.1,.5]])if(abs(x-at)<4*width)h+=height*exp(-(((x-at)/width)**2))
 let d=x-24
 if(d>=-5&&d<=5)h+=.68*(d<0?((d+5)/5)**2:1-(d/5)**2*(3-2*d/5))
 return h+1.28*(clamp((x-39)/6)-clamp((x-47)/8))
}
function tire(x){
 let y=road(x)+.37
 for(let i=-5;i<=5;i++){let d=i*.048;y=max(y,road(x+d)+sqrt(.37**2-d*d))}
 return y
}
const tune=[.26,.48,.25,.46],psi=[24,21]
const factor=ratio(34),spring=[466/(solve(34).s*.001*factor),397*sn/.027]
class Rig{
 constructor(){
 this.loss=0;this.roll=0;this.x=0;this.v=0;this.y=.961;this.vy=0;this.t=.008;this.L=0;this.hip=0;this.bend=0;this.crank=0;this.charge=0;this.jump=0;this.air=0;this.fail=false
 Object.assign(this,staticPose())
 }
 step(dt,keys){
 if(this.fail)return
 let push=keys.KeyW||this.jump>0&&this.jump<.1,press=keys.KeyS||this.jump>=.1
 this.hip+=((+!!keys.KeyD-!!keys.KeyA)-this.hip)*dt*8
 this.bend+=((press?1:push?-.65:0)-this.bend)*dt*10
 this.charge=clamp(this.charge+(press?3:-1.7)*dt)
 let brakes=[keys.KeyQ||keys.ArrowDown,keys.KeyE||keys.ArrowDown],brake=brakes.some(Boolean), pedal=keys.ArrowUp&&!brake
 const {dx:cs,dy:sn}=dims()
 let force=0,torque=0,forward=0,C=cos(this.t),S=sin(this.t),h=.62-.105*this.bend,xg=.19*this.hip-.028*this.bend
 for(let i=0;i<2;i++){
 let w=this.ax[i],cap=i?active.forkMax:rearMax
 const gap=u=>{
 let [a,b]=i?fork(u):solve(u).a,x=(a-158.44)/1000-xg,y=(b-41)/1000-h
 w.rx=x*C-y*S;w.ry=x*S+y*C
 return (this.dropping?.37:tire(this.x+w.rx))-this.y-w.ry
 }
 // Series tire and suspension. Local linearization of axle motion and damper.
 let raw=gap(0),old=w.u,off=gap(old),j=i?1:ratio(old)
 let slope=(tire(this.x+w.rx+.025)-tire(this.x+w.rx-.025))/.05
 let dx=i?-cs:axleSlope(old),dy=i?sn:1
 let rate=max(.32,(dy*C+dx*S)-slope*(dx*C-dy*S))
 let pressure=psi[i]/(i?21:24),kt=58000*pressure
 let prevS=i?old:solve(old).s
 let drive=springForce(i,prevS)*j/rate
 let damping=2*sqrt(spring[i]*44)*tune[i*2+(off*kt>drive?0:1)]/(i?1:factor)
 let delta=(off*kt-drive)/(rate*kt+damping*j*j/(rate*dt)+spring[i]*j*j/rate)
 let u=clamp(old+1000*delta,0,cap),excess=max(0,gap(u))
 let s=(i?u:solve(u).s)*.001,ds=(s-prevS*.001)/dt
 let Fz=min(15000,kt*excess+max(0,excess-.032)*240000)
 this.loss+=damping*ds*ds*dt
 let rolling=Fz*(.011+.013/pressure**1.5+.009*abs(slope)*pressure)
 this.roll+=rolling*this.v*dt
 forward-=rolling
 let mu=.89*clamp(1-1.7*max(0,.88-psi[i]/(i?21:24))**2,.28,1)
 w.lever=brakes[i]?min(1,(w.lever||0)+dt/.18):0
 let Fx=clamp(brakes[i]?-(i?370:210)*w.lever:pedal&&!i?min(290,1150/max(1,this.v)):0,-mu*Fz,mu*Fz)
 if(brake)Fx=max(Fx,-this.v*(13+riderKg)/dt*(brakes[0]&&brakes[1]?(i?370:210)/580:1))
 w.braking=!!brakes[i];w.brakeN=max(0,-Fx)
 force+=Fz;forward+=Fx-Fz*slope
 torque+=w.rx*Fz-(w.ry-.37)*Fx+w.ry*slope*Fz
 Object.assign(w,{u,s,Fz,excess,raw,j})
 }
 if(this.jump>0)this.jump=max(0,this.jump-dt)
 if(push&&!press&&this.charge>.1&&force>1){this.vy+=1.4+this.charge*1.8+(this.jump>0&&typeof challenge!=="undefined"&&challenge?1.45:0);this.L-=24*this.hip;this.charge=0}
 this.air=force<1?this.air+dt:0
 if(force>0)torque-=this.L*min(48,force/500+max(0,force-2500)/300)
 this.L+=torque*dt;this.t+=dt*this.L/(32*(13+riderKg)/88-4.2*this.bend+2*this.hip**2)
 this.vy+=dt*(force/(13+riderKg)-9.81);this.y+=dt*this.vy
 this.v=clamp(this.v+dt*(forward/(13+riderKg)-(.42-.09*this.bend-.04*this.hip)*this.v**2/(13+riderKg)),0,14)
 this.x+=dt*this.v
 if(pedal&&!this.air)this.crank=(this.crank+dt*this.v/.74/tau)%1
 if(abs(this.t)>1.16&&force>1||this.y<road(this.x)||this.x>=60)this.fail=true
 }
}

// Balance vertical load, pitch moment and tire deflection at standstill.
function staticPose(){
 let t=0,y=.99,u=[0,0],load=[0,0],z=[0,0]
 for(let k=0;k<12;k++){
  let C=cos(t),S=sin(t)
  let pts=[solve(u[0]).a,fork(u[1])].map(([a,b])=>[a/1000-.15844,b/1000-.661])
  let [l,r]=pts.map(([x,h])=>x*C-h*S)
  let f=clamp(-l/(r-l))
  for(let i=0;i<2;i++){
   load[i]=totalKg()*9.81*(i?f:1-f)
   let kt=58000*psi[i]/(i?21:24)
   let def=min(.032,load[i]/kt)+max(0,load[i]-kt*.032)/(kt+240000)
   let rate=i?dims().dy*C-dims().dx*S:C+axleSlope(u[i])*S
   let lo=0,hi=i?active.forkMax:rearMax
   for(let j=0;j<24;j++){
    let mid=(lo+hi)/2
    let force=i?springForce(1,mid):springForce(0,solve(mid).s)*ratio(mid)
    if(force<load[i]*rate)lo=mid;else hi=mid
   }
   u[i]=(lo+hi)/2
   z[i]=.37-def-pts[i][0]*S-pts[i][1]*C
  }
  y=(z[0]+z[1])/2;t+=(z[1]-z[0])/(r-l)
 }
 return {y,t,ax:u.map((v,i)=>({u:v,Fz:load[i]}))}
}
