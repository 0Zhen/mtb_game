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
// Bike and rider are separate bodies. Frame coordinates in m, BB origin, X forward, Y up.
// Bike COM and pitch inertia are estimates. Rider is a point mass held by hands and feet.
const BIKE={kg:13,I:1.8,com:[.20,.30]}
// Limbs: PD actuator toward a target offset from home, with force limits in body weights.
// reach/height: limb range from home (back, forward) and (down, up). Stops are stiff beyond it.
// Rider body pitch: inertia kg·m² per kg. Hands and feet apply a torque between rider and bike toward a relative
// angle: lean back → bike nose up to tilt[1] rad, lean forward → nose down to tilt[0]. torque: limit N·m per kg.
// speed: max target speed, m/s. sink: max lowering speed unless the rider body rises faster than rise m/s. Space: hold to crouch, release to extend (pop s) then tuck the bike up until a wheel lands (tuck s at most).
const RIDER={home:[.1512,.7236],reach:[-.28,.24],height:[-.28,.14],hz:3,zeta:.8,push:2,pull:.8,side:1,stop:150000,stopDamp:2500,move:.05,speed:3.5,sink:1.5,rise:.5,pop:.3,tuck:.8,
 inertia:.14,tilt:[.3,.35],tiltHz:4,tiltZeta:.7,torque:2.4,tiltStop:.6}
// Crash contacts. Frame points in mm (BB, saddle, bar); rider points in m, bike frame: x, y, radius.
// Stiffness N/m, damping N·s/m, friction coefficients; spin: angular velocity decay 1/s.
const CRASH={frame:[[0,0],[-125,440],[430,560]],rider:[[.25,1.35,.12],[-.05,.8,.15],[.18,.4,.08],[0,.05,.06],[.43,.58,.05]],
 bikeK:60000,bikeC:800,roll:.04,scrape:.5,bodyK:25000,bodyC:900,skin:.6,spin:.4}
