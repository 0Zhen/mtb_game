let challenge=true
const box={x:8,size:.25}
function checkBlock(q){
 if(q.clear||q.x<box.x-6)return
 let c=cos(q.t),s=sin(q.t),edge=box.x+box.size,passed=true
 for(let i=0;i<2;i++){
 let [a,b]=i?fork(q.ax[i].u):solve(q.ax[i].u).a
 let dx=a/1000-.15844-.19*q.hip+.028*q.bend,dy=b/1000-.661+.105*q.bend
 let x=q.x+dx*c-dy*s,y=q.y+dx*s+dy*c
 if(x<=edge+.37)passed=false
 if(hypot(x-clamp(x,box.x,edge),y-clamp(y,0,box.size))<=.37){
 q.hit=i?'前輪':'後輪';q.fail=true;q.v=0;return
 }
 }
 if(passed)q.clear=true
}
function drawBlock(){
 if(!challenge)return
 const [x,y]=pix(box.x,box.size),w=scale*box.size
 ctx.save()
 ctx.fillStyle='#ed762b';ctx.fillRect(x,y,w,w)
 ctx.strokeStyle='#803a21';ctx.lineWidth=2;ctx.strokeRect(x,y,w,w)
 ctx.fillStyle='#fff4cf'
 for(let i=0;i<3;i++){
 let z=x+w*(.08+i*.29)
 ctx.beginPath();ctx.moveTo(z,y+w*.65);ctx.lineTo(z+w*.13,y+w*.35);ctx.lineTo(z+w*.26,y+w*.35);ctx.lineTo(z+w*.13,y+w*.65);ctx.fill()
 }
 ctx.fillStyle='#99431c';ctx.textAlign='center';ctx.font='bold 14px system-ui'
 ctx.fillText('25 cm',x+w/2,y-12)
 let [a,b]=pix(4.65,0)
 ctx.fillStyle='#007863';ctx.fillRect(a,b,.65*scale,6)
 ctx.fillText('起跳',a+.325*scale,b+26)
 ctx.restore()
}
