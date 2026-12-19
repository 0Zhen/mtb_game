// Rider body model v1: records from the single-body model are not comparable.
const blockKey=()=>'epic-rider-block-'+Math.round(box.size*100)+'-v1'
let raceKey=blockKey()
let best=null,lap=null
try{best=JSON.parse(localStorage.getItem(raceKey))}catch{}
$('setup').insertAdjacentHTML('beforebegin','<div id="raceBox" hidden><small>開放騎乘　/　60 M 計時</small><button id="course">切回原賽道</button> <button id="height"></button><p id="tip" style="color:#ffcd88"></p><strong id="clock"></strong><div id="records"></div><button id="benchmark">全程踩踏</button> <button id="ghost">幽靈開</button><div id="stops"></div><div id="balanceRead"></div><p id="energy"></p><label>騎士體重 <output id="weightOut"></output><input id="weight" type="range" min="30" max="150" value="75"></label><p id="sagLive" style="color:#9debd3;line-height:1.6"></p></div>')
$('course').onclick=()=>{
 challenge=!challenge;reload()
}
$('height').onclick=()=>{
 box.size=blockSizes[(blockSizes.indexOf(box.size)+1)%blockSizes.length];challenge=true;reload()
}
function reload(){
 raceKey=challenge?blockKey():'epic60-rider-v1'
 best=null;try{best=JSON.parse(localStorage.getItem(raceKey))}catch{}
 switchMode(false)
}
let shade=true
$('weight').oninput=e=>{riderKg=+e.target.value;updateLoad();$('weightOut').textContent=riderKg+' kg'}
$('ghost').onclick=()=>{$('ghost').textContent=(shade=!shade)?'幽靈開':'幽靈關'}
$('benchmark').onclick=()=>{switchMode(false);lap.auto=true}
function prepare(){
 $('raceBox').hidden=labMode||dropMode
 if($('raceBox').hidden)return
 $('course').textContent=challenge?'切回原賽道':'挑戰方塊'
 $('height').textContent='方塊 '+Math.round(box.size*100)+' cm'
 $('benchmark').textContent=challenge?'自動踩踏・手動跳':'全程踩踏'
 tabs('td');rem=0
 $('weight').value=riderKg;$('weightOut').textContent=riderKg+' kg'
 lap={n:0,trace:[],split:[],old:best}
}
const stamp=n=>n==null?'—':(n/360).toFixed(3)+' s'
function raceStep(){
 if(r.fail){if(r.crashed)r.step(1/360,{});return}
 if(!lap.n&&!lap.auto&&!held.ArrowUp){
  if(held.KeyW||held.KeyA||held.KeyS||held.KeyD||held.Space||lap.moving){
   // Standing at the start the rider holds both brakes; the bike can still be pushed within the brake limits.
   lap.moving=true;r.step(1/360,{...held,KeyQ:true,KeyE:true});r.loss=r.roll=0
  }
  return
 }
 // Block auto run keeps body input; the open course benchmark is a fixed input.
 r.step(1/360,lap.auto?(challenge?{...held,ArrowUp:true,ArrowDown:false,KeyQ:false,KeyE:false}:{ArrowUp:true}):held)
 if(challenge)checkBlock(r)
 lap.n++
 if(lap.n%6===1&&lap.n<43200){
 lap.trace.push([solve(r.ax[0].u).a,fork(r.ax[1].u),[0,0],[-125,440],[430,560]].flatMap(p=>r.world(p)).map(a=>+a.toFixed(4)))
 }
 if(lap.split.length<3&&r.x>=20*(1+lap.split.length))lap.split.push(lap.n)
 // Open course: the 60 m time is recorded once, then the ride goes on.
 if(lap.finish==null&&r.x>=60)lap.finish=lap.n
 if(lap.finish===lap.n&&(!best||lap.n<best.n)){
 best={n:lap.n,trace:lap.trace,split:lap.split}
 lap.pb=true
 try{localStorage.setItem(raceKey,JSON.stringify(best))}catch{lap.temporary=true}
 }
}
function hud(){
 let {old,n,split}=lap
 let row=old?.trace[floor(max(0,n-1)/6)]
 if(shade&&row){
 let pts=Array.from({length:5},(_,i)=>pix(row[i*2],row[i*2+1]))
 pen.save();pen.globalAlpha=.51
 for(let p of pts.slice(0,2)){pen.beginPath();pen.arc(...p,.37*scale,0,tau);pen.strokeStyle='#426bb0';pen.lineWidth=4;pen.stroke()}
 line(pen,[0,2,3,4,2,0,3,4,1].map(i=>pts[i]),'#325cbe',4)
 pen.restore()
 }
 for(let x of [20,40,60]){
 let p=pix(x,road(x)),q=pix(x,road(x)+1.4)
 line(pen,[p,q],'#117766',2);pen.fillStyle='#116658';pen.fillRect(q[0],q[1],54,23);pen.fillStyle='white';pen.font='bold 12px system-ui';pen.fillText(x+' m',q[0]+9,q[1]+16)
 }
 $('stops').textContent=r.ax.map((w,i)=>(i?'E 前煞 ':'Q 後煞 ')+(w.braking?Math.round(w.brakeN)+' N':'—')).join('　')
 $('balanceRead').textContent='重心　'+(r.hip<-.02?'後移':r.hip>.02?'前移':'居中')+'　'+(r.bend>.02?'下壓':r.bend<-.02?'伸展':'自然')
 let early=!r.air&&r.x>=zone.crouch&&r.x<zone.release,cue=!r.air&&r.x>=zone.release&&r.x<=zone.late
 $('tip').textContent=!challenge?'原賽道':r.clear?(r.touched?'✓ 通過（'+r.touched+'碰到方塊）':'✓ 乾淨跳過'):r.crash?r.crash+'　R 重來': '8 m 方塊挑戰　'+Math.round(box.size*100)+' cm。全速踩踏，淺綠區按住 S 下壓，進深綠區按 W 蹬直約 0.3 秒再按 S 收腿；或按住空白鍵、進綠區放開。'
 let status=r.crash?r.crash+' · R 重來':challenge&&cue?'蹬！':challenge&&early?'下壓':lap.finish!=null?(lap.pb?'60 m 個人最佳':'60 m 完成')+'　繼續騎':lap.auto?'自動踩踏':n?'手動':'按 ↑ 起跑'
 if(challenge&&!r.clear&&!r.fail){
 let t=cue?'W 蹬直　再 S 收腿':early?'S 下壓':r.air?'越障中':r.x<zone.crouch?'準備下壓　'+(zone.crouch-r.x).toFixed(1)+' m':'方塊　'+max(0,box.x-r.x).toFixed(1)+' m'
 pen.save();pen.font='bold 15px system-ui';pen.fillStyle=cue?'#c04b10':early?'#2f7a6d':'#103d42';pen.fillRect(W/2-81,H*.245,162,32);pen.fillStyle='white';pen.textAlign='center';pen.fillText(t,W/2,H*.245+21);pen.restore()
 }
 let shown=lap.finish??n
 $('clock').textContent=stamp(shown)+'　'+status
 $('msg').textContent=stamp(shown)+'　'+status+'　'+(r.v*3.6).toFixed(1)+' km/h　'+r.x.toFixed(1)+' m'
 $('records').innerHTML='最佳　'+stamp(best?.n)+(lap.temporary?'（本次）':'')+'<br>'+[20,40,60].map((x,i)=>{
 let diff=(split[i]-old?.split[i])/360
 return x+' m　'+stamp(split[i])+(Number.isFinite(diff)?'　'+(diff>0?'+':'')+diff.toFixed(3):'')
 }).join('<br>')
 $('energy').innerHTML='避震耗能 '+Math.round(r.loss)+' J　滾阻 '+Math.round(r.roll)+' J'
}
