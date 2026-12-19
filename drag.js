const limits=[['forkMax',0,250,'前叉最大行程'],['shockMax',0,100,'後避震器最大行程']]
for(let [id,lo,hi,title] of limits){
 let l=document.createElement('label')
 l.innerHTML=title+'<output id="'+id+'Out"></output><input aria-label="'+title+'" type="range" min="'+lo+'" max="'+hi+'" id="'+id+'">'
 $('limits').append(l)
 $(id).oninput=e=>{frame[id]=+e.target.value;sketch()}
}
function describe(f,id){
 if(id==='head')return 'Reach '+f.reach+'　Stack '+f.stack
 if(id==='frontAxle')return '頭管角 '+f.hta.toFixed(1)+'°'
 if(id==='rearAxle')return '後下叉 '+f.stay+' mm'
 return names[id]+' '+id+'　('+f[id].map(x=>x.toFixed(1)).join(', ')+')'
}
function handles(f,head,ax,pt){
 let out=''
 for(let [id,p,title,tx,ty] of [['head',head,'↔ Reach　↕ Stack',-160,-15],['rearAxle',f.A,'↔ 後下叉',-14,39],['frontAxle',ax,'↔ 頭管角',-85,39]]){
  let [x,y]=pt(p)
  out+='<g><circle cx="'+x+'" cy="'+y+'" r="17" fill="#1279cf" opacity=".16"/><circle data-id="'+id+'" cx="'+x+'" cy="'+y+'" r="11" fill="#126fc0" stroke="#fff" stroke-width="2"/><circle cx="'+x+'" cy="'+y+'" r="3" fill="white" pointer-events="none"/><text font-size="16" font-weight="bold" x="'+(x+tx)+'" y="'+(y+ty)+'" fill="#105e9d" pointer-events="none">'+title+'</text></g>'
 }
 return out
}
function localPoint(e){return new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse())}
let start,origin,pid
svg.onpointerdown=e=>{
 if(drag||!e.target.dataset.id)return
 e.preventDefault();drag=e.target.dataset.id;pid=e.pointerId
 start=localPoint(e);origin=structuredClone(frame);changed=drag
 svg.setPointerCapture(pid);sketch()
}
svg.onpointermove=e=>{
 if(!drag||pid!==e.pointerId)return
 const p=localPoint(e),x=(p.x-start.x)/viewFit.s,y=(start.y-p.y)/viewFit.s
 if(drag==='head'){
  frame.reach=clamp(Math.round(origin.reach+x),1,Infinity)
  frame.stack=clamp(Math.round(origin.stack+y),42,Infinity)
 }else if(drag==='rearAxle'){
  frame.stay=clamp(Math.round(hypot(origin.A[0]+x,41)),42,Infinity)
  setStay(frame)
 }else if(drag==='frontAxle'){
  let lo=1,hi=89.9,goal=dims(origin).front+x
  for(let i=0;i<18;i++){
   let hta=(lo+hi)/2
   if(dims({...origin,hta}).front>goal)lo=hta;else hi=hta
  }
  frame.hta=Math.round((lo+hi)*5)/10
 }else frame[drag]=[Math.round(origin[drag][0]+x),Math.round(origin[drag][1]+y)]
 sketch()
}
svg.onlostpointercapture=svg.onpointerup=svg.onpointercancel=e=>{if(e.pointerId===pid){drag=null;sketch()}}
