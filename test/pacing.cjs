const assert=require('node:assert/strict')
const {Pacer}=require('node:vm').runInNewContext(require('node:fs').readFileSync('engine.js','utf8')+';Brigade')
for(let hz of [30,60,80,90,120,144])for(let target of [60,90,120]){
 for(const jitter of [0,.35]){
  const p=new Pacer(),gaps=new Set()
  let count=0,last=-1
  for(let i=0;i<hz*60;i++){
   const now=i*1000/hz+jitter*Math.sin(i*3.43)
   if(p.due(now,target)){
    if(last>=0)gaps.add(i-last)
    count++;last=i
   }
  }
  assert(Math.abs(count-Math.min(hz,target)*60)<=1,`${hz}Hz, ${target} target, ${count} draws`)
  if(!jitter&&target===90){
   console.log({hz,target,count,intervals:[...gaps].map(x=>(x*1000/hz).toFixed(2))})
   if(hz===120)assert.deepEqual(gaps,new Set([1,2]))
  }
  assert(p.due(70000,target));assert(p.due(70001,target,true));assert(!p.due(70002,target))
 }
}
