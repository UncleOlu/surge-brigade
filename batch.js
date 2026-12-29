'use strict';
// The same pixel atlas backs both the instanced WebGL renderer and Canvas 2D.
class Atlas{
 constructor(){
  this.sheet=document.createElement('canvas');this.sheet.width=this.sheet.height=2048;
  this.c=this.sheet.getContext('2d');this.pack={};this.x=4;this.y=4;this.row=0
 }
 add(key,a){
  if(this.x+a.width>2044){this.x=4;this.y+=this.row+8;this.row=0}
  if(this.y+a.height>2044)throw Error('Atlas full at '+key);
  this.pack[key]=[this.x,this.y,a.width,a.height,a];
  this.c.drawImage(a,this.x,this.y);this.x+=a.width+8;this.row=Math.max(this.row,a.height)
 }
 make(key,w,h,paint){
  const a=document.createElement('canvas');a.width=w;a.height=h;
  paint(a.getContext('2d'),w,h);this.add(key,a)
 }
}
class Batch{
 constructor(canvas,atlas,force=false){
  this.canvas=canvas;this.atlas=atlas;this.data=new Float32Array(10000*9);
  this.items=atlas.pack;this.engine='Canvas 2D';this.count=0;
  let gl;
  try{
   if(!force)gl=canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:true,depth:false,stencil:false,antialias:false,preserveDrawingBuffer:false});
   if(gl){this.gl=gl;this.init();this.engine='WebGL 2';for(const v of Object.values(this.items))v[4]=null;return}
  }catch(e){
   console.warn('GPU renderer unavailable',e);
   if(gl){const copy=canvas.cloneNode(false);canvas.replaceWith(copy);this.canvas=copy}
   this.gl=null
  }
  this.ctx=this.canvas.getContext('2d')
 }
 init(){
  const g=this.gl,program=g.createProgram();
  function shader(type,code){
   const s=g.createShader(type);g.shaderSource(s,code);g.compileShader(s);
   if(!g.getShaderParameter(s,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(s));
   g.attachShader(program,s);g.deleteShader(s)
  }
  shader(g.VERTEX_SHADER,`#version 300 es
  precision highp float;
  layout(location=3) in vec2 corner;
  layout(location=0) in vec4 rect;
  layout(location=1) in vec4 src;
  layout(location=2) in float opacity;
  uniform vec2 viewSize;
  out vec2 uv;
  out float fade;
  void main(){

    vec2 pos=(rect.xy+corner*rect.zw)/viewSize;
    gl_Position=vec4(pos.x*2.0-1.0,1.0-pos.y*2.0,0.0,1.0);
    uv=(src.xy+corner*src.zw)/2048.0;
    fade=opacity;
  }`);
  shader(g.FRAGMENT_SHADER,`#version 300 es
  precision highp float;
  uniform sampler2D imageSheet;
  in vec2 uv;
  in float fade;
  out vec4 color;
  void main(){color=texture(imageSheet,uv)*fade;}`);
  g.linkProgram(program);if(!g.getProgramParameter(program,g.LINK_STATUS))throw Error(g.getProgramInfoLog(program));
  g.useProgram(program);this.res=g.getUniformLocation(program,'viewSize');
  g.uniform1i(g.getUniformLocation(program,'imageSheet'),0);
  g.bindVertexArray(g.createVertexArray());
  g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());
  g.bufferData(g.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1,1,1]),g.STATIC_DRAW);
  g.enableVertexAttribArray(3);g.vertexAttribPointer(3,2,g.FLOAT,false,8,0);g.vertexAttribDivisor(3,0);
  g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());
  g.bufferData(g.ARRAY_BUFFER,this.data.byteLength,g.DYNAMIC_DRAW);
  for(let i=0;i<3;i++){
   g.enableVertexAttribArray(i);g.vertexAttribPointer(i,i===2?1:4,g.FLOAT,false,36,i*16);g.vertexAttribDivisor(i,1)
  }
  g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,g.createTexture());
  g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
  g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,this.atlas.sheet);
  g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR);
  g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);
  g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAX_LEVEL,3);g.generateMipmap(g.TEXTURE_2D);
  g.disable(g.DEPTH_TEST);g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA);
 }
 resize(w,h,d){
  this.w=w;this.h=h;const a=this.canvas;
  a.width=Math.round(w*d);a.height=Math.round(h*d);
  if(this.gl){this.gl.viewport(0,0,a.width,a.height);this.gl.uniform2f(this.res,w,h)}
  else{this.ctx.setTransform(a.width/w,0,0,a.height/h,0,0);this.ctx.imageSmoothingEnabled=true}
 }
 begin(){this.count=0;if(this.ctx){this.ctx.globalAlpha=1;this.ctx.clearRect(0,0,this.w,this.h)}}
 draw(key,x,y,w,h,alpha=1){
  const s=this.items[key];if(!s)throw Error('Unknown sprite '+key);
  const k=this.count++*9;if(k>=this.data.length)throw Error('Sprite capacity exceeded');
  if(this.ctx){
   this.ctx.globalAlpha=alpha;this.ctx.drawImage(s[4],x,y,w,h);return
  }
  const a=this.data;
  a[k]=x;a[k+1]=y;a[k+2]=w;a[k+3]=h;a[k+4]=s[0];a[k+5]=s[1];a[k+6]=s[2];a[k+7]=s[3];a[k+8]=alpha
 }
 end(){
  const g=this.gl;if(!g)return;
  g.clear(g.COLOR_BUFFER_BIT);
  if(this.count){g.bufferSubData(g.ARRAY_BUFFER,0,this.data,0,this.count*9);g.drawArraysInstanced(g.TRIANGLE_STRIP,0,4,this.count)}
 }
}

