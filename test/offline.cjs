const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs')
const scope='https://example.org/surge-brigade/',events={},saved=new Map(),deleted=[]
let offline=false,claimed=false
const cache={put:(url,r)=>saved.set(new URL(url,scope).pathname,r),match:req=>saved.get(new URL(req.url).pathname)}
const env={URL,location:new URL(scope),self:{registration:{scope},clients:{claim:()=>claimed=true},skipWaiting:()=>{},addEventListener:(k,v)=>events[k]=v},
 caches:{open:()=>Promise.resolve(cache),keys:()=>['brigade2-v1','other-game'],delete:k=>deleted.push(k)},
 fetch:async f=>{if(offline)throw Error('offline');return {headers:new Map(),ok:true,data:fs.readFileSync(f==='./'?'index.html':f)}}}
vm.runInNewContext(fs.readFileSync('sw.js','utf8'),env)
;(async()=>{
 for(let phase of ['install','activate'])await new Promise(resolve=>events[phase]({waitUntil:resolve}))
 assert.deepEqual(deleted,['brigade2-v1']);assert(claimed);offline=true
 for(let f of ['./','engine.js','game.js','fort.js','siege.js','index.html','crowd.wasm','brigade.glb','style.css','manifest.webmanifest','icon-180.png']){
  let result
  events.fetch({request:{url:scope+f+'?v=3',method:'GET'},respondWith:r=>result=r})
  assert((await result).data.length)
 }
 console.log('Offline cache passed for',saved.size,'paths')
})()
