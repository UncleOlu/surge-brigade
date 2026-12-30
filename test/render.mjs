import {create,globals} from 'webgpu'
import {createCanvas} from '@napi-rs/canvas'
import {readFileSync as read,writeFileSync} from 'node:fs'
import {buildSync} from 'esbuild'
import vm from 'node:vm'
import assert from 'node:assert/strict'
Object.assign(globalThis,globals)
const js=buildSync({stdin:{contents:"export * from './src/gpu';export * from './src/mesh';export * from './src/engine'",resolveDir:process.cwd()},bundle:true,write:false,format:'esm'}).outputFiles[0].text
const {geometry,webgpu,Field}=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'))
const gpu=create([]),adapter=await gpu.requestAdapter(),device=await adapter.requestDevice()
let errors=[]
device.addEventListener('uncapturederror',e=>errors.push(e.error.message))
const canvas=()=>Object.assign(createCanvas(2,2),{parentElement:{style:{}}})
const bg=canvas(),screen=canvas()
const sandbox={document:{createElement:canvas},Brigade:{Field},innerWidth:440,innerHeight:956,devicePixelRatio:3,console}
const source=['art','batch','sprites','campaign','battle','fort','siege','scene'].map(n=>read(n+'.js','utf8')).join('\n')
const {Scene,Campaign,Battle,Siege,atlas}=vm.runInNewContext(source+'\n;({Scene,Campaign,Battle,Siege,atlas:buildArt()})',sandbox)
const wasm=(await WebAssembly.instantiate(read('crowd.wasm'))).instance.exports
const m=geometry(Uint8Array.from(read('brigade.glb')).buffer)
const format='rgba8unorm'
let target
const pipe=await webgpu(device,format,m,tex=>{
 for(let i=0;i<4;i++){
  const w=2048>>i,t=createCanvas(w,w),c=t.getContext('2d')
  c.drawImage(atlas.sheet,0,0,w,w)
  const data=c.getImageData(0,0,w,w).data
  for(let j=0;j<data.length;j+=4)for(let k=0;k<3;k++)data[j+k]*=data[j+3]/255
  device.queue.writeTexture({texture:tex,mipLevel:i},data,{bytesPerRow:w*4},[w,w])
 }
},()=>target,screen)
const field=new Field(screen,atlas,wasm,pipe)
const scene=new Scene(screen,bg,atlas,field)
for(let [level,landscape] of [[1,false],[35,false],[0,true],[101,false],[102,false],[103,false],[104,true],[105,false],[106,false],[107,false]]){
 if(process.argv[2]!==undefined&&level!==Number(process.argv[2]))continue
 sandbox.innerWidth=landscape?956:440;sandbox.innerHeight=landscape?440:956
 const world=level>100?new Siege(level-100):level?new Campaign(level,()=>{},level===35?5:0,42):new Battle(3)
 if(level&&level<100)world.terrain(0)
 if(level===104){world.turn=1;world.surge=2}
 if(level===105){world.heats=[.3,.89]}
 if(level===106){world.turn=2;world.surge=1.2}
 if(level===107){
  for(let j=0;j<900;j++){
   world.aim=j<80?-1:0
   if(world.distance<3)world.power()
   world.step(1/60)
  }
  world.reserve=22500;world.distance=9.8;world.phase=1;world.shieldHits=5
 }
 scene.bind(world)
 if(level===35){world.blues.push({from:0,i:0,n:999,column:4,target:4,p:.5});scene.effect('impact',1,999)}
 const {width:w,height:h}=screen,bpr=Math.ceil(w/64)*256
 target=device.createTexture({format,size:[w,h],usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.COPY_SRC})
 const buf=device.createBuffer({size:bpr*h,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ})
 for(let i=0;i<2;i++)scene.render(.016,level===1||level===101)
 const enc=device.createCommandEncoder()
 enc.copyTextureToBuffer({texture:target},{buffer:buf,bytesPerRow:bpr},[w,h])
 device.queue.submit([enc.finish()])
 await buf.mapAsync(GPUMapMode.READ)
 const data=new Uint8Array(buf.getMappedRange())
 const layer=createCanvas(w,h),c=layer.getContext('2d'),p=c.createImageData(w,h)
 let opaque=0
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  let v=y*bpr+x*4,k=(y*w+x)*4,a=data[v+3]
  if(a>220)opaque++
  if(a)for(let i=0;i<3;i++)p.data[k+i]=data[v+i]*255/a
  p.data[k+3]=a
 }
 assert.deepEqual(errors,[]);assert(opaque>w*h*.045)
 assert(field.counts[1]>0&&field.counts[level>100?4:3]>0)
 console.log({level,w,h,instances:[...field.counts],opaque})
 if(process.env.SNAPSHOT){
   c.putImageData(p,0,0);bg.getContext('2d').resetTransform();bg.getContext('2d').drawImage(layer,0,0)
   const t=createCanvas(w/3,h/3);t.getContext('2d').drawImage(bg,0,0,w/3,h/3)
   writeFileSync(process.env.SNAPSHOT+level+'.png',t.toBuffer('image/png'))
 }
 buf.unmap();buf.destroy();target.destroy()
}
device.destroy()
