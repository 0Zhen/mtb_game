const T=THREE,$=id=>document.getElementById(id),V=(...args)=>new T.Vector3(...args)
const renderer=new T.WebGLRenderer({canvas:$('bike'),alpha:true,antialias:true})
const bikeScene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.01,50)
cam.position.z=8
bikeScene.add(new T.HemisphereLight(0xffffff,0xb8c3ca,1.7))
let key=new T.DirectionalLight(0xfff1d8,2.3);key.position.set(3,6,4);bikeScene.add(key)
const riderSurface=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.57,metalness:.13})
function geom(p,_,other){
 let g=new T.BufferGeometry()
 g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(other.normal[0],3))
 let c=other.tint[0];for(let i=0;i<c.length;i++)c[i]=c[i]**2.15
 g.setAttribute('color',new T.BufferAttribute(c,3));return g
}
function mesh(g,m,p){let a=new T.Mesh(g,m);p.add(a);return a}
const cycle=new T.Group();bikeScene.add(cycle);
const meta=/*META*/;
const raw=await new Response(new Blob([Uint8Array.from(atob('/*BIN*/'),x=>x.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer();
let ofs=0,actors=[cycle],objectsByID={};
for(let [id,title,n,indexCount,level] of meta){
 let array=new Float32Array(raw,ofs,n*11);ofs+=array.byteLength;
 let ix=new Uint16Array(raw,ofs,indexCount);ofs+=ix.byteLength;
 const P=new Float32Array(3*n),N=new Float32Array(3*n),C=new Float32Array(3*n),M=new Float32Array(n),K=new Float32Array(n);
 for(let i=0;i<n;i++){
   for(let j=0;j<3;j++){let a=i*3+j; P[a]=array[11*i+j];N[a]=array[11*i+3+j];C[a]=array[11*i+6+j]/255;}
   M[i]=array[11*i+9]/200;K[i]=array[11*i+10];
 }
 let g=geom(P,null,{normal:[N,3],tint:[C,3],finish:[M,1],fabric:[K,1]});
 g.setIndex(new T.BufferAttribute(ix,1));
 let o=mesh(g,riderSurface,cycle);o.name=title;o.userData.level=level;objectsByID[id]=o;actors.push(o)
}
const keys=new Float32Array(raw,ofs),stride=8+actors.length*10,auxQ=new T.Quaternion(),row=new Float32Array(8);
function applyKey(o,i,q){
 let v=stride*floor(q)+8+i*10,w=min(floor(q)+1,217)*stride+8+i*10,a=q-floor(q);
 o.position.set(mix(keys[v],keys[w],a),mix(keys[v+1],keys[w+1],a),mix(keys[v+2],keys[w+2],a));
 o.quaternion.fromArray(keys,v+3).slerp(auxQ.fromArray(keys,w+3),a);
 o.scale.set(mix(keys[v+7],keys[w+7],a),mix(keys[v+8],keys[w+8],a),mix(keys[v+9],keys[w+9],a));
}
