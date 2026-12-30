"use strict";
var Brigade = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // src/engine.ts
  var engine_exports = {};
  __export(engine_exports, {
    Field: () => Field,
    Pacer: () => Pacer,
    aim: () => aim,
    start: () => start,
    tick: () => tick
  });

  // src/mesh.ts
  function geometry(file) {
    const header = new DataView(file), len = header.getUint32(12, true);
    if (header.getUint32(0, true) !== 1179937895 || header.getUint32(4, true) !== 2) throw Error("Invalid glTF");
    const json = JSON.parse(new TextDecoder().decode(new Uint8Array(file, 20, len)));
    function read(id) {
      const a = json.accessors[id], v = json.bufferViews[a.bufferView];
      const Type = a.componentType === 5126 ? Float32Array : Uint16Array;
      return new Type(file, 28 + len + v.byteOffset, v.byteLength / Type.BYTES_PER_ELEMENT);
    }
    const bind = read(json.skins[0].inverseBindMatrices);
    const vertices = [], indices = [], ranges = [];
    for (let i = 0; i < 4; i++) vertices.push(i & 1, i >> 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0);
    indices.push(0, 1, 2, 2, 1, 3);
    ranges.push({ first: 0, size: 6 });
    for (const mesh of json.meshes) {
      const prim = mesh.primitives[0], a = prim.attributes;
      const pos = read(a.POSITION), n = read(a.NORMAL), c = read(a.COLOR_0);
      const joints = a.JOINTS_0 === void 0 ? null : read(a.JOINTS_0);
      const weights = joints ? read(a.WEIGHTS_0) : null;
      const first = indices.length, shadow = vertices.length / 12;
      for (let i = 0; i < 10; i++) {
        const theta = 2 * Math.PI * i / 10;
        vertices.push(0.39 * Math.cos(theta), 0, 0.36 * Math.sin(theta), 0, 0, 1, 0, 0, 0, 0, 0, -1);
        if (i >= 2) indices.push(shadow, shadow + i - 1, shadow + i);
      }
      const start2 = vertices.length / 12;
      for (let i = 0; i < pos.length / 3; i++) {
        const j = joints ? joints[4 * i] : 0, k = i * 3;
        if (weights && weights[4 * i] !== 1) throw Error("Expected rigid skin");
        vertices.push(pos[k], pos[k + 1], pos[k + 2], j, n[k], n[k + 1], n[k + 2], -bind[j * 16 + 13], c[k], c[k + 1], c[k + 2], 1);
      }
      for (const i of read(prim.indices)) indices.push(i + start2);
      ranges.push({ first, size: indices.length - first });
    }
    ranges.push(ranges[0]);
    return { vertices: new Float32Array(vertices), indices: new Uint16Array(indices), ranges };
  }

  // src/shaders.ts
  var body = `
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
`;
  var wgsl = `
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
}`;
  var vectors = ["xy", "tex", "clip", "local", "p", "n", "rgb", "light", "halfDir", "lit", "tint"];
  var glBody = body.replace(/vec([234])f/g, "vec$1").replace(/var (\w+) =/g, (_, v) => (vectors.includes(v) ? v === "tint" ? "vec4" : vectors.indexOf(v) < 4 ? "vec2" : "vec3" : "float") + " " + v + " =").replace(/select\(([^,]+),([^,]+),([^\n;]+)\);/g, "(($3)?($2):($1));");
  var glVertex = `#version 300 es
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
}`;
  var glFragment = `#version 300 es
precision highp float;
uniform sampler2D sheet;
in vec2 uv;
in vec4 color;
out vec4 outColor;
void main(){
 vec2 dx=dFdx(uv),dy=dFdy(uv);
 if(uv.x<0.0){outColor=color;return;}
 outColor=textureGrad(sheet,uv,dx,dy)*color;
}`;

  // src/gpu.ts
  var stride = 48;
  var capacity = stride * 12288;
  function webgl(gl, m, sheet) {
    const program = gl.createProgram();
    for (const [type, code] of [[gl.VERTEX_SHADER, glVertex], [gl.FRAGMENT_SHADER, glFragment]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, code);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(String(gl.getShaderInfoLog(shader)));
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(String(gl.getProgramInfoLog(program)));
    gl.useProgram(program);
    const uniform = gl.getUniformLocation(program, "view");
    gl.bindVertexArray(gl.createVertexArray());
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.indices, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, m.vertices, gl.STATIC_DRAW);
    for (let i = 0; i < 6; i++) {
      gl.enableVertexAttribArray(i);
      if (i < 3) gl.vertexAttribPointer(i, 4, gl.FLOAT, false, stride, i * 16);
      else gl.vertexAttribDivisor(i, 1);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, capacity, gl.DYNAMIC_DRAW);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sheet);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, 3);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    return {
      engine: "WebGL 2 \xB7 WASM",
      resize() {
        gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
      },
      paint(data, n, counts, view) {
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.uniform4fv(uniform, view);
        if (n) gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, n * 12);
        for (let i = 0, base = 0; i < counts.length; i++) {
          if (!counts[i]) continue;
          for (let j = 0; j < 3; j++) gl.vertexAttribPointer(j + 3, 4, gl.FLOAT, false, stride, base * stride + j * 16);
          gl.drawElementsInstanced(gl.TRIANGLES, m.ranges[i].size, gl.UNSIGNED_SHORT, 2 * m.ranges[i].first, counts[i]);
          base += counts[i];
        }
      }
    };
  }
  async function webgpu(device, format, m, upload, target, canvas) {
    const shader = device.createShaderModule({ code: wgsl });
    const layout = (base) => ({
      arrayStride: stride,
      stepMode: base ? "instance" : "vertex",
      attributes: [0, 1, 2].map((i) => ({ shaderLocation: i + base, offset: i * 16, format: "float32x4" }))
    });
    const blend = { srcFactor: "one", dstFactor: "one-minus-src-alpha" };
    const pipeline = await device.createRenderPipelineAsync({
      layout: "auto",
      vertex: { module: shader, entryPoint: "vs", buffers: [layout(0), layout(3)] },
      fragment: { module: shader, entryPoint: "fs", targets: [{ format, blend: { color: blend, alpha: blend } }] },
      depthStencil: { format: "depth24plus", depthWriteEnabled: true, depthCompare: "less-equal" }
    });
    const queue = device.queue;
    const buffer = (size, usage) => device.createBuffer({ size, usage: usage | GPUBufferUsage.COPY_DST });
    const vertices = buffer(m.vertices.byteLength, GPUBufferUsage.VERTEX);
    const indices = buffer(m.indices.byteLength, GPUBufferUsage.INDEX);
    const instances = buffer(capacity, GPUBufferUsage.VERTEX), uniform = buffer(16, GPUBufferUsage.UNIFORM);
    queue.writeBuffer(vertices, 0, m.vertices);
    queue.writeBuffer(indices, 0, m.indices);
    const image = device.createTexture({
      format: "rgba8unorm",
      size: [2048, 2048],
      mipLevelCount: 4,
      usage: GPUTextureUsage.COPY_DST | GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.RENDER_ATTACHMENT
    });
    upload(image);
    const resources = device.createBindGroup({ layout: pipeline.getBindGroupLayout(0), entries: [
      { binding: 0, resource: { buffer: uniform } },
      { binding: 1, resource: image.createView() },
      { binding: 2, resource: device.createSampler({ minFilter: "linear", magFilter: "linear", mipmapFilter: "linear" }) }
    ] });
    let depth, depthView;
    return { engine: "WebGPU \xB7 WASM", resize() {
      depth?.destroy();
      depth = device.createTexture({ format: "depth24plus", size: [canvas.width, canvas.height], usage: GPUTextureUsage.RENDER_ATTACHMENT });
      depthView = depth.createView();
    }, paint(data, n, counts, view) {
      queue.writeBuffer(uniform, 0, view.buffer, view.byteOffset, 16);
      if (n) queue.writeBuffer(instances, 0, data.buffer, data.byteOffset, n * stride);
      const enc = device.createCommandEncoder();
      const pass = enc.beginRenderPass({
        colorAttachments: [{ view: target().createView(), loadOp: "clear", storeOp: "store", clearValue: [0, 0, 0, 0] }],
        depthStencilAttachment: { view: depthView, depthClearValue: 1, depthLoadOp: "clear", depthStoreOp: "discard" }
      });
      pass.setPipeline(pipeline);
      pass.setBindGroup(0, resources);
      pass.setVertexBuffer(0, vertices);
      pass.setVertexBuffer(1, instances);
      pass.setIndexBuffer(indices, "uint16");
      for (let i = 0, base = 0; i < counts.length; i++) {
        if (counts[i]) pass.drawIndexed(m.ranges[i].size, counts[i], m.ranges[i].first, 0, base);
        base += counts[i];
      }
      pass.end();
      queue.submit([enc.finish()]);
    } };
  }

  // src/engine.ts
  function tick(world, run, classic, reduced, elapsed) {
    const step = classic ? 1 / 120 : 1 / 60;
    if ((world.slow ?? 0) > 0 && !reduced) {
      world.slow -= elapsed;
      elapsed *= 0.59;
    }
    run.delta = elapsed;
    run.carry += elapsed;
    while (run.carry >= step && world.status === "live") {
      world.step(step);
      run.carry -= step;
    }
    run.phase = Math.min(1, Math.max(0, run.carry / step));
  }
  function aim(x, y, width, height, span) {
    const depth = Math.min(0.712, Math.max(0.492, (y || height) / height));
    return Math.max(-1.18, Math.min(1.18, (x - width / 2) * 3 / (span * (1 + (depth - 0.47) * 0.72))));
  }
  var Field = class {
    constructor(canvas, atlas, wasm, pipe) {
      this.canvas = canvas;
      this.atlas = atlas;
      this.wasm = wasm;
      this.pipe = pipe;
      const buf = wasm.memory.buffer;
      this.input = new Float32Array(buf, wasm.source(), 12288 * 12);
      this.output = new Float32Array(buf, wasm.sorted(), 12288 * 12);
      this.counts = new Int32Array(buf, wasm.sizes(), 5);
    }
    count = 0;
    time = 0;
    dt = 0;
    cell = 16;
    reduced = false;
    view = new Float32Array(4);
    input;
    output;
    counts;
    get engine() {
      return this.pipe.engine;
    }
    resize(w, h, d) {
      this.canvas.width = Math.max(1, Math.round(w * d));
      this.canvas.height = Math.max(1, Math.round(h * d));
      this.view[0] = w;
      this.view[1] = h;
      this.cell = Math.max(2, Math.min(w * 0.909, h * 0.86) / 24);
      this.wasm.reset();
      this.pipe.resize();
    }
    begin(t, dt, reduced) {
      this.count = 0;
      this.time = t;
      this.dt = dt;
      this.reduced = reduced;
      this.view[2] = reduced ? 0 : 0.19 * Math.sin(t * 0.85);
      this.view[3] = reduced ? 1 : 0.5 + 0.5 * Math.cos(t * 5);
    }
    draw(key, x, y, w, h, alpha = 1, id = -1) {
      const i = this.count++ * 12, a = this.input;
      if (i >= a.length) throw Error("Unit capacity");
      let kind = 0, phase = 0;
      if (typeof key === "number" && key < 8 && id >= 0) {
        kind = w >= this.cell * 0.82 ? key < 4 ? 1 : 2 : -1;
        if (kind > 0 && !this.reduced) phase = Math.sin(this.time * (kind === 1 ? 12 : 17) + id * 2.41);
      } else if (key === "rock") kind = 3;
      else if (key === "beacon") kind = 4;
      if (kind <= 0) {
        const s = this.atlas.pack[key];
        a[i + 4] = s[0];
        a[i + 5] = s[1];
        a[i + 6] = s[2];
        a[i + 7] = s[3];
      }
      a[i] = x;
      a[i + 1] = y;
      a[i + 2] = w;
      a[i + 3] = h;
      a[i + 8] = kind;
      a[i + 9] = alpha;
      a[i + 10] = phase;
      a[i + 11] = id;
    }
    end() {
      this.wasm.solve(this.count, this.dt, this.cell);
      this.pipe.paint(this.output, this.count, this.counts, this.view);
    }
  };
  async function bytes(url) {
    const r = await fetch(url, { signal: AbortSignal.timeout(8e3) });
    if (!r.ok) throw Error(url);
    return r.arrayBuffer();
  }
  async function start(canvas, atlas, lost) {
    const pref = new URLSearchParams(location.search).get("renderer");
    if (pref === "2d") return null;
    const [wasm, file] = await Promise.all([bytes("crowd.wasm").then((b) => WebAssembly.instantiate(b)), bytes("brigade.glb")]);
    const core = wasm.instance.exports, m = geometry(file);
    function replace() {
      const copy = canvas.cloneNode(false);
      canvas.replaceWith(copy);
      canvas = copy;
    }
    if (navigator.gpu && pref !== "gl") {
      let dev;
      try {
        const gpu = navigator.gpu;
        const adapter = await gpu.requestAdapter();
        if (adapter) {
          const device = dev = await adapter.requestDevice();
          const format = gpu.getPreferredCanvasFormat();
          device.pushErrorScope("validation");
          const ctx = canvas.getContext("webgpu");
          ctx.configure({ device, format, alphaMode: "premultiplied" });
          const pipe = await webgpu(device, format, m, (tex) => {
            let src = atlas.sheet;
            for (let i = 0; i < 4; i++) {
              if (i) {
                const tmp = document.createElement("canvas");
                tmp.width = tmp.height = 2048 >> i;
                tmp.getContext("2d").drawImage(src, 0, 0, tmp.width, tmp.height);
                src = tmp;
              }
              device.queue.copyExternalImageToTexture({ source: src }, { texture: tex, mipLevel: i, premultipliedAlpha: true }, [src.width, src.height]);
            }
          }, () => ctx.getCurrentTexture(), canvas);
          const error = await device.popErrorScope();
          if (error) throw Error(error.message);
          device.lost.then(lost);
          device.addEventListener("uncapturederror", lost, { once: true });
          return new Field(canvas, atlas, core, pipe);
        }
      } catch (e) {
        dev?.destroy();
        console.warn("Using WebGL", e);
        replace();
      }
    }
    try {
      const gl = canvas.getContext("webgl2", { alpha: true, antialias: false, depth: true, premultipliedAlpha: true });
      if (gl) {
        const pipe = webgl(gl, m, atlas.sheet);
        canvas.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
          lost();
        }, { once: true });
        return new Field(canvas, atlas, core, pipe);
      }
    } catch (e) {
      console.warn("Using compatibility mode", e);
      replace();
    }
    return null;
  }
  var Pacer = class {
    next = 0;
    rate = 0;
    due(now, rate, force = false) {
      const interval = 1e3 / rate;
      if (force || rate !== this.rate || now >= this.next + interval) {
        this.rate = rate;
        this.next = now + interval;
        return true;
      }
      if (now + 0.8 < this.next) return false;
      this.next += interval;
      return true;
    }
  };
  return __toCommonJS(engine_exports);
})();
