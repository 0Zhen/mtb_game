let riderKg=75,loadMode="fixed",pitchDeg=0;function totalKg(){return 13+(loadMode==="empty"?0:riderKg)}
// Effective areas in mm², chambers in cm³, gauge pressure in psi.
// Equal areas, equalised at extension; polytropic, no seal friction.
const air=[{p:208,V:85,N:17,A:1150},{p:90,V:170,N:28,A:850}]
function springForce(i,mm){
 if(mm<0&&mm>=-.001)mm=0
 const {p,N,A}=air[i],dv=A*mm/1000,V=air[i].V+Math.max(0,i?active.forkMax-130:active.shockMax-45)*A/1000
 if(V<=dv||mm<0)throw Error('氣室容積或行程無效')
 return (p*.006894757+.101325)*A*((V/(V-dv))**1.25-(N/(N+dv))**1.25)
}
function wheelLoad(i,mm){
 return i?springForce(1,mm)/dims().dy:springForce(0,solve(mm).s)*ratio(mm)
}
function sag(i){return staticPose().ax[i].u}
