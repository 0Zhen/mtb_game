const specs=[['reach','Reach',1,Infinity,1],['stack','Stack',42,Infinity,1],['hta','頭管角 °',1,89.9,.1],['stay','後下叉',42,Infinity,1]]
const baseMesh=objectsByID['01'].geometry.attributes.position.array.slice()
function reshape(){
 const f=active,m=objectsByID['01'].geometry,p=m.attributes.position,theta=angle-dims().t
 for(let i=0;i<p.count;i++){
  let x=1000*baseMesh[3*i],y=1000*baseMesh[3*i+1],k=clamp((x-140)/250)
  let a=x-445,b=y-601,w=clamp((y-350)/145)*k
  p.setXY(i,(x+k*(f.reach-445)+w*(a*(cos(theta)-1)-b*sin(theta)))/1000,(y+k*(f.stack-601)+w*(a*sin(theta)+b*(cos(theta)-1)))/1000)
 }
 p.needsUpdate=true;m.computeVertexNormals();m.computeBoundingSphere()
}
const axisZ=V(0,0,1)
function frontPart(o,n,travel){
 if(active===stock)return
 const d=dims(),base=n===3?B:[445,601],dst=n===3?[d.front,41]:[active.reach,active.stack]
 let theta=angle-d.t
 o.position.sub(V(base[0]/1000,base[1]/1000,0)).applyAxisAngle(axisZ,theta).add(V(dst[0]/1000,dst[1]/1000,0))
 if(n===3&&travel>130)o.position.add(V(-d.dx,d.dy,0).multiplyScalar((travel-130)/1000))
 o.rotateOnWorldAxis(axisZ,theta)
}
function syncDims(){
 for(let [id] of specs){let a=$(id);if(document.activeElement!==a)a.value=frame[id]}
}
const originalNormals=objectsByID['01'].geometry.attributes.normal.array.slice()
let fallback='',customRear=false
function selectModel(){
 const f=active,m=objectsByID['01'].geometry
 customRear=['A','P','K','J','L','F'].some(k=>dist(f[k],stock[k])>.001)
 fallback=''
 const span=d=>hypot(dims(d).front-d.reach,d.stack-41)
 if(f.forkMax>145||abs(span(f)-span(stock))>65)fallback='前叉接合超出原模型'
 else if(abs(f.hta-stock.hta)>10)fallback='頭管角偏差過大'
 if(f.reach===stock.reach&&f.stack===stock.stack&&f.hta===stock.hta){
  for(let [key,src] of [['position',baseMesh],['normal',originalNormals]]){
   m.attributes[key].array.set(src);m.attributes[key].needsUpdate=true
  }
  m.computeBoundingSphere()
 }else if(!fallback){
  reshape()
  const ix=m.index.array,p=m.attributes.position.array
  const edge=(a,i,j)=>hypot(a[i]-a[j],a[i+1]-a[j+1],a[i+2]-a[j+2])
  for(let k=0;k<ix.length;k++){
   let i=3*ix[k],j=3*ix[k%3===2?k-2:k+1],before=edge(baseMesh,i,j)
   if(before<.0001)continue
   let scale=edge(p,i,j)/before
   if(!Number.isFinite(scale)||scale<.65||scale>1.35){fallback='管件拉伸過大';break}
  }
 }
}
