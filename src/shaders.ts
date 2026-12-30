// Both backends use the same projection, bone transforms and lighting.
// Subset shared by WGSL and GLSL ES, with declarations translated at build time.
const body = `
 var kind = details.x;
 var xy = rect.xy + geom.xy * rect.zw;
 var depth = select(0.01,0.99,kind < 0.0);
 var tex = (atlas.xy + geom.xy * atlas.zw) / 2048.0;
 var tint = vec4f(1.0)*details.y;
 if(kind > 0.0){
   var p = geom.xyz;
   var n = normal.xyz;
   var rgb = pigment.xyz;
   var wave = details.z;
   var stride = 0.0;
   if(geom.w>0.0){
     // Rigid weights: one joint per vertex. Rotate around glTF bind pivot.
     var side = select(-1.0,1.0,geom.w==1.0 || geom.w==4.0);
     stride = wave * side * 0.71;
     var s = sin(stride);
     var c = cos(stride);
     var dy = p.y-normal.w;
     p = vec3f(p.x,normal.w+c*dy-s*p.z,s*dy+c*p.z);
     n = vec3f(n.x,c*n.y-s*n.z,s*n.y+c*n.z);
   }
   if(kind==2.0){
     p.z = -p.z;
     n.z = -n.z;
     if(rgb.r > 0.9 && rgb.g < 0.2){ rgb = vec3f(0.018,0.45,1.0); }
   }
   var light = normalize(vec3f(-0.53+view.z,0.81,0.58));
   var halfDir = normalize(light+vec3f(0.0,0.46,0.89));
   var spec = max(dot(n,halfDir),0.0);
   spec = spec*spec; spec = spec*spec; spec = spec*spec; spec = spec*spec;
   var lit = rgb*(0.59+0.58*max(0.0,dot(n,light))) + vec3f(0.38,0.42,0.44)*spec;
   var foot = rect.y + rect.w*0.84;
   var bob = select(0.0,0.041*abs(wave),kind<=2.0);
   var local = vec2f(p.x,0.45*p.z-0.87*(p.y+bob));
   var z = p.z*0.87+p.y*0.45;
   if(pigment.w<0.0){
     local = vec2f(p.x-light.x*0.29,p.z*0.44-0.025);
     z = -0.50;
     tint = vec4f(0.016,0.038,0.08,0.32);
   }else{
     if(kind==4.0 && rgb.r>0.91){ lit+=vec3f(0.35,0.26,0.09)*view.w; }
     tint = vec4f(lit,1.0);
   }
   xy = vec2f(rect.x+rect.z*0.5,foot)+local*rect.z;
   depth = clamp(0.88-0.73*(foot+z*rect.z)/view.y,0.04,0.95);
   tex = vec2f(-1.0,-1.0);
 }
 var clip = xy/view.xy*vec2f(2.0,-2.0)+vec2f(-1.0,1.0);
`
export const wgsl = `
struct Out {
 @builtin(position) pos:vec4f,
 @location(0) uv:vec2f,
 @location(1) color:vec4f
}
@group(0) @binding(0) var<uniform> view:vec4f;
@group(0) @binding(1) var sheet:texture_2d<f32>;
@group(0) @binding(2) var filt:sampler;
@vertex fn vs(@location(0) geom:vec4f,@location(1) normal:vec4f,@location(2) pigment:vec4f,
 @location(3) rect:vec4f,@location(4) atlas:vec4f,@location(5) details:vec4f)->Out{
 ${body}
 return Out(vec4f(clip,depth,1.0),tex,tint);
}
@fragment fn fs(input:Out)->@location(0) vec4f{
 let dx=dpdx(input.uv); let dy=dpdy(input.uv);
 if(input.uv.x<0.0){return input.color;}
 return textureSampleGrad(sheet,filt,input.uv,dx,dy)*input.color;
}`
const vectors=['xy','tex','clip','local','p','n','rgb','light','halfDir','lit','tint']
const glBody=body.replace(/vec([234])f/g,'vec$1')
 .replace(/var (\w+) =/g,(_,v)=> (vectors.includes(v)? (v==='tint'?'vec4':vectors.indexOf(v)<4?'vec2':'vec3'):'float')+' '+v+' =')
 .replace(/select\(([^,]+),([^,]+),([^\n;]+)\);/g,'(($3)?($2):($1));')
export const glVertex=`#version 300 es
precision highp float;
uniform vec4 view;
layout(location=0) in vec4 geom;
layout(location=1) in vec4 normal;
layout(location=2) in vec4 pigment;
layout(location=3) in vec4 rect;
layout(location=4) in vec4 atlas;
layout(location=5) in vec4 details;
out vec2 uv;
out vec4 color;
void main(){
 ${glBody}
 gl_Position=vec4(clip,depth*2.0-1.0,1.0);
 uv=tex;color=tint;
}`
export const glFragment=`#version 300 es
precision highp float;
uniform sampler2D sheet;
in vec2 uv;
in vec4 color;
out vec4 outColor;
void main(){
 vec2 dx=dFdx(uv),dy=dFdy(uv);
 if(uv.x<0.0){outColor=color;return;}
 outColor=textureGrad(sheet,uv,dx,dy)*color;
}`
