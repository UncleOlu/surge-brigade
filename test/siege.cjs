const assert=require('node:assert/strict')
const Siege=require('../siege')
const vm=require('node:vm'),fs=require('node:fs')
const api=vm.runInNewContext(fs.readFileSync('engine.js','utf8')+';Brigade')
function decide(a,adapt=true){
 const save=a.distance<(a.expert?4.2:3)
 if(save)a.power()
 let gate=a.gates[0].wait<.32&&a.reserve<12000&&a.distance<11?0:a.frost<14&&!a.freeze&&a.distance<6?2:1
 if(adapt){
  if(a.rescue&&!a.crews[0]&&a.gates[0].wait)gate=2
  if(a.wave===3&&a.gemHits<4&&a.gemTime>.55&&a.distance>4)gate=a.gem
  if(a.shutter)gate=gate===0&&a.distance<5?0:2
  if(a.wave===5&&(a.jammed[gate]||a.heats[gate]>.79))gate=2
  if(a.shieldHits)gate=a.armorLane
 }
 a.aim=a.lane(gate)-1
}
function play(wave,expert,gap,adapt=true){
 const a=new Siege(wave,()=>{},expert)
 for(let j=0;j<60*140&&a.status==='live';j++){
  if(!(j%gap))decide(a,adapt)
  a.step(1/60)
 }
 return a
}
let expertWins=0
let runs=0,recovered=0,swaps=0
for(let wave=1;wave<=7;wave++){
 let perfect=false
 for(const gap of [6,10,12,15,18,21,24,30,36,42,48,54,60]){
  const a=new Siege(wave);let prev=a.left,last=a.flipped
  for(let frame=0;frame<7200&&a.status==='live';frame++){
   if(frame%gap===0)decide(a)
   a.step(1/60)
   if(last!==a.flipped){assert(wave>=4);swaps++;last=a.flipped}
   assert(a.reserve>=0&&a.left<=prev&&a.left>=0)
   assert(a.shots.length<4&&a.blues.length<20)
   assert(a.distance<=15&&a.frost<=14&&a.remaining>0)
   prev=a.left
  }
  if(wave===7){assert.equal(a.phase,3);assert.equal(a.shieldHits,0)}
  if(wave===2)assert(!a.rescue)
  assert.equal(a.status,'won');assert.equal(a.kills,a.total);assert(a.packets)
  if(a.breaches)recovered++
  if(!a.breaches&&a.time<Siege.goals[wave-1])perfect=true
  const before=JSON.stringify(a);a.step(1/60);assert(!a.power());assert.equal(before,JSON.stringify(a))
  runs++
 }
 assert(perfect)
 let victories=0
 for(const gap of [6,10,12,15,18,21,24,30,36,42,48,54,60]){
  const b=play(wave,true,gap)
  if(b.status==='won'){assert(!b.breaches);victories++;expertWins++}
  else{assert.equal(b.status,'lost');assert(b.breached)}
 }
 assert(victories>0,'No Expert solution for '+wave)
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
const crew=new Siege(2)
for(let j=0;j<4;j++)crew.hit(0)
assert.equal(crew.reserve,3960);assert.equal(crew.remaining,54);assert(crew.rescue)
for(let j=0;j<4;j++)crew.hit(2)
assert(!crew.rescue);assert.equal(crew.reserve,7920)
const gems=new Siege(3)
for(let j=0;j<8;j++)gems.hit(0)
assert.equal(gems.prizes,1);assert.equal(gems.remaining,58)
const door=new Siege(4);door.surge=1
door.hit(1);assert.equal(door.remaining,72);door.hit(2);assert.equal(door.remaining,70)
const heat=new Siege(5)
for(let j=0;j<20;j++)heat.hit(1)
assert(heat.jammed[1]);assert.equal(heat.remaining,70)
heat.power();assert(!heat.jammed[1])
const gates=new Siege(6)
for(let n=0;n<20;n++){
 gates.turn=n
 for(let i=0;i<3;i++)assert.equal(gates.gateAt(gates.lane(i)),i)
}
gates.surge=1;gates.hit(1);assert.equal(gates.remaining,88)
const king=new Siege(7);king.reserve=400000
while(!king.shieldHits)king.step(1/60)
const paused=king.left
king.hit(0);king.step(1/60);assert.equal(king.left,paused);assert.equal(king.shieldHits,6)
for(let j=0;j<6;j++)king.hit(king.armorLane)
king.step(1/60);assert(king.left<paused)
console.log('Siege',{expertWins,runs,recovered,swaps,stationaryLosses:21})
