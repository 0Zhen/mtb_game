for(let [id,title,lo,hi,step] of specs){
 let lab=document.createElement('label')
 lab.innerHTML=title+'<input id="'+id+'" type=number min="'+lo+'" max="'+(Number.isFinite(hi)?hi:"")+'" step="'+step+'" value="'+stock[id]+'">'
 $('dimensions').append(lab)
 let a=$(id)
 a.oninput=()=>{if(a.value!==''&&a.validity.valid){frame[id]=+a.value;setStay(frame);sketch()}else{$('dropApply').disabled=$('apply').disabled=$('inspect').disabled=true;$('result').textContent=title+' 最小值 '+lo+(Number.isFinite(hi)?'，最大值 '+hi:'')}}
 a.onchange=()=>{frame[id]=clamp(+a.value,lo,hi);a.value=frame[id];setStay(frame);sketch()}
}
$('dropBox').innerHTML='<strong id=total></strong><select id=load aria-label="負載模式"><option value=empty>空車</option><option selected value=fixed>騎士固定姿勢</option><option value=flex>騎士主動吸震</option></select><label id=weightRow>騎士體重　<input type=number id=kg min=30 max=150 value=75 style="width:64px;padding:4px"> kg<input aria-label="騎士體重" type=range min=30 max=150 value=75 id=mass></label><label>車頭仰角 <output id=ang>0°</output><input type=range min=-12 max=12 value=0 id=pitch></label><label>胎底離地高度 <output id=hval>25 cm</output><input aria-label="落下高度" type=range id=height min=5 max=100 step=5 value=25></label><button class=on id=go>開始落下 G</button> <select id=rate aria-label="播放速度"><option value=".1">0.1×</option><option selected value=".25">0.25×</option><option value=".5">0.5×</option><option value="1">1×</option></select> <button id=csv>CSV</button><small>行程 mm　<span style="color:#ffc281">前叉</span> / 後輪</small><svg viewBox="0 0 244 118" id=plot></svg><input aria-label="測試時間軸" type=range id=seek min=0 max=1080 value=0><div id=numbers></div><p id=stale></p>'
let current,playTime=0
function dropUI(){
 $('dropBox').hidden=!dropMode;$('drop').classList.toggle('on',dropMode)
}
function standby(){
 if(!dropMode){switchMode(false);dropMode=true;prepare();dropUI();tabs('td')}
 current={ready:true,h:0,empty:loadMode==='empty',H:.62}
 r=new Rig();paused=true;playTime=0;held={}
 $('auto').hidden=true;$('reset').textContent='回到地面'
 $('go').textContent='開始落下 G'
 $('csv').disabled=true;$('plot').style.display=$('seek').style.display='none'
 $('numbers').innerHTML=$('sag').innerHTML
 $('stale').textContent='調整設定後按 G 或點開始落下。'
 $('keys').textContent='G 落下　R 回到地面'
}
function release(){
 $('auto').hidden=false;$('csv').disabled=false;$('plot').style.display=$('seek').style.display=''
 $('go').textContent='再次落下 G'

 if(!dropMode){let selected=loadMode;switchMode(false);loadMode=selected;updateLoad();dropMode=true;prepare();dropUI();tabs('td')}
 current=experiment(height)
 playTime=0;paused=false;held={};setAuto(false)
 const {samples,peak,rebound,first,bounce}=current
 const {top,count,hits,settle}=current
 const fmt=a=>a.toFixed(1)
 $('numbers').innerHTML='<p>峰值壓縮　前 <b>'+fmt(peak[1])+'</b> ／ 後 <b>'+fmt(peak[0])+'</b> mm<br>回伸行程　前 <b>'+fmt(rebound[1])+'</b> ／ 後 <b>'+fmt(rebound[0])+'</b> mm<br>車身向上峰速　<b>'+bounce.toFixed(2)+' m/s</b><br>雙輪再離地　<b>'+(count?(top*1000).toFixed(1)+' mm':'無')+'</b>　'+(peak[0]>=rearMax-.01||peak[1]>=active.forkMax-.01?'觸底':'')+'<br>彈跳 '+count+' 次　觸底 前 '+hits[1]+' / 後 '+hits[0]+'<br>落地至穩定　'+settle+'</p>'
 const x=i=>24+i/1080*216
 $('plot').innerHTML='<g fill="#bfdbdb" font-size="10"><text y="13">'+max(130,active.forkMax)+'</text><text y="98" x="11">0</text><text x="23" y="113">0 s</text><text x="220" y="113">3 s</text></g><path stroke="#476169" d="M24 10H240M24 52H240M24 95H240"/>'+[0,1].map(i=>'<polyline fill="none" stroke-width="1.7" stroke="'+(i?'#ffb569':'#7ff2d1')+'" points="'+samples.map((row,n)=>x(n)+','+(95-row[i+4]*85/max(130,active.forkMax))).join(' ')+'"/>').join('')+'<path id=cursor d="M0 4V99" stroke="white"/>'
 $('keys').textContent='拖動時間軸檢查回彈　P 暫停　G 重落　R 回地面'
 $('reset').textContent='回到地面'
}
function playDrop(dt){
 if(current.ready)return
 if(!paused&&!$('custom').open)playTime=min(3,playTime+dt*+$('rate').value)
 let i=Math.round(playTime*360),s=current.samples[i]
 r.bend=s[9];r.y=s[1];r.t=s[3]*PI/180;r.ax[0].u=s[4];r.ax[1].u=s[5]
 $('seek').value=i;$('cursor').setAttribute('transform','translate('+(24+i*.2)+' 0)')
 if(playTime===3){paused=true;$('auto').textContent='重播'}
}
function dropStatus(){
 if(current.ready){$('msg').textContent='平地靜止　按 G 落下　'+Math.round(height*100)+' cm';return}
 $('msg').textContent=playTime.toFixed(2)+' s　'+(current.tipped?'翻覆風險，超過約 60° 停算':playTime*360<current.first?'自由落下':playTime===3?'測試完成':'落地反應')+'　'+Math.round(current.h*100)+' cm'
 $('stale').textContent=current.settings!==settings(height)?'設定已變更，請重新落下。':'雙輪離地超過 1 mm 計一次。觀測 3 秒。'
}
$('drop').onclick=()=>{standby();if(innerWidth<=1000)document.querySelector('aside').classList.add('open')}
$('go').onclick=()=>{release();if(innerWidth<=1000)document.querySelector('aside').classList.remove('open')}
$('height').oninput=e=>{height=e.target.value/100;$('hval').textContent=e.target.value+' cm'}
$('seek').oninput=e=>{playTime=e.target.value/360;paused=true;setAuto(false)}
$('plot').onclick=e=>{let b=$('plot').getBoundingClientRect();$('seek').value=clamp(((e.clientX-b.left)*244/b.width-24)/216)*1080;$('seek').oninput({target:$('seek')})}
$('csv').onclick=()=>{
 let a=document.createElement('a')
 let data=['time_s,frame_ref_m,vy_mps,pitch_deg,rear_mm,fork_mm,shock_mm,rear_N,front_N,bend,clearance_mm,total_kg',...current.samples.map(row=>row.map(x=>x.toFixed(6)).join(','))]
 a.href=URL.createObjectURL(new Blob([data.join('\n')],{type:'text/csv'}));a.download='drop-'+Math.round(current.h*100)+'cm.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
$('dropApply').onclick=()=>{if(!checkFrame(frame)){install(true);standby()}}

function updateLoad(){
 $('total').textContent='垂直落下 · '+totalKg()+' kg'
 $('weightRow').style.display=loadMode==='empty'?'none':'block'
 $('kg').value=$('mass').value=riderKg
 graph()
}
$('mass').oninput=e=>{riderKg=+e.target.value;updateLoad()}
$('kg').onchange=e=>{riderKg=clamp(Math.round(+e.target.value||riderKg),30,150);updateLoad()}
$('pitch').oninput=e=>{pitchDeg=+e.target.value;$('ang').textContent=pitchDeg+'°'}
$('load').onchange=e=>{loadMode=e.target.value;updateLoad();standby()}
updateLoad()

document.querySelector('aside').addEventListener('input',e=>{
 if(dropMode&&e.target.matches('#mass,#height,#pitch,#gas input,#setup input'))standby()
})
$('kg').addEventListener('change',()=>{if(dropMode)standby()})
$('restore').addEventListener('click',()=>{if(dropMode)standby()})
