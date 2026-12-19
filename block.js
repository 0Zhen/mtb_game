let challenge=true
// Block heights a real bunny hop can clear in this model; zones mark crouch and release (bike COM x, m).
const box={x:8,size:.15},blockSizes=[.15,.2,.25],zone={crouch:3.9,release:5,late:5.3}
// The block is terrain (see road). Track whether a wheel touched it and when both wheels are past.
function checkBlock(q){
 if(q.clear||q.x<box.x-6)return
 let edge=box.x+box.size,passed=true
 for(let i=0;i<2;i++){
 let [x,y]=q.world(i?fork(q.ax[i].u):solve(q.ax[i].u).a)
 if(x<=edge+.37)passed=false
 if(!q.touched&&hypot(x-clamp(x,box.x,edge),y-clamp(y,0,box.size))<=.375)q.touched=i?'前輪':'後輪'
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
 ctx.fillText(Math.round(box.size*100)+' cm',x+w/2,y-12)
 let [a,b]=pix(zone.crouch,0),[c]=pix(zone.release,0),[d]=pix(zone.late,0)
 ctx.fillStyle='#9cc9bd';ctx.fillRect(a,b,c-a,6);ctx.fillText('下壓',(a+c)/2,b+26)
 ctx.fillStyle='#007863';ctx.fillRect(c,b,d-c,6);ctx.fillText('放開',(c+d)/2,b+44)
 ctx.restore()
}
