let zoom=false,labMode=true,overlay=true,auto=false,paused=false,r=new Rig(),u=48,v=52,W,H,scale,cx,cy,time=0,held={},rem=0
let ctx=$('ground').getContext('2d'),pen=$('lines').getContext('2d')
neutral()
function size(){
 let box=$('ground').getBoundingClientRect(),d=min(devicePixelRatio,2)
 W=box.width;H=box.height
 for(let c of [ctx,pen]){c.canvas.width=W*d;c.canvas.height=H*d;c.setTransform(d,0,0,d,0,0)}
 renderer.setPixelRatio(d);renderer.setSize(W,H,false)
 $('close').hidden=W>1000
}
onresize=size;size()
function range(id,name,x,maxVal,f,minVal=0,unit=' mm'){
 let l=document.createElement('label')
 l.innerHTML=name+'<output></output><input aria-label="'+name+'" type=range min='+minVal+' max='+maxVal+' value='+x+'>'
 $(id).append(l);let a=l.lastChild
 a.oninput=()=>{f(+a.value);a.previousSibling.textContent=(+a.value).toFixed(1)+unit;if(id==='stroke')setAuto(false)}
 a.oninput();return a
}
function setAuto(a){auto=a;$('auto').textContent=labMode?(auto?'停止循環':'循環壓縮'):(paused?'繼續':'暫停')}
const rear=range('stroke','目前後輪上移',48,120,t=>u=t),front=range('stroke','目前前叉壓縮',52,130,t=>v=t)
$('setup').innerHTML='<small>02　/　DAMPING</small><strong>阻尼與胎壓</strong>'
;['後壓縮','後回彈','前壓縮','前回彈'].forEach((n,i)=>range('setup',n,Math.round(tune[i]*100),120,x=>tune[i]=x/100,5,' %'))
;['後胎壓','前胎壓'].forEach((n,i)=>range('setup',n,psi[i],40,x=>{psi[i]=x;if(lap)graph()},8,' psi'))
function switchMode(b){
 if(dropMode&&loadMode==='empty'){loadMode='fixed';$('load').value='fixed';updateLoad()}dropMode=false;$('auto').hidden=false;dropUI();$('reset').textContent='重設'
 labMode=b;prepare();zoom=false;$('zoom').textContent='放大連桿';$('zoom').hidden=!b;r=new Rig();graph();neutral();paused=false;setAuto(false)
 $('stroke').hidden=!b;$('lab').classList.toggle('on',b);$('run').classList.toggle('on',!b)
 $('keys').textContent=b?'拖動右側行程滑桿，或播放循環壓縮':'↑ 踩　↓ 雙煞　Q 後煞 E 前煞　滑鼠位置或 WASD 移重心　空白鍵按住下壓、放開起跳'
 if(!b)document.querySelector('aside').classList.remove('open')
}
$('run').onclick=()=>switchMode(false);$('lab').onclick=()=>switchMode(true)
$('show').onclick=()=>$('show').classList.toggle('on',overlay=!overlay)
$('zoom').onclick=()=>{zoom=!zoom;$('zoom').textContent=zoom?'全車':'放大連桿'}
$('reset').onclick=()=>{if(dropMode){standby();return}if(labMode){for(let a of [rear,front]){a.value=0;a.oninput()}}else switchMode(false)}
$('auto').onclick=()=>{if(dropMode&&playTime>=3){playTime=0;paused=false}else if(!labMode)paused=!paused;setAuto(!auto)}
$('reveal').onclick=$('close').onclick=()=>document.querySelector('aside').classList.toggle('open')
function press(k){
 if(k==='KeyG'||dropMode&&k==='Space'){$('go').click();return}
 if(dropMode&&current.ready&&k==='KeyP')return
 if(!labMode&&!dropMode&&r.hit&&k==='Space'){switchMode(false);return}
 if(k==='KeyR')return $('reset').click()
 if(k==='KeyP')return $('auto').click()
 if(labMode&&['ArrowUp','Space'].includes(k))switchMode(false)
 held[k]=true
}
onkeydown=e=>{if($("custom").open)return;if(e.target.tagName==='INPUT'&&e.code.startsWith('Arrow'))return;if(e.code==='Space'||e.code.startsWith('Arrow'))e.preventDefault();if(!e.repeat)press(e.code)}
onkeyup=e=>held[e.code]=false;onblur=()=>held={}
document.querySelectorAll('[data-k]').forEach(a=>{a.onpointerdown=e=>{a.setPointerCapture(e.pointerId);press(a.dataset.k)};a.onlostpointercapture=()=>held[a.dataset.k]=false})
// Rider target. Mouse: no button needed, the cursor sets the hip target around the rider's neutral point.
// Touch: drag from where the finger lands. Right = forward, up = extend. Leaving or lifting returns to neutral.
const pad={radius:100,start:null,mouse:null,center:null},scene=$('ground').parentElement
scene.style.touchAction='none'
const racing=()=>!labMode&&!dropMode
scene.addEventListener('pointerdown',e=>{
 if(e.pointerType==='mouse'||!racing()||e.target.closest('button,header,footer,#control'))return
 scene.setPointerCapture(e.pointerId);pad.start=[e.clientX,e.clientY];held.aim=[0,0]
})
scene.addEventListener('pointermove',e=>{
 if(e.pointerType==='mouse'){pad.mouse=[e.clientX,e.clientY];return}
 if(!pad.start)return
 held.aim=[clamp((e.clientX-pad.start[0])/pad.radius,-1,1),clamp((pad.start[1]-e.clientY)/pad.radius,-1,1)]
})
scene.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'){pad.mouse=null;delete held.aim}})
for(let n of ['pointerup','pointercancel','lostpointercapture'])scene.addEventListener(n,e=>{if(e.pointerType!=='mouse'){pad.start=null;delete held.aim}})
// Called every frame: the bike moves under a still cursor, so the target is recomputed from the neutral point.
function mouseAim(){
 pad.center=null
 if(!pad.mouse||!racing()||r.fail)return
 let box=scene.getBoundingClientRect(),[hx,hy]=pix(...r.world(RIDER.home.map(v=>v*1000)))
 let dx=pad.mouse[0]-box.left-hx,dy=hy-(pad.mouse[1]-box.top),C=cos(r.t),S=sin(r.t)
 pad.center=[hx,hy]
 held.aim=[clamp((dx*C+dy*S)/pad.radius,-1,1),clamp((-dx*S+dy*C)/pad.radius,-1,1)]
}
function drawPad(){
 if(!racing()||!held.aim||r.fail)return
 let box=scene.getBoundingClientRect(),[x,y]=pad.center||[pad.start[0]-box.left,pad.start[1]-box.top],R=pad.radius,o=r.offset()
 let now=[o[0]/(o[0]>0?RIDER.reach[1]:-RIDER.reach[0]),o[1]/(o[1]>0?RIDER.height[1]:-RIDER.height[0])]
 pen.save();pen.strokeStyle='#10665866';pen.lineWidth=1.5;pen.strokeRect(x-R,y-R,2*R,2*R)
 pen.beginPath();pen.moveTo(x-R,y);pen.lineTo(x+R,y);pen.moveTo(x,y-R);pen.lineTo(x,y+R);pen.strokeStyle='#10665833';pen.stroke()
 pen.beginPath();pen.arc(x+now[0]*R,y-now[1]*R,9,0,tau);pen.strokeStyle='#ed8c23';pen.lineWidth=3;pen.stroke()
 pen.restore();dot([x+held.aim[0]*R,y-held.aim[1]*R],'#106d63',7)
}
// After a crash the rider meshes follow the rider body: crash pose in world, moved by the rider's
// displacement and rotation since the crash, then expressed back in the current bike frame.
const spinZ=new T.Quaternion(),zAxis=V(0,0,1)
function detachRider(){
 let [ox,oy]=r.origin(),[px,py]=r.O0,c0=cos(r.t0),s0=sin(r.t0),d=r.phi-r.phi0,cd=cos(d),sd=sin(d),c=cos(r.t),s=sin(r.t)
 spinZ.setFromAxisAngle(zAxis,d+r.t0-r.t)
 for(let i=1;i<actors.length;i++){
  if(parseInt(meta[i-1][0])<20)continue
  let o=actors[i],m=o.position
  let wx=px+m.x*c0-m.y*s0-r.p0[0],wy=py+m.x*s0+m.y*c0-r.p0[1]
  let ax=r.p[0]+wx*cd-wy*sd-ox,ay=r.p[1]+wx*sd+wy*cd-oy
  m.x=ax*c+ay*s;m.y=-ax*s+ay*c;o.quaternion.premultiply(spinZ)
 }
}
function pix(x,y){return [W/2+(x-cx)*scale,H/2-(y-cy)*scale]}
function line(c,p,color,w=1){c.beginPath();p.forEach(v=>c.lineTo(...v));c.strokeStyle=color;c.lineWidth=w;c.stroke()}
function dot(p,color,s=4){pen.beginPath();pen.arc(...p,s,0,tau);pen.fillStyle=color;pen.fill();pen.strokeStyle='#fff';pen.lineWidth=1.5;pen.stroke()}
function render(){
 const {P,L,F}=active
 const a=labMode?u:r.ax[0].u,b=labMode?v:r.ax[1].u,g=solve(a),fa=fork(b)
 scale=zoom?min(W/.85,H/.72):labMode?min(W/max(2.38,dims().base/1000+1.1),H/max(1.95,active.stack/500)):min(W/5.05,H/3.4)
 cx=zoom?.035:labMode?(dims().front+active.A[0])/2000:(r.crashed?(r.x+r.p[0])/2:r.x)+(!dropMode&&challenge&&r.x<12?.58+.62*clamp((12-r.x)/3):.58);cy=zoom?.235:labMode?.16:road(r.x)+.97+max(0,r.y-road(r.x)-1)*.5
 if(dropMode){scale=min(W/3.3,H/(3.25+current.h));cx=0;cy=.90+current.h*.5}
 cam.left=cx-W/2/scale;cam.right=cx+W/2/scale;cam.top=cy+H/2/scale;cam.bottom=cy-H/2/scale;cam.updateProjectionMatrix()
 let crank=r.crank
 for(let i=1;i<actors.length;i++){
  let o=actors[i],n=parseInt(meta[i-1][0])
  o.visible=(!(labMode||dropMode&&current.empty)||n<20)&&(fallback?n>8&&n!==15:!(customRear&&n>=4&&n<=8))
  applyKey(o,i,n>=12&&n<=14||n>=20?121+96*crank:[2,3,10].includes(n)?min(b,130)*120/130:a)
  if(n===2||n===3||n===24)frontPart(o,n,b)
  if(active!==stock&&(n===11||n===15)){
   const baseline=solve(a,stock)
   o.position.x+=(g.a[0]-baseline.a[0])*.001
  }
  if(n===9||n===10){
   let p=n===9?A:B,pt=n===9?g.a:fa
   o.rotation.set(0,0,-r.x/.37)
   o.position.copy(V(pt[0]/1000,pt[1]/1000,0).sub(V(p[0]/1000,p[1]/1000,0).applyQuaternion(o.quaternion)))
  }
 }
 assemble(g,fa)
 cycle.rotation.z=labMode?0:r.t
 if(labMode)cycle.position.set(0,0,0)
 else{
  // Pose ranges of the mesh are narrower than the rider model; clamp for display only.
  body.shift=clamp(r.hip,-1.5,1.5);body.bend=body.crouch=clamp(r.bend,-.8,1.8);body.theta=r.t;poseBody()
  if(dropMode&&!current.ready)cycle.position.copy(V(r.x,r.y,0).sub(V(.15844,current.H+.041,0).applyQuaternion(cycle.quaternion)))
  else{let o=r.origin();cycle.position.set(o[0],o[1],0)}
  if(r.crashed&&!dropMode)detachRider()
 }
 ctx.clearRect(0,0,W,H);pen.clearRect(0,0,W,H)
 let grid=labMode?.1:.5
 for(let i=floor(cam.left/grid);i<cam.right/grid;i++)line(ctx,[pix(i*grid,cam.top),pix(i*grid,cam.bottom)],'#1b565210')
 for(let i=floor(cam.bottom/grid);i<cam.top/grid;i++)line(ctx,[pix(cam.left,i*grid),pix(cam.right,i*grid)],'#1b565210')
 if(!labMode){
 let path=[];for(let x=cam.left;x<=cam.right+.02;x+=.014)path.push(pix(x,road(x)))
 line(ctx,path,'#2c5d57',3);ctx.lineTo(W,H);ctx.lineTo(0,H);ctx.fillStyle='#89aba9aa';ctx.fill()
 }
 if(!labMode&&!dropMode)drawBlock()
 renderer.render(bikeScene,cam)
 drawPad()
 function pp(p){let v=V(p[0]/1000,p[1]/1000,0).applyQuaternion(cycle.quaternion).add(cycle.position);return pix(v.x,v.y)}
 if(overlay){
  const teal='#00b797',amber='#ed8c23'
  line(pen,[P,g.a,g.k,L,g.j,g.k].map(pp),teal,2.6)
  line(pen,[g.j,g.e,F].map(pp),amber,3)
  line(pen,[fork(0),fork(active.forkMax)].map(pp),teal,2)
  line(pen,Array.from({length:61},(_,i)=>pp(solve(i*rearMax/60).a)),amber,2)
  for(let p of [P,L,g.k,g.a,fa,g.j])dot(pp(p),teal)
  for(let p of [F,g.e])dot(pp(p),amber)
  if(zoom){
   let k=solve(0)
   pen.setLineDash([6,5]);line(pen,[k.k,L,k.j,k.k].map(pp),'#7c8f96',2);line(pen,[k.j,F].map(pp),'#7c8f96',2);pen.setLineDash([])
   pen.font='bold 13px system-ui';pen.fillStyle='#133f39'
   for(let [p,t,dx,dy] of [[L,'固定軸',12,24],[g.k,'後上叉',-68,-12],[g.e,'後避震器 '+(190-g.s).toFixed(1)+' mm',-96,-35]]){
    let [x,y]=pp(p);pen.fillStyle='#f4f9f7ea';pen.fillRect(x+dx-4,y+dy-14,pen.measureText(t).width+9,20);pen.fillStyle='#133f39';pen.fillText(t,x+dx,y+dy)
   }
  }else if(labMode){
   pen.font='600 12px system-ui';pen.fillStyle='#174039'
   for(let [p,s,dx,dy] of [[P,'主樞軸',-30,35],[L,'搖臂',12,-12],[g.a,'後軸',-47,30],[fa,'前軸',10,22],[F,'後避震器',-63,-31]]){let [x,y]=pp(p);pen.fillText(s,x+dx,y+dy)}
  }
 }
 $('stats').innerHTML=[['可用後輪行程',rearMax,'mm'],['後輪上移',a,'mm'],['後避震壓縮',g.s,'mm'],['避震器眼距',190-g.s,'mm'],['瞬時槓桿比',1/ratio(a),': 1'],['搖臂轉角',g.beta*180/PI,'°'],['後軸位移 X',g.dx,'mm'],['前叉行程',b,'mm'],['軸距投影',fa[0]-g.a[0],'mm']].map(([k,v,s])=>'<div>'+k+'<b>'+v.toFixed(2)+' '+s+'</b></div>').join('')
 $('msg').textContent=labMode?(zoom?'虛線為全伸展位置':'撓曲後上叉等效模型'):r.fail?(r.x>=60?'完成 60 m　按 R 重來':'失衡　按 R 重來'):(r.v*3.6).toFixed(1)+' km/h　'+r.x.toFixed(1)+' / 60 m　'+(r.air>.05?'騰空':'')
 $('read').textContent=(fallback?'鋼管 · '+fallback:customRear?'Epic · 自訂連桿':'Epic 原型')+'　前叉 '+b.toFixed(0)+'　後輪 '+a.toFixed(0)+'　後避震 '+g.s.toFixed(1)+' mm'
}
let prev=0
function tick(now){
 const dt=min(.08,(now-prev)/1000);prev=now
 if(labMode&&auto){time+=dt;let k=.5-.5*cos(time*1.45);u=k*rearMax;v=k*active.forkMax;for(let [a,z] of [[rear,u],[front,v]]){a.value=z;a.previousSibling.textContent=z.toFixed(1)+' mm'}}
 if(dropMode){playDrop(dt)}else if(!labMode&&!paused&&!$('custom').open){mouseAim();rem+=dt;while(rem>=1/360){raceStep();rem-=1/360}}
 render();if(!labMode&&!dropMode)hud();if(dropMode)dropStatus();requestAnimationFrame(tick)
}
switchMode(true);requestAnimationFrame(tick)
