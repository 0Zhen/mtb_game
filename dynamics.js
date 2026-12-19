// SI units. Reduced sprung mass, massless wheels, two unilateral suspension contacts.
// Positive pitch raises front wheel. L is angular momentum about combined COM.
class MTB {
 constructor(){
  this.m=88;this.g=9.81;this.L=0;this.I=32;this.theta=0;this.vy=0;this.y=null
  this.slip=0;this.yawSlip=0;this.skid=0;this.air=0;this.fall='';this.risk=0
  this.w=[0,1].map(()=>({c:0,F:0,ratio:0,load:0,old:null}))
 }
 step(dt,o){
  const {sin,cos,abs,sqrt,min,max,atan2}=Math,clip=(x,l,h)=>max(l,min(h,x))
  let xg=.19*o.shift-.028*o.bend,h=.62-.105*o.bend
  this.I=32-4.2*o.bend+2*o.shift**2
  if(this.y===null){
   this.theta=atan2(o.h[1]-o.h[0]+.009,1.183)
   this.y=(o.h[0]+o.h[1])/2+h*cos(this.theta)+xg*sin(this.theta)-.029
  }
  let C=cos(this.theta),S=sin(this.theta),Fx=0,Fy=0,tau=0,lat=0,yaw=0
  const total=this.m*this.g,press=o.psi
  for(let i=0;i<2;i++){
   const w=this.w[i],u=(i?.5915:-.5915)-xg,rx=u*C+h*S,ry=u*S-h*C
   const sag=i?.0245:.034,cap=i?.1182:.120,k=total*(i?.46:.54)/sag
   let c=o.h[i]-this.y-ry,dc=w.old==null?0:(c-w.old)/dt
   w.old=c;w.c=clip(c,0,cap);w.gap=max(0,-c)
   let damping=2*sqrt(k*this.m*.5)*o.tune[2*i+(dc>0?0:1)]
   const slope=o.slope[i]
   w.F=c<=0?0:clip(k*w.c*(1+.5*(w.c/cap)**3)+damping*dc+11000*max(0,c-cap)+min(0,dc)*5500*clip((c-.06)/.06,0,1)+max(0,dc)*10000*clip((c-.055)/.065,0,1),0,20*total)
   Fy+=w.F
   // Pressure curve is a game calibration, not tyre data.
   let ref=(i?21:24)*sqrt(clip(w.F/(total*.5),.6,1.65))
   let p=press[i]/ref,flex=clip((.85-p)/.55,0,1)
   w.mu=o.mu*max(.22,1-.76*flex*flex-.26*clip(p-1.18,0,1))
   const limit=w.F*w.mu
   const fx=clip(o.drive*this.m*(o.drive<0?(i?.69:.31):(i?0:1)),-limit,limit)
   Fx+=fx; tau+=rx*w.F-(ry-.37)*fx+ry*w.F*slope
   const budget=sqrt(max(0,limit**2-fx**2))
   const need=(o.turn*o.v+o.cross*this.g-this.slip*4)*this.m*(i?.5+xg/1.183:.5-xg/1.183)
   w.ratio=w.F>0?abs(need)/max(1,budget):0
   w.side=clip(need,-budget,budget)
   lat+=w.side;yaw+=w.side*u
  }
  const was=this.air
  this.air=Fy<1?this.air+dt:0
  this.landing=was>.11&&Fy>=1
  if(this.landing)this.duration=was
  if(Fy>0)tau-=this.L*min(55,1.4*Fy/total+3*max(0,Fy/total-3))
  this.traction=Fx/this.m;this.L+=tau*dt;this.spin=this.L/this.I
  this.theta+=this.spin*dt
  const ay=Fy/this.m-this.g
  this.y+=this.vy*dt+.5*ay*dt*dt;this.vy+=ay*dt
  const contact=Fy>1
  if(contact){
   this.slip+=(lat/this.m-o.turn*o.v-o.cross*this.g)*dt
   this.yawSlip+=dt*(yaw/35-6*this.yawSlip)
  }
  this.skid=contact&&abs(this.slip)>.48?Math.sign(this.slip):0
  this.risk=max(0,this.risk+dt*(contact&&abs(this.slip)>2.95?1:-2))
  let pitch=this.theta-atan2(o.h[1]-o.h[0],1.183)
  if(contact&&abs(pitch)>1.08)this.fall=pitch<0?'前翻':'後仰'
  if(this.risk>.25)this.fall='側滑'
  this.xMid=-xg*C+h*S
  this.mid=this.y-xg*S-h*C+.5*(this.w[0].c+this.w[1].c)
 }
}
