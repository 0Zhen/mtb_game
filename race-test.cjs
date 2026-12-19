const fs=require('fs'),assert=require('assert')
Function('assert',['linkage','air','physics'].map(n=>fs.readFileSync(n+'.js','utf8')).join('\n')+`
for(let [name,p,d,kg,hip,f] of [['Base',24,.48,75],['Low',14,.48,75],['Slow',24,.9,75],['Light',24,.48,60],['Back',24,.48,75,true],['Link',24,.48,75,false,example],['Repeat',24,.48,75]]){
 active=f||stock;rearMax=maxRear();psi[0]=p;tune[1]=d;riderKg=kg
 let q=new Rig(),j=0
 for(;j<10800&&!q.fail&&q.x<60;j++)q.step(1/360,{ArrowUp:true,KeyA:hip&&q.x>18&&q.x<26})
 console.log(name,j,(j/360).toFixed(3),q.x.toFixed(2),Math.round(q.loss),Math.round(q.roll))
 // Back: hips fully back (45 cm) while pedaling over the 24 m hill loops out, as on a real bike.
 if(name==='Back'){assert(q.crashed&&q.t>1&&q.x<26,'Back 應在 24 m 坡後翻');continue}
 assert(q.x>=60&&abs(j/360-{Base:9.483,Low:9.669,Slow:9.514,Light:9.025,Link:9.383,Repeat:9.483}[name])<.05,name)
}
`)(assert)
