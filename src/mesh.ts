// Narrow glTF 2.0 loader for the uncompressed, tightly packed game assets.
type Model={accessors:{bufferView:number,count:number,componentType:number,type:string}[],
 bufferViews:{byteOffset:number,byteLength:number}[],
 meshes:{primitives:{attributes:Record<string,number>,indices:number}[]}[],
 skins:{inverseBindMatrices:number}[]}
export function geometry(file:ArrayBuffer){
 const header=new DataView(file),len=header.getUint32(12,true)
 if(header.getUint32(0,true)!==0x46546c67||header.getUint32(4,true)!==2)throw Error("Invalid glTF")
 const json:Model=JSON.parse(new TextDecoder().decode(new Uint8Array(file,20,len)))
 function read(id:number){
   const a=json.accessors[id],v=json.bufferViews[a.bufferView]
   const Type=a.componentType===5126?Float32Array:Uint16Array
   return new Type(file,28+len+v.byteOffset,v.byteLength/Type.BYTES_PER_ELEMENT)
 }
 const bind=read(json.skins[0].inverseBindMatrices)
 const vertices:number[]=[],indices:number[]=[],ranges:{first:number,size:number}[]=[]
 for(let i=0;i<4;i++)vertices.push(i&1,i>>1,0,0,0,0,0,0,0,0,0,0)
 indices.push(0,1,2,2,1,3);ranges.push({first:0,size:6})
 for(const mesh of json.meshes){
   const prim=mesh.primitives[0],a=prim.attributes
   const pos=read(a.POSITION),n=read(a.NORMAL),c=read(a.COLOR_0)
   const joints=a.JOINTS_0===undefined?null:read(a.JOINTS_0)
   const weights=joints?read(a.WEIGHTS_0):null
   const first=indices.length,shadow=vertices.length/12
   for(let i=0;i<10;i++){
     const theta=2*Math.PI*i/10
     vertices.push(.39*Math.cos(theta),0,.36*Math.sin(theta),0,0,1,0,0,0,0,0,-1)
     if(i>=2)indices.push(shadow,shadow+i-1,shadow+i)
   }
   const start=vertices.length/12
   for(let i=0;i<pos.length/3;i++){
     const j=joints?joints[4*i]:0,k=i*3
     if(weights&&weights[4*i]!==1)throw Error('Expected rigid skin')
     vertices.push(pos[k],pos[k+1],pos[k+2],j,n[k],n[k+1],n[k+2],-bind[j*16+13],c[k],c[k+1],c[k+2],1)
   }
   for(const i of read(prim.indices))indices.push(i+start)
   ranges.push({first,size:indices.length-first})
 }
 ranges.push(ranges[0])
 return {vertices:new Float32Array(vertices),indices:new Uint16Array(indices),ranges}
}
export type Mesh=ReturnType<typeof geometry>
