const fs=require('fs'),assert=require('assert')
Function('assert',['linkage','air','physics'].map(n=>fs.readFileSync(n+'.js','utf8')).join('\n')+`
for(let [name,p,d,kg,hip,f] of [['Base',24,.48,75],['Low',14,.48,75],['Slow',24,.9,75],['Light',24,.48,60],['Back',24,.48,75,true],['Link',24,.48,75,false,example],['Repeat',24,.48,75]]){
 active=f||stock;rearMax=maxRear();psi[0]=p;tune[1]=d;riderKg=kg
 let q=new Rig(),j=0
 for(;j<10800&&!q.fail;j++)q.step(1/360,{ArrowUp:true,KeyA:hip&&q.x>18&&q.x<26})
 console.log(name,j,(j/360).toFixed(3),q.x.toFixed(2),Math.round(q.loss),Math.round(q.roll))
 assert(q.x>=60&&abs(j/360-{Base:9.017,Low:9.222,Slow:9.053,Light:8.506,Back:9.167,Link:8.975,Repeat:9.017}[name])<.05,name)
}
`)(assert)
