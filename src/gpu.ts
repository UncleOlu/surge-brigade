import {wgsl,glVertex,glFragment} from './shaders'
import type {Mesh} from './mesh'
export type Pipeline={engine:string,resize:()=>void,paint:(data:Float32Array,n:number,counts:Int32Array,view:Float32Array)=>void}
const stride=48,capacity=stride*12288
export function webgl(gl:WebGL2RenderingContext,m:Mesh,sheet:HTMLCanvasElement):Pipeline{
 const program=gl.createProgram()!
 for(const [type,code] of [[gl.VERTEX_SHADER,glVertex],[gl.FRAGMENT_SHADER,glFragment]] as const){
   const shader=gl.createShader(type)!
   gl.shaderSource(shader,code);gl.compileShader(shader)
   if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(String(gl.getShaderInfoLog(shader)))
   gl.attachShader(program,shader);gl.deleteShader(shader)
 }
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(String(gl.getProgramInfoLog(program)))
 gl.useProgram(program)
 const uniform=gl.getUniformLocation(program,'view')
 gl.bindVertexArray(gl.createVertexArray())
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer())
 gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,m.indices,gl.STATIC_DRAW)
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
 gl.bufferData(gl.ARRAY_BUFFER,m.vertices,gl.STATIC_DRAW)
 for(let i=0;i<6;i++){
   gl.enableVertexAttribArray(i)
   if(i<3)gl.vertexAttribPointer(i,4,gl.FLOAT,false,stride,i*16)
   else gl.vertexAttribDivisor(i,1)
 }
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
 gl.bufferData(gl.ARRAY_BUFFER,capacity,gl.DYNAMIC_DRAW)
 gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
 gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true)
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,sheet)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAX_LEVEL,3);gl.generateMipmap(gl.TEXTURE_2D)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
 gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL)
 return {engine:'WebGL 2 · WASM',resize(){gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight)},
 paint(data,n,counts,view){
   gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
   gl.uniform4fv(uniform,view)
   if(n)gl.bufferSubData(gl.ARRAY_BUFFER,0,data,0,n*12)
   for(let i=0,base=0;i<counts.length;i++){
     if(!counts[i])continue
     for(let j=0;j<3;j++)gl.vertexAttribPointer(j+3,4,gl.FLOAT,false,stride,base*stride+j*16)
     gl.drawElementsInstanced(gl.TRIANGLES,m.ranges[i].size,gl.UNSIGNED_SHORT,2*m.ranges[i].first,counts[i])
     base+=counts[i]
   }
 }}
}
export async function webgpu(device:GPUDevice,format:GPUTextureFormat,m:Mesh,
 upload:(tex:GPUTexture)=>void,target:()=>GPUTexture,canvas:{width:number,height:number}):Promise<Pipeline>{
 const shader=device.createShaderModule({code:wgsl})
 const layout=(base:number):GPUVertexBufferLayout=>({arrayStride:stride,stepMode:base?'instance':'vertex',
   attributes:[0,1,2].map(i=>({shaderLocation:i+base,offset:i*16,format:'float32x4'}))})
 const blend:GPUBlendComponent={srcFactor:'one',dstFactor:'one-minus-src-alpha'}
 const pipeline=await device.createRenderPipelineAsync({layout:'auto',
   vertex:{module:shader,entryPoint:'vs',buffers:[layout(0),layout(3)]},
   fragment:{module:shader,entryPoint:'fs',targets:[{format,blend:{color:blend,alpha:blend}}]},
   depthStencil:{format:'depth24plus',depthWriteEnabled:true,depthCompare:'less-equal'}})
 const queue=device.queue
 const buffer=(size:number,usage:number)=>device.createBuffer({size,usage:usage|GPUBufferUsage.COPY_DST})
 const vertices=buffer(m.vertices.byteLength,GPUBufferUsage.VERTEX)
 const indices=buffer(m.indices.byteLength,GPUBufferUsage.INDEX)
 const instances=buffer(capacity,GPUBufferUsage.VERTEX),uniform=buffer(16,GPUBufferUsage.UNIFORM)
 queue.writeBuffer(vertices,0,m.vertices);queue.writeBuffer(indices,0,m.indices)
 const image=device.createTexture({format:'rgba8unorm',size:[2048,2048],mipLevelCount:4,
   usage:GPUTextureUsage.COPY_DST|GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.RENDER_ATTACHMENT})
 upload(image)
 const resources=device.createBindGroup({layout:pipeline.getBindGroupLayout(0),entries:[
   {binding:0,resource:{buffer:uniform}},{binding:1,resource:image.createView()},
   {binding:2,resource:device.createSampler({minFilter:'linear',magFilter:'linear',mipmapFilter:'linear'})}]})
 let depth:GPUTexture,depthView:GPUTextureView
 return {engine:'WebGPU · WASM',resize(){
   depth?.destroy();depth=device.createTexture({format:'depth24plus',size:[canvas.width,canvas.height],usage:GPUTextureUsage.RENDER_ATTACHMENT})
   depthView=depth.createView()
 },paint(data,n,counts,view){
   queue.writeBuffer(uniform,0,view.buffer as ArrayBuffer,view.byteOffset,16)
   if(n)queue.writeBuffer(instances,0,data.buffer as ArrayBuffer,data.byteOffset,n*stride)
   const enc=device.createCommandEncoder()
   const pass=enc.beginRenderPass({colorAttachments:[{view:target().createView(),loadOp:'clear',storeOp:'store',clearValue:[0,0,0,0]}],
     depthStencilAttachment:{view:depthView,depthClearValue:1,depthLoadOp:'clear',depthStoreOp:'discard'}})
   pass.setPipeline(pipeline);pass.setBindGroup(0,resources)
   pass.setVertexBuffer(0,vertices);pass.setVertexBuffer(1,instances);pass.setIndexBuffer(indices,'uint16')
   for(let i=0,base=0;i<counts.length;i++){
     if(counts[i])pass.drawIndexed(m.ranges[i].size,counts[i],m.ranges[i].first,0,base)
     base+=counts[i]
   }
   pass.end();queue.submit([enc.finish()])
 }}
}
