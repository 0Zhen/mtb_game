function tabs(a){
 for(const [id,box] of [['ta','airbox'],['tg','stats'],['td','setup']]){
  $(box).hidden=id!==a;$(id).classList.toggle('on',id===a)
 }
}
for(let k of ['ta','tg','td'])$(k).onclick=()=>tabs(k)
function graph(){
 const vals=air.map((_,i)=>Array.from({length:101},(_,n)=>wheelLoad(i,n*(i?active.forkMax:rearMax)/100)))
 const peak=Math.max(1,Math.ceil(max(...vals.flat())/500))*500
 $('chart').innerHTML='<svg viewBox="0 0 242 126"><g fill="#c0d8d6" font-size="10"><text x="3" y="13">輪端力 N</text><text x="178" y="123">行程 100%</text><text x="0" y="30">'+peak+'</text><text x="17" y="108">0</text><text x="117" y="13" fill="#83eed1">後輪</text><text x="183" y="13" fill="#ffb569">前輪</text></g><path d="M32 26H235M32 66H235M32 106H235" stroke="#48626a"/>'+vals.map((a,i)=>'<polyline fill="none" stroke-width="2.4" stroke="'+(i?'#ffb569':'#83eed1')+'" points="'+a.map((y,x)=>[32+2*x,106-y*80/peak].join(',')).join(' ')+'"/>').join('')+'</svg>'
 const pose=staticPose(),[back,frontSag]=pose.ax.map(w=>w.u),shaft=solve(back).s
 const mm=(x,m)=>x.toFixed(1)+' mm　'+(100*x/(m||1)).toFixed(1)+'%'
 const label='靜態下沉 · 人車 '+totalKg()+' kg<br>前叉　'+mm(frontSag,active.forkMax)+'<br>後輪　'+mm(back,rearMax)+'<br>後避震器　'+mm(shaft,active.shockMax)
 $('sag').innerHTML=$('sagLive').innerHTML=label
 if(!labMode&&!dropMode&&lap&&!lap.n)Object.assign(r,pose)
}
for(let i=0;i<2;i++){
 for(let [k,title,lo,hi,unit] of [['p','氣壓',i?45:100,i?150:295,' psi'],['V','正氣室',i?139:66,i?220:112,' cm³'],['N','負氣室',i?15:9,i?60:34,' cm³']]){
  range('gas',(i?'前叉':'後避震')+title,air[i][k],hi,n=>{air[i][k]=n;graph()},lo,unit)
 }
}
$('restore').onclick=()=>document.querySelectorAll('#gas input').forEach(a=>{a.value=a.defaultValue;a.oninput()})
let frame=structuredClone(stock),drag=null,changed='L'
const names={P:'主樞軸',K:'後上叉接點',J:'延長件接點',L:'搖臂軸',F:'前固定座'}
const svg=$('drawing')
let viewFit
function sketch(){
 syncDims();const f=frame,limit=maxRear(f)
 $('deflect').max=limit;$('deflect').step='any'
 for(let id of ['forkMax','shockMax']){$(id).value=f[id];$(id+'Out').textContent=f[id]+' mm'}
 if(!drag||!viewFit){
  let pts=[f.A,fork(0,f),[f.reach,f.stack],[0,0],[-65,410],...Object.keys(names).map(id=>f[id])]
  let X=pts.map(p=>p[0]),Y=pts.map(p=>p[1]),s=min(.45,553/(max(...X)-min(...X)),301/(max(...Y)-min(...Y)))
  viewFit={s,x:310-s*(min(...X)+max(...X))/2,y:205+s*(min(...Y)+max(...Y))/2}
 }
 const d=+$('deflect').value,pt=([x,y])=>[viewFit.x+viewFit.s*x,viewFit.y-viewFit.s*y],str=p=>pt(p).join(',')
 let g=solve(d,f),all=Array.from({length:121},(_,i)=>solve(i*limit/120,f)),rr=all.map((_,i)=>1/ratio(i*limit/120,f))
 let poly=(pts,col,w=4)=>'<polyline points="'+pts.map(str).join(' ')+'" fill="none" stroke="'+col+'" stroke-width="'+w+'" stroke-linejoin="round"/>'
 let content='<defs><pattern id="grid" width="34.5" height="34.5" patternUnits="userSpaceOnUse" x="5" y="11"><path d="M34.5 0H0V34.5" fill="none" stroke="#dde8e5"/></pattern></defs><rect width="100%" height="100%" fill="url(#grid)"/>'
 const seat=[-88,420],top=[f.reach,f.stack],low=[f.reach+dims(f).dx*95,f.stack-dims(f).dy*95]
 const foot=(p,a,b)=>{let u=clamp(((p[0]-a[0])*(b[0]-a[0])+(p[1]-a[1])*(b[1]-a[1]))/dist(a,b)**2);return a.map((v,i)=>mix(v,b[i],u))}
 content+=poly([[0,0],seat,top,low,[0,0]],'#789a99',12)+poly([f.P,[0,0]],'#829798',10)+poly([foot(f.L,[0,0],seat),f.L],'#829798',10)+poly([f.F,foot(f.F,seat,top)],'#829798',9)
 let head=[f.reach,f.stack],ax=fork(0,f)
 content+=poly([head,ax],'#516c70',7)+poly([f.A,ax],'#b8bdba',1)
 content+='<text x="20" y="28" fill="#126e67" font-size="17">軸距 '+dims(f).base.toFixed(1)+' mm</text>'
 content+=poly([f.P,f.A,f.K,f.L,f.J,f.F],'#b8bdba',2)
 if(Number.isFinite(g.s)){
  content+=poly([f.P,g.a,g.k,f.L,g.j,g.k],'#0c786e',6)+poly([g.j,g.e,f.F],'#af6d26',6)+poly([g.e,f.F],'#213942',14)
 }
 content+=handles(f,head,ax,pt)
 for(let id of Object.keys(names)){
  let [x,y]=pt(f[id]);content+='<circle data-id="'+id+'" cx="'+x+'" cy="'+y+'" r="8" fill="#ef862b" stroke="white" stroke-width="2" style="cursor:grab"/><text x="'+(x-5)+'" y="'+(y+4)+'" pointer-events="none" font-size="13" font-weight="bold">'+id+'</text>'
 }
 let mx=max(3.5,...rr.filter(z=>Number.isFinite(z)&&z<20))
 content+='<rect x="630" y="20" width="310" height="365" rx="12" fill="#122f37"/><g fill="#def3ee" font-size="15"><text x="652" y="53">瞬時槓桿比　輪端 / 避震器</text><text x="652" y="233">0</text><text x="853" y="233">'+limit.toFixed(1)+' mm</text>'
 if(rr.every(z=>z>0&&z<=mx)){
  content+='<polyline points="'+rr.map((z,i)=>[655+2.1*i,210-133*z/mx].join(',')).join(' ')+'" fill="none" stroke="#74efc6" stroke-width="3"/><circle cx="'+(655+252*d/(limit||1))+'" cy="'+(210-133*1/ratio(d,f)/mx)+'" r="5" fill="#ffb254"/>'
 }
 let lines=[describe(f,changed),'避震壓縮　'+(Number.isFinite(g.s)?g.s.toFixed(2)+' / '+f.shockMax+' mm':'—'),'槓桿比　'+(ratio(d,f)>0&&Number.isFinite(ratio(d,f))?(1/ratio(d,f)).toFixed(2):'—'),'眼距　'+(Number.isFinite(g.s)?(190-g.s).toFixed(2)+' mm':'—')]
 svg.innerHTML=content+lines.map((s,i)=>'<text x="652" y="'+(270+i*29)+'">'+s+'</text>').join('')+'</g>'
 const issue=checkFrame(f)
 if(issue)$('result').textContent=issue
 else $('result').textContent='可用後輪行程 '+limit.toFixed(1)+' mm　·　後避震使用 '+solve(limit,f).s.toFixed(1)+' / '+f.shockMax+' mm　·　'+(limit<119.999?'避震器先觸底':'車架行程上限')
 $('dropApply').disabled=$('apply').disabled=$('inspect').disabled=!!issue
 $('result').style.color=!issue?'#087568':'#ac341e';$('mm').textContent=d.toFixed(1)+' mm'
}
$('deflect').oninput=sketch
$('design').onclick=()=>{held={};$('custom').showModal();sketch()}
$('exit').onclick=()=>$('custom').close()
$('undo').onclick=()=>{frame=structuredClone(stock);sketch()}
$('export').onclick=()=>{let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({version:3,frame},null,2)],{type:'application/json'}));a.download='frame.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
$('import').onclick=()=>$('file').click()
$('file').onchange=async e=>{try{let data=JSON.parse(await e.target.files[0].text()),next=structuredClone(stock);if(![1,2,3].includes(data.version))throw Error()
 if(data.version===3){for(let [id,lo,hi] of limits){let x=data.frame[id];if(!Number.isInteger(x)||x<lo||x>hi)throw Error();next[id]=x}}
 if(data.version>=2){for(let [id,,lo,hi] of specs){let x=data.frame[id];if(!Number.isFinite(x)||x<lo||x>hi)throw Error();next[id]=x}setStay(next)}
 for(let id of Object.keys(names)){let a=data.frame[id];if(!Array.isArray(a)||a.length!==2||!a.every(x=>Number.isFinite(x)&&abs(x)<Number.MAX_SAFE_INTEGER))throw Error();next[id]=a}
 frame=next;sketch()}catch{alert('請選擇由車架草圖匯出的 JSON 檔')}e.target.value=''}
$('sample').onclick=()=>{frame=structuredClone(example);changed='J';sketch()}
function install(inspect){
 if(checkFrame(frame))return
 active=limits.every(([id])=>frame[id]===stock[id])&&specs.every(([id])=>frame[id]===stock[id])&&Object.keys(names).every(id=>dist(frame[id],stock[id])<1e-8)?stock:structuredClone(frame)
 rearMax=maxRear();rear.max=rearMax;rear.step='any';front.max=active.forkMax;rear.value=min(u,rearMax);front.value=min(v,active.forkMax);rear.oninput();front.oninput()
 selectModel();graph();$("custom").close();held={};rem=0;switchMode(inspect)
 if(inspect){front.value=0;front.oninput();rear.value=$('deflect').value;rear.oninput();tabs('tg')}
}
$('apply').onclick=()=>install(false)
$('inspect').onclick=()=>install(true)