class Rig{
 constructor(){
 this.loss=0;this.roll=0;this.x=0;this.v=0;this.vy=0;this.w=0;this.hip=0;this.bend=0;this.crank=0;this.air=0;this.fail=false
 this.aim=[0,0];this.aimV=[0,0];this.pop=0;this.tuck=0;this.crouched=false;this.limb=[0,0]
 let s=staticPose(),c=comFrame(),C=cos(s.t),S=sin(s.t),rot=([a,b])=>[a*C-b*S,a*S+b*C]
 // staticPose gives the combined COM height. Place bike and rider around it.
 let o=rot(c);this.t=s.t;this.ax=s.ax
 let b=rot(BIKE.com),h=rot(RIDER.home)
 this.y=s.y-o[1]+b[1];this.x=-o[0]+b[0]
 this.p=[this.x-b[0]+h[0],this.y-b[1]+h[1]];this.q=[0,0];this.phi=this.t;this.pw=0
 }
 // Frame point in mm to world m.
 world([a,b]){
  let C=cos(this.t),S=sin(this.t),x=a/1000-BIKE.com[0],y=b/1000-BIKE.com[1]
  return [this.x+x*C-y*S,this.y+x*S+y*C]
 }
 origin(){return this.world([0,0])}
 // Move bike and rider together to bike COM x, forward speed v.
 place(x,v=this.v){this.p[0]+=x-this.x;this.q[0]+=v-this.v;this.x=x;this.v=v}
 // Rider offset from home in the bike frame, m.
 offset(){
  let C=cos(this.t),S=sin(this.t),dx=this.p[0]-this.x,dy=this.p[1]-this.y
  return [dx*C+dy*S+BIKE.com[0]-RIDER.home[0],-dx*S+dy*C+BIKE.com[1]-RIDER.home[1]]
 }
 step(dt,keys){
 if(this.fail){if(this.crashed)this.crashStep(dt);return}
 const R=RIDER,mr=riderKg,mb=BIKE.kg,g=9.81
 // Body target from WASD. Space: hold to crouch, release to extend.
 if(keys.Space){this.crouched=true;this.pop=this.tuck=0}
 else if(this.crouched){this.crouched=false;this.pop=R.pop}
 if(this.pop>0){this.pop=max(0,this.pop-dt);if(!this.pop||this.offset()[1]>R.height[1]-.01){this.pop=0;this.tuck=R.tuck}}
 else if(this.tuck>0){this.tuck=max(0,this.tuck-dt);if(this.tuck<R.tuck-.1&&this.ax.some(w=>w.Fz>0))this.tuck=0}
 let goal=[!!keys.KeyD-!!keys.KeyA,!!keys.KeyW-!!keys.KeyS]
 if(keys.Space||this.tuck>0)goal[1]=-1;else if(this.pop>0)goal[1]=1
 goal=[clamp(goal[0],-1,1)*(goal[0]>0?R.reach[1]:-R.reach[0]),clamp(goal[1],-1,1)*(goal[1]>0?R.height[1]:-R.height[0])]
 // Lowering is slow from a stand, fast while the rider is rising: that is pulling the bike up (tuck).
 let rising=this.q[1]>R.rise||this.tuck>0
 for(let k=0;k<2;k++){this.aimV[k]=clamp((goal[k]-this.aim[k])/R.move,k&&!rising?-R.sink:-R.speed,R.speed);this.aim[k]+=this.aimV[k]*dt}
 let brakes=[keys.KeyQ||keys.ArrowDown,keys.KeyE||keys.ArrowDown],brake=brakes.some(Boolean),pedal=keys.ArrowUp&&!brake
 const {dx:cs,dy:sn}=dims()
 let force=0,torque=0,forward=0,C=cos(this.t),S=sin(this.t)
 for(let i=0;i<2;i++){
 let w=this.ax[i],cap=i?active.forkMax:rearMax
 const gap=u=>{
 let [a,b]=i?fork(u):solve(u).a,x=a/1000-BIKE.com[0],y=b/1000-BIKE.com[1]
 w.rx=x*C-y*S;w.ry=x*S+y*C
 return tire(this.x+w.rx)-this.y-w.ry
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
 if(brake)Fx=max(Fx,-this.v*(mb+mr)/dt*(brakes[0]&&brakes[1]?(i?370:210)/580:1))
 w.braking=!!brakes[i];w.brakeN=max(0,-Fx)
 force+=Fz;forward+=Fx-Fz*slope
 torque+=w.rx*Fz-(w.ry-.37)*Fx+w.ry*slope*Fz
 Object.assign(w,{u,s,Fz,excess,raw,j})
 }
 // Limb force on the rider, bike frame. Gravity feedforward + PD, then limits, then stops.
 let dX=this.p[0]-this.x,dY=this.p[1]-this.y
 let f=[dX*C+dY*S,-dX*S+dY*C],fv=[this.q[0]-this.v,this.q[1]-this.vy]
 let fd=[fv[0]*C+fv[1]*S+this.w*f[1],-fv[0]*S+fv[1]*C-this.w*f[0]]
 let home=[RIDER.home[0]-BIKE.com[0],RIDER.home[1]-BIKE.com[1]],e=[home[0]+this.aim[0]-f[0],home[1]+this.aim[1]-f[1]]
 let wn=tau*R.hz,kp=mr*wn*wn,kd=2*R.zeta*mr*wn
 let F=[S*mr*g+kp*e[0]+kd*(this.aimV[0]-fd[0]),C*mr*g+kp*e[1]+kd*(this.aimV[1]-fd[1])]
 F=[clamp(F[0],-R.side*mr*g,R.side*mr*g),clamp(F[1],-R.pull*mr*g,R.push*mr*g)]
 let lims=[R.reach,R.height]
 for(let k=0;k<2;k++){
  let rel=f[k]-home[k],over=rel<lims[k][0]?rel-lims[k][0]:rel>lims[k][1]?rel-lims[k][1]:0
  if(over)F[k]+=-R.stop*over-R.stopDamp*fd[k]
 }
 this.limb=F
 let Fw=[F[0]*C-F[1]*S,F[0]*S+F[1]*C]
 // Reaction on the bike acts along a line through the rider point mass.
 torque-=dX*Fw[1]-dY*Fw[0]
 // Hands and feet torque between rider body and bike.
 let Ir=R.inertia*mr,red=BIKE.I*Ir/(BIKE.I+Ir),tw=tau*R.tiltHz,n=this.aim[0]/(this.aim[0]>0?R.reach[1]:-R.reach[0])
 let rel=this.t-this.phi,relw=this.w-this.pw,goalT=-n*(n>0?R.tilt[0]:R.tilt[1])
 let Tq=clamp(red*tw*tw*(goalT-rel)-2*R.tiltZeta*red*tw*relw,-R.torque*mr,R.torque*mr)
 if(abs(rel)>R.tiltStop)Tq-=5000*(rel-Math.sign(rel)*R.tiltStop)+40*relw
 torque+=Tq;this.pw-=Tq*dt/Ir;this.phi+=this.pw*dt
 let off=this.offset()
 this.hip=off[0]/.135;this.bend=-off[1]/.117
 let crouch=clamp(this.bend,-.65,1),lean=clamp(this.hip,-1,1)
 let drag=(.42-.09*crouch-.04*lean)*this.q[0]*abs(this.q[0])
 this.air=force<1?this.air+dt:0
 // Ground contact pitch damping, carried over from the single-body model.
 if(force>0)torque-=this.w*BIKE.I*min(48,force/500+max(0,force-2500)/300)
 this.w+=torque*dt/BIKE.I;this.t+=this.w*dt
 this.vy+=dt*((force-Fw[1])/mb-g);this.y+=dt*this.vy
 this.v=clamp(this.v+dt*(forward-Fw[0])/mb,0,14);this.x+=dt*this.v
 this.q[0]+=dt*(Fw[0]-drag)/mr;this.q[1]+=dt*(Fw[1]/mr-g)
 this.p[0]+=dt*this.q[0];this.p[1]+=dt*this.q[1]
 if(pedal&&!this.air)this.crank=(this.crank+dt*this.v/.74/tau)%1
 if(this.p[1]<road(this.p[0])+.25)this.wreck('騎士落地')
 else if(abs(this.t)>1.16&&force>1)this.wreck(this.t>0?'後翻':'前翻')
 else if(this.y<road(this.x))this.wreck('車身觸地')
 if(this.x>=60)this.fail=true
 }
 // Crash: timing stops, rider lets go, both bodies keep moving as rigid bodies until they come to rest.
 wreck(reason){
  if(this.fail)return
  this.crash=reason;this.fail=this.crashed=true
  this.t0=this.t;this.phi0=this.phi;this.p0=[...this.p];this.O0=this.origin()
  let C=cos(this.t),S=sin(this.t),dX=this.p[0]-this.x,dY=this.p[1]-this.y
  let f=[dX*C+dY*S+BIKE.com[0],-dX*S+dY*C+BIKE.com[1]]
  // Rider contact points in the bike frame at the moment of the crash: head, hip, knee, foot, hand. m.
  this.limbs=CRASH.rider.map(([x,y,rad])=>{let a=x-f[0],b=y-f[1];return [a*C-b*S,a*S+b*C,rad]})
 }
 crashStep(dt){
  const K=CRASH,mb=BIKE.kg,mr=riderKg,g=9.81,Ir=RIDER.inertia*mr,block=typeof challenge!=='undefined'&&challenge
  // Penalty contact at point pt (world), point velocity vel. Normal from the road slope, regularized friction.
  const hit=(pt,vel,d,n,k,c,mu,slip)=>{
   let vn=vel[0]*n[0]+vel[1]*n[1],N=max(0,k*d-c*vn)
   let tx=n[1],ty=-n[0],vt=vel[0]*tx+vel[1]*ty,Ft=-clamp(vt*slip,-mu*N,mu*N)
   return [N*n[0]+Ft*tx,N*n[1]+Ft*ty]
  }
  const ground=(x,h)=>{let s=(road(x+.02)-road(x-.02))/.04,l=hypot(s,1);return [h,[-s/l,1/l]]}
  const toBox=(pt,rad)=>{
   if(!block)return null
   let qx=clamp(pt[0],box.x,box.x+box.size),qy=clamp(pt[1],0,box.size),d=hypot(pt[0]-qx,pt[1]-qy)
   return d<rad&&d>1e-6?[rad-d,[(pt[0]-qx)/d,(pt[1]-qy)/d]]:null
  }
  // Bike
  let F=[0,-mb*g],T=0
  const apply=(pt,f,c,acc)=>{acc.F[0]+=f[0];acc.F[1]+=f[1];acc.T+=(pt[0]-c[0])*f[1]-(pt[1]-c[1])*f[0]}
  let bike={F,T:0}
  for(let [p,rad,wheel] of [[solve(this.ax[0].u).a,.37,1],[fork(this.ax[1].u),.37,1],...K.frame.map(p=>[p,.03,0])]){
   let pt=this.world(p),r=[pt[0]-this.x,pt[1]-this.y],vel=[this.v-this.w*r[1],this.vy+this.w*r[0]]
   let gd=wheel?ground(pt[0],tire(pt[0])-pt[1]):ground(pt[0],road(pt[0])+rad-pt[1])
   if(gd[0]>0)apply(pt,hit(pt,vel,gd[0],gd[1],K.bikeK,K.bikeC,wheel?K.roll:K.scrape,800),[this.x,this.y],bike)
   let bx=toBox(pt,rad);if(bx)apply(pt,hit(pt,vel,bx[0],bx[1],K.bikeK,K.bikeC,.3,800),[this.x,this.y],bike)
  }
  // Rider
  let rider={F:[0,-mr*g],T:0},dphi=this.phi-this.phi0,C=cos(dphi),S=sin(dphi)
  for(let [a,b,rad] of this.limbs){
   let r=[a*C-b*S,a*S+b*C],pt=[this.p[0]+r[0],this.p[1]+r[1]],vel=[this.q[0]-this.pw*r[1],this.q[1]+this.pw*r[0]]
   let gd=ground(pt[0],road(pt[0])+rad-pt[1])
   if(gd[0]>0)apply(pt,hit(pt,vel,gd[0],gd[1],K.bodyK,K.bodyC,K.skin,1500),this.p,rider)
   let bx=toBox(pt,rad);if(bx)apply(pt,hit(pt,vel,bx[0],bx[1],K.bodyK,K.bodyC,K.skin,1500),this.p,rider)
  }
  this.v+=dt*bike.F[0]/mb;this.vy+=dt*bike.F[1]/mb;this.w=(this.w+dt*bike.T/BIKE.I)*(1-dt*K.spin)
  this.x+=dt*this.v;this.y+=dt*this.vy;this.t+=dt*this.w
  this.q[0]+=dt*rider.F[0]/mr;this.q[1]+=dt*rider.F[1]/mr;this.pw=(this.pw+dt*rider.T/Ir)*(1-dt*K.spin)
  this.p[0]+=dt*this.q[0];this.p[1]+=dt*this.q[1];this.phi+=dt*this.pw
  this.air=0
 }
}
// Combined COM in the frame, m.
function comFrame(){
 let m=riderKg+BIKE.kg
 return [0,1].map(k=>(BIKE.com[k]*BIKE.kg+RIDER.home[k]*riderKg)/m)
}

// Balance vertical load, pitch moment and tire deflection at standstill.
function staticPose(){
 let t=0,y=.99,u=[0,0],load=[0,0],z=[0,0]
 for(let k=0;k<12;k++){
  let C=cos(t),S=sin(t)
  let c=comFrame(),pts=[solve(u[0]).a,fork(u[1])].map(([a,b])=>[a/1000-c[0],b/1000-c[1]])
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
