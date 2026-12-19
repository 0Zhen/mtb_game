let body
function neutral(){
 body={shift:0,crouch:0,charge:0,nose:0,up:0,y:0,air:false,spin:0,theta:0,lift:0,apex:0,flight:0,lock:0,land:0,score:0,report:'',until:0,ready:true,lip:0,hops:0}
}
function support(){return (floorH(pos-.57)+floorH(pos+.57))/2}
function groundPitch(){return atan2(floorH(pos+.57)-floorH(pos-.57),1.16)}
function poseBody(){
 const b=body, o=objectsByID, spine=o['20'], hip=spine.position
 const bend=max(b.crouch,b.land*.68,b.spin?.54*(1-cos(b.theta)):0), lean=b.shift
 hip.x+=lean*.135-.049*bend
 hip.y+=-.117*bend+.023*abs(lean)
 hip.y=min(hip.y,.81+.06*abs(cos(tau*r.crank)))
 spine.rotateZ(-.14*bend-.082*lean)
 o['21'].position.copy(hip)
 const point=(x,y,z)=>V(x,y,z).applyQuaternion(spine.quaternion).add(hip)
 const head=point(.016,.697,0)
 for(let id of ['30','31','32']){
  o[id].position.copy(head);o[id].rotateZ(-.07*bend-.08*lean-.28*b.nose)
 }
 function limb(id,from,to,len){
  let obj=o[id],d=to.clone().sub(from)
  obj.position.copy(from);obj.scale.y=d.length()/len
  const u=V(0,1,0).applyQuaternion(obj.quaternion)
  obj.quaternion.premultiply(new T.Quaternion().setFromUnitVectors(u,d.normalize()))
 }
 function joint(id,s,a,c,l,r,k,z){
  const axis=c.clone().sub(a),L=axis.length();axis.normalize()
  let n=V(-axis.y*k,axis.x*k,z);n.addScaledVector(axis,-n.dot(axis)).normalize()
  let x=(l*l-r*r+L*L)/(2*L)
  let mid=a.clone().addScaledVector(axis,x).addScaledVector(n,sqrt(max(0,l*l-x*x)))
  limb(id+s,a,mid,l);limb((id+1)+s,mid,c,r)
 }
 for(let k of [-1,1]){
  let s=k<0?'L':'R',foot=o['27'+s]
  joint(25,s,hip.clone().add(V(0,0,k*.084)),V(-.082,.093,0).applyQuaternion(foot.quaternion).add(foot.position),.449,.456,1,k*.126)
  joint(22,s,point(.010,.435,k*.169),o['24'+s].position.clone().add(V(-.012,.02,0)),.310,.304,-1,.59*k)
 }
}
