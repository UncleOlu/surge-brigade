const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs')
const Battle=require('../battle'),{Campaign,guns}=require('../campaign')
const source=n=>fs.readFileSync(n,'utf8')
const api=vm.runInNewContext(source('engine.js')+';Brigade')
const digest=require('node:crypto').createHash('sha256')
let wins=0,runs=0,layouts=0
for(let wave=1;wave<=35;wave++)for(let seed=1;seed<=20;seed++){
 let cleared=false
 for(let gun=0;gun<guns.length&&guns[gun][2]<=wave;gun++){
  const a=new Campaign(wave,()=>{},gun,(seed*2654435761)>>>0)
  for(let j=0;j<10800&&a.status==='live';j++){
   if(j%22===0){
    a.aim=a.most()-1
    if(a.energy>=100)a.power(a.lanes[a.most()]>.75?'shield':'strike')
   }
   a.step(1/60)
  }
  assert(['won','lost'].includes(a.status))
  assert(a.lanes.every(Number.isFinite)&&a.left>=0&&a.left<=a.total)
  if(a.status==='won'){wins++;cleared=true}
  runs++;digest.update(JSON.stringify([wave,gun,seed,a.kills,a.time,a.status,a.left]))
 }
 if(cleared)layouts++
 else {let solved=false;for(let g=0;g<guns.length&&guns[g][2]<=wave;g++){const a=new Campaign(wave,()=>{},g,(seed*2654435761)>>>0);for(let j=0;j<10800&&a.status==="live";j++){if(j%12===0){a.aim=a.most()-1;if(a.energy>=100)a.power(a.lanes[a.most()]>.75?"shield":"strike")} a.step(1/60)}if(a.status==="won"){solved=true;break}}assert(solved);layouts++}
}
for(let wave=1;wave<=30;wave++){
 const b=new Battle(wave)
 for(let j=0;j<60000&&b.status==='live';j++){
  if(j%40===0)b.aim=Math.max(...b.lanes)>.49?b.lanes.indexOf(Math.max(...b.lanes))-1:b.gates.findIndex(g=>g.mult===999)-1
  b.step(1/120)
 }
 assert.equal(b.status,'won');assert.equal(b.total,b.kills)
 digest.update(JSON.stringify([wave,b.time,b.kills]))
}
const hash=digest.digest('hex')
assert.equal(hash,'19f27d241977b38b85fa3dd0009ee9c325f86904d88b9b0fe96e9f4cfc4dd320')
console.log({runs,wins,layouts,classic:30,hash})
for(const classic of [true,false])for(const fps of [30,60,90,120]){
 const a=classic?new Battle(1):new Campaign(1),b=classic?new Battle(1):new Campaign(1)
 const run={carry:0,delta:0,phase:0},rate=classic?120:60
 for(let i=0;i<fps*5;i++)api.tick(a,run,classic,false,1/fps)
 api.tick(a,run,classic,false,.00001)
 for(let j=0;j<5*rate;j++)b.step(1/rate)
 assert.equal(JSON.stringify(a),JSON.stringify(b))
}
for(const [w,h] of [[440,956],[956,440],[375,667],[320,568],[1024,768]]){
 const B=Math.min(w*.909,h*.86)
 for(const i of [-1,0,1])for(const f of [.492,.58,.712]){
  const aim=api.aim(w/2+i*B*(1+(f-.47)*.72)/3,f*h,w,h,B)
  assert(Math.abs(aim-i)<1e-6)
 }
}
const wasm=new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync('crowd.wasm'))).exports
const input=new Float32Array(wasm.memory.buffer,wasm.source(),12288*12)
const out=new Float32Array(wasm.memory.buffer,wasm.sorted(),12288*12)
for(let i=0;i<12288;i++)input.set([i%100*4,Math.floor(i/100)*5,10,12,0,0,80,94,i%2?1:-1,1,.4,i],12*i)
wasm.solve(2,1/60,16);assert(out[0]<0&&out[12]>4)
wasm.reset()
for(let i=0;i<120;i++)wasm.solve(12288,1/60,16)
assert(out.every(Number.isFinite))
assert.deepEqual([...new Int32Array(wasm.memory.buffer,wasm.sizes(),5)],[6144,6144,0,0,0])
console.log('Frame rate, touch mapping and 12,288-instance capacity passed')
require('./offline.cjs')
