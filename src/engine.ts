import {geometry} from './mesh'
import {webgpu,webgl,type Pipeline} from './gpu'
type Crowd={memory:WebAssembly.Memory,source:()=>number,sorted:()=>number,sizes:()=>number,reset:()=>void,solve:(n:number,dt:number,cell:number)=>void}
type Atlas={sheet:HTMLCanvasElement,pack:Record<string,number[]>}
type World={status:string,slow?:number,step:(seconds:number)=>void}
type Run={carry:number,delta:number,phase:number}
export function tick(world:World,run:Run,classic:boolean,reduced:boolean,elapsed:number){
 const step=classic?1/120:1/60
 if((world.slow??0)>0&&!reduced){world.slow!-=elapsed;elapsed*=.59}
 run.delta=elapsed;run.carry+=elapsed
 while(run.carry>=step&&world.status==='live'){world.step(step);run.carry-=step}
 run.phase=Math.min(1,Math.max(0,run.carry/step))
}
export function aim(x:number,y:number,width:number,height:number,span:number){
 const depth=Math.min(.712,Math.max(.492,(y||height)/height))
 return Math.max(-1.18,Math.min(1.18,(x-width/2)*3/(span*(1+(depth-.47)*.72))))
}
export class Field {
 count=0;time=0;dt=0;cell=16;reduced=false
 view=new Float32Array(4)
 input:Float32Array;output:Float32Array;counts:Int32Array
 get engine(){return this.pipe.engine}
 constructor(public canvas:HTMLCanvasElement,private atlas:Atlas,private wasm:Crowd,private pipe:Pipeline){
   const buf=wasm.memory.buffer
   this.input=new Float32Array(buf,wasm.source(),12288*12)
   this.output=new Float32Array(buf,wasm.sorted(),12288*12)
   this.counts=new Int32Array(buf,wasm.sizes(),5)
 }
 resize(w:number,h:number,d:number){
   this.canvas.width=Math.max(1,Math.round(w*d));this.canvas.height=Math.max(1,Math.round(h*d))
   this.view[0]=w;this.view[1]=h
   this.cell=Math.max(2,Math.min(w*.909,h*.86)/24)
   this.wasm.reset();this.pipe.resize()
 }
 begin(t:number,dt:number,reduced:boolean){
   this.count=0;this.time=t;this.dt=dt;this.reduced=reduced
   this.view[2]=reduced?0:.19*Math.sin(t*.85)
   this.view[3]=reduced?1:.5+.5*Math.cos(t*5)
 }
 draw(key:string|number,x:number,y:number,w:number,h:number,alpha=1,id=-1){
   const i=this.count++*12,a=this.input
   if(i>=a.length)throw Error('Unit capacity')
   let kind=0,phase=0
   if(typeof key==='number'&&key<8&&id>=0){
     kind=w>=this.cell*.82?(key<4?1:2):-1
     if(kind>0&&!this.reduced)phase=Math.sin(this.time*(kind===1?12:17)+id*2.41)
   }else if(key==='rock')kind=3
   else if(key==='beacon')kind=4
   if(kind<=0){
     const s=this.atlas.pack[key]
     a[i+4]=s[0];a[i+5]=s[1];a[i+6]=s[2];a[i+7]=s[3]
   }
   a[i]=x;a[i+1]=y;a[i+2]=w;a[i+3]=h;a[i+8]=kind;a[i+9]=alpha;a[i+10]=phase;a[i+11]=id
 }
 end(){
   this.wasm.solve(this.count,this.dt,this.cell)
   this.pipe.paint(this.output,this.count,this.counts,this.view)
 }
}
async function bytes(url:string){
 const r=await fetch(url,{signal:AbortSignal.timeout(8000)})
 if(!r.ok)throw Error(url)
 return r.arrayBuffer()
}
export async function start(canvas:HTMLCanvasElement,atlas:Atlas,lost:()=>void){
 const pref=new URLSearchParams(location.search).get('renderer')
 if(pref==='2d')return null
 const [wasm,file]=await Promise.all([bytes('crowd.wasm').then(b=>WebAssembly.instantiate(b)),bytes('brigade.glb')])
 const core=wasm.instance.exports as unknown as Crowd,m=geometry(file)
 function replace(){
   const copy=canvas.cloneNode(false) as HTMLCanvasElement
   canvas.replaceWith(copy);canvas=copy
 }
 if(navigator.gpu&&pref!=='gl'){
   let dev:GPUDevice|undefined
   try{
     const gpu=navigator.gpu
     const adapter=await gpu.requestAdapter()
     if(adapter){
       const device=dev=await adapter.requestDevice()
       const format=gpu.getPreferredCanvasFormat()
       device.pushErrorScope('validation')
       const ctx=canvas.getContext('webgpu')!
       ctx.configure({device,format,alphaMode:'premultiplied'})
       const pipe=await webgpu(device,format,m,tex=>{
         let src=atlas.sheet
         for(let i=0;i<4;i++){
           if(i){
             const tmp=document.createElement('canvas')
             tmp.width=tmp.height=2048>>i
             tmp.getContext('2d')!.drawImage(src,0,0,tmp.width,tmp.height);src=tmp
           }
           device.queue.copyExternalImageToTexture({source:src},{texture:tex,mipLevel:i,premultipliedAlpha:true},[src.width,src.height])
         }
       },()=>ctx.getCurrentTexture(),canvas)
       const error=await device.popErrorScope()
       if(error)throw Error(error.message)
       device.lost.then(lost);device.addEventListener('uncapturederror',lost,{once:true})
       return new Field(canvas,atlas,core,pipe)
     }
   }catch(e){dev?.destroy();console.warn('Using WebGL',e);replace()}
 }
 try{
   const gl=canvas.getContext('webgl2',{alpha:true,antialias:false,depth:true,premultipliedAlpha:true})
   if(gl){
     const pipe=webgl(gl,m,atlas.sheet)
     canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost()},{once:true})
     return new Field(canvas,atlas,core,pipe)
   }
 }catch(e){console.warn('Using compatibility mode',e);replace()}
 return null
}

// Tie each frame to an absolute deadline. On a 120 Hz callback stream,
// a 90 FPS target must draw three frames every four callbacks. Resetting
// the timer after every draw would instead cap the game at 60 FPS.
export class Pacer {
 private next=0
 private rate=0
 due(now:number,rate:number,force=false){
   const interval=1000/rate
   if(force||rate!==this.rate||now>=this.next+interval){
     this.rate=rate;this.next=now+interval;return true
   }
   if(now+0.8<this.next)return false
   this.next+=interval
   return true
 }
}
