// Independent bars for custom suspension. Coordinates in mm, local to BB.
const assembly=new T.Group();cycle.add(assembly)
const barGeo=new T.CylinderGeometry(1,1,1,20),upAxis=V(0,1,0)
const metals=[0x007f78,0x202a32,0xd6dfe0,0xdf7930,0x51444b].map(color=>new T.MeshStandardMaterial({color,roughness:.4,metalness:.26}))
function assemble(g,fa){
 assembly.visible=!!fallback||customRear
 if(!assembly.visible)return
 let i=0
 function rod(a,b,r,c,z=0,z2=z){
  const start=V(...a,z),end=V(...b,z2)
  let part=assembly.children[i++]||mesh(barGeo,metals[c],assembly)
  part.visible=true;part.material=metals[c];part.position.copy(start).add(end).multiplyScalar(.0005)
  let d=end.sub(start);part.scale.set(r/1000,max(.0001,d.length()/1000),r/1000)
  part.quaternion.setFromUnitVectors(upAxis,d.normalize())
 }
 const {P,L,F}=active

 const d=dims(),head=[active.reach,active.stack],lower=[head[0]+95*d.dx,head[1]-95*d.dy],bb=[0,0],seat=[-88,420]
 const along=(a,b,t)=>a.map((v,j)=>mix(v,b[j],t))
 const mount=(p,a,b)=>along(a,b,clamp(((p[0]-a[0])*(b[0]-a[0])+(p[1]-a[1])*(b[1]-a[1]))/dist(a,b)**2))
 if(fallback){
 rod(bb,seat,16,0);rod(seat,head,16,0);rod(bb,lower,21,0);rod(head,lower,24,0)
 rod(bb,bb,29,1,-39,39);rod(bb,bb,21,2,-41,41)
 const saddle=[-130,603]
 rod(seat,saddle,13,1);rod([-232,607],[-48,607],13,1);rod([-232,607],[-176,607],19,1)
 rod(along(bb,seat,.95),seat,19,3)
 const hand=objectsByID['24R'].position,grip=[hand.x*1000,hand.y*1000]
 rod(head,grip,15,1);rod(grip,grip,13,1,-370,370)
 rod(lower,lower,22,1,-63,63)
 const sleeve=min(1, min(325,dist(lower,fork(active.forkMax))*.93)/dist(lower,fa))
 rod(fa,fa,12,2,-60,60)
 rod([0,63],[g.a[0],g.a[1]+52],2,4,50,50)
 rod([0,-63],[g.a[0]-26,g.a[1]-104],2,4,50,50)
 for(let side of [-1,1]){
  let z=side*53
  rod(lower,fa,15,2,z)
  rod(along(fa,lower,sleeve),fa,20,1,z)
  rod(along(fa,lower,.96*sleeve),along(fa,lower,sleeve),21,3,z)

 }

 }
 rod(P,bb,13,0);rod(L,mount(L,bb,seat),13,0);rod(F,mount(F,seat,head),10,0)
 for(let side of [-1,1]){
  rod(g.a,P,12,0,70*side,33*side)
  rod(g.a,g.k,9,0,70*side,39*side)
  rod(g.k,L,10,1,30*side);rod(L,g.j,9,1,30*side);rod(g.k,g.j,7,1,30*side)
  rod(g.j,g.e,6,2,33*side,11*side)
 }
 for(let p of [P,L,g.j,g.k]){rod(p,p,12,1,-44,44);rod(p,p,6,3,-45,45)}
 const at=t=>F.map((v,i)=>v+t*(g.e[i]-v)/dist(F,g.e))
 const len=min(122,dist(F,g.e)-7);rod(F,at(len),21,1);rod(at(len-6),at(len+1),22,3);rod(at(len),g.e,11,2)
 rod(g.e,g.e,11,1,-16,16);rod(F,F,13,1,-22,22)
 for(;i<assembly.children.length;i++)assembly.children[i].visible=false
}
