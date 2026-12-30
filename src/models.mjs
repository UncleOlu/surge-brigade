// Original low-poly game art. Y is up, +Z faces the camera.
import {writeFileSync} from 'node:fs'
const pivots=[0,.32,.32,.61,.61]
const nodes=pivots.map((y,i)=>({name:['Root','Left leg','Right leg','Left arm','Right arm'][i],translation:[0,y,0]}))
nodes[0].children=[1,2,3,4]
const doc={asset:{version:'2.0',generator:'Surge Brigade'},scene:0,scenes:[{nodes:[0]}],nodes,meshes:[],accessors:[],buffers:[],bufferViews:[]}
let chunks=[],offset=0
function acc(data,type,position=false){
 const dims={SCALAR:1,VEC3:3,VEC4:4,MAT4:16}[type],bytes=Buffer.from(data.buffer)
 let a={bufferView:doc.bufferViews.length,count:data.length/dims,type,componentType:data instanceof Uint16Array?5123:5126}
 if(position)for(let op of ['min','max'])a[op]=[0,1,2].map(k=>Math[op](...data.filter((_,j)=>j%3===k)))
 doc.bufferViews.push({buffer:0,...(type==='MAT4'?{}:{target:type==='SCALAR'?34963:34962}),byteOffset:offset,byteLength:bytes.length})
 let pad=(4-bytes.length%4)%4;chunks.push(bytes,Buffer.alloc(pad));offset+=bytes.length+pad
 return doc.accessors.push(a)-1
}
doc.skins=[{joints:[0,1,2,3,4],skeleton:0,inverseBindMatrices:acc(new Float32Array(pivots.flatMap(y=>[1,0,0,0,0,1,0,0,0,0,1,0,0,-y,0,1])),'MAT4')}]
let pos=[],norm=[],col=[],joints=[],weights=[],indices=[]
function vertex(x,y,z,n,c,b){
 pos.push(x,y,z);norm.push(...n);col.push(...c);joints.push(b,0,0,0);weights.push(1,0,0,0)
}
function save(name,skin=false){
 const f=(v,d='VEC3',p=false)=>acc(new Float32Array(v),d,p)
 let attributes={POSITION:f(pos,'VEC3',true),NORMAL:f(norm),COLOR_0:f(col)}
 if(skin)Object.assign(attributes,{JOINTS_0:acc(new Uint16Array(joints),'VEC4'),WEIGHTS_0:f(weights,'VEC4')})
 const mesh=doc.meshes.length
 doc.meshes.push({name,primitives:[{attributes,indices:acc(new Uint16Array(indices),'SCALAR')}]})
 doc.scenes[0].nodes.push(nodes.push({mesh,...(skin?{skin:0}:{})})-1)
 pos=[];norm=[];col=[];joints=[];weights=[];indices=[]
}
function ell(x,y,z,w,h,d,c,b=0,m=7,r=4){
 const k=pos.length/3
 for(let j=0;j<=r;j++)for(let i=0;i<m;i++){
  const a=i*2*Math.PI/m,t=j*Math.PI/r,u=Math.cos(a)*Math.sin(t),v=Math.cos(t),s=Math.sin(a)*Math.sin(t)
  let n=[u/w,v/h,s/d],l=Math.hypot(...n)
  vertex(x+u*w,y+v*h,z+s*d,n.map(g=>g/l),c,b)
  if(j<r){let p=k+j*m+i,q=k+j*m+(i+1)%m;if(j>0)indices.push(p,q,p+m);if(j+1<r)indices.push(q,q+m,p+m)}
 }
}
function box(x,y,z,w,h,d,c,b=0){
 for(let a=0;a<3;a++)for(let sign of [-1,1]){
  let k=pos.length/3,n=[0,0,0];n[a]=sign
  for(let [i,j] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
   let v=n.slice();v[(a+1)%3]=i*sign;v[(a+2)%3]=j
   vertex(x+v[0]*w,y+v[1]*h,z+v[2]*d,n,c,b)
  }
  indices.push(k,k+1,k+2,k,k+2,k+3)
 }
}
const red=[.99,.095,.145],dark=[.035,.085,.18],gold=[1,.78,.1],ice=[.68,.94,1]
ell(0,.46,0,.255,.255,.18,red)
box(0,.336,0,.21,.034,.15,dark)
ell(0,.825,0,.34,.33,.31,red,0,12,7)
ell(0,.78,.191,.307,.139,.153,dark,0,10,5)
for(let i of [-1,1]){
 let b=i<0?1:2
 box(.132*i,.22,0,.089,.107,.098,red,b)
 box(.132*i,.102,.038,.104,.078,.133,dark,b)
 ell(.292*i,.52,0,.105,.155,.109,red,b+2,6,3)
 ell(.317*i,.40,.076,.107,.105,.119,dark,b+2,6,3)
 box(.112*i,.794,.334,.069,.033,.012,[1,.97,.51])
}
box(0,1.099,.116,.052,.031,.111,ice)
save('Vanguard',true)
ell(0,.29,0,.46,.4,.41,[.21,.27,.37],0,7,3)
ell(-.13,.54,0,.32,.31,.35,[.51,.58,.64],0,6,3)
box(0,.38,.21,.32,.053,.166,gold)
save('Barricade')
box(0,.15,0,.47,.15,.35,dark)
box(0,.43,0,.33,.16,.27,[.22,.37,.51])
box(0,.69,0,.31,.13,.25,gold)
box(0,.87,0,.4,.07,.31,ice)
save('Beacon')
doc.buffers=[{byteLength:offset}]
let json=JSON.stringify(doc);json+=' '.repeat((4-json.length%4)%4)
const header=(...a)=>Buffer.from(new Uint32Array(a).buffer)
writeFileSync('brigade.glb',Buffer.concat([header(0x46546c67,2,28+json.length+offset,json.length,0x4e4f534a),Buffer.from(json),header(offset,0x004e4942),...chunks]))
