const assert=require('node:assert/strict')
const Siege=require('../siege')
const vm=require('node:vm'),fs=require('node:fs')
const api=vm.runInNewContext(fs.readFileSync('engine.js','utf8')+';Brigade')
let runs=0,recovered=0,swaps=0
for(let wave=1;wave<=7;wave++){
 let perfect=false
 for(const gap of [6,10,12,15,18,21,24,30,36,42,48,54,60]){
  const a=new Siege(wave);let prev=a.left,last=a.flipped
  for(let frame=0;frame<7200&&a.status==='live';frame++){
   if(frame%gap===0){
    const gate=a.gates[0].wait<.3&&a.reserve<12000&&a.distance<11?0:a.frost<14&&!a.freeze&&a.distance<6?2:1
    a.aim=a.lane(gate)-1
    if(a.distance<3)a.power()
   }
   a.step(1/60)
   if(last!==a.flipped){assert(wave>=4);swaps++;last=a.flipped}
   assert(a.reserve>=0&&a.left<=prev&&a.left>=0)
   assert(a.shots.length<4&&a.blues.length<20)
   assert(a.distance<=15&&a.frost<=14&&a.remaining>0)
   prev=a.left
  }
  assert.equal(a.status,'won');assert.equal(a.kills,a.total);assert(a.packets)
  if(a.breaches)recovered++
  if(!a.breaches&&a.time<Siege.goals[wave-1])perfect=true
  const before=JSON.stringify(a);a.step(1/60);assert(!a.power());assert.equal(before,JSON.stringify(a))
  runs++
 }
 assert(perfect)
 for(const target of [-1,0,1]){
  const a=new Siege(wave);a.aim=target
  for(let i=0;i<7200&&a.status==='live';i++)a.step(1/60)
  assert.equal(a.status,'lost')
 }
}
assert(recovered>0&&swaps>0)
for(let fps of [30,60,90,120]){
 const cb=()=>{},a=new Siege(5,cb),b=new Siege(5,cb),run={carry:0,delta:0,phase:0}
 for(let i=0;i<fps*5;i++)api.tick(a,run,false,false,1/fps)
 api.tick(a,run,false,false,.00001)
 for(let i=0;i<300;i++)b.step(1/60)
 assert.deepEqual(a,b)
}
const g=new Siege(7)
for(let i=0;i<98;i++)g.hit(1)
assert.equal(g.remaining,1);assert(g.power());assert(!g.power())
g.hit(1);g.step(1/60)
assert.equal(g.blues[0].n,9801)
g.hit(2);assert.equal(g.frost,1)
assert.equal(g.blues[1].n,297)
console.log('Siege',{runs,recovered,swaps,stationaryLosses:21})
