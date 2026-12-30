const {createCanvas}=require('@napi-rs/canvas')
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const read=n=>fs.readFileSync(n,'utf8')
const el=tag=>Object.assign(tag==='canvas'?createCanvas(20,20):{},{
 tagName:tag.toUpperCase(),style:{},parentElement:{style:{}},children:[],
 append(...nodes){this.children.push(...nodes)},replaceChildren(){this.children=[]},
 showModal(){this.open=true},close(){this.open=false},setPointerCapture(){},
 setAttribute(k,v){this[k]=v},addEventListener(){}
})
async function test(hybrid){
 const nodes={},events={}
 for(const [,tag,id] of read('index.html').matchAll(/<(\w+) [^>]*?id="(\w+)"/g))nodes[id]=el(tag)
 const saved=new Map(Object.entries({'sb2-level':'21','sb2-gun':'5','sb2-round':'7','sb2-mute':'1'}))
 let frame,now=0,peak=0,frames=0
 const env={console,location:{protocol:'https:',search:'?renderer=2d'},navigator:{},matchMedia:()=>({matches:false}),
  innerWidth:440,innerHeight:956,devicePixelRatio:3,performance:{now:()=>now},requestAnimationFrame:f=>frame=f,
  localStorage:{getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)},
  URLSearchParams,document:{getElementById:id=>nodes[id],createElement:el,querySelector:()=>true,addEventListener:(k,f)=>events[k]=f},
  window:{addEventListener:(k,f)=>events[k]=f}}
 vm.createContext(env)
 for(const file of ['art','batch','sprites','battle','campaign','fort','siege','scene','engine'])vm.runInContext(read(file+'.js'),env)
 const wasm=new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync('crowd.wasm'))).exports
 if(hybrid)env.testBackend=(canvas,atlas)=>new env.Brigade.Field(canvas,atlas,wasm,{engine:'test',resize(){},paint(data,n,counts){
   peak=Math.max(n,peak);frames++;assert.equal(counts.reduce((a,b)=>a+b),n);assert(n>0)
   if(frames%60===0)assert(data.subarray(0,n*12).every(Number.isFinite))
 }})
 const script=read('game.js').replace('load();$(\'boot\')','globalThis.state=()=>({a,mode,scene});load();$(\'boot\')')
 await vm.runInContext(hybrid?script.replace('Brigade.start(','testBackend('):script,env)
 const tick=(dt=34)=>frame(now+=dt)
 tick();assert.equal(nodes.boot.hidden,true)
 assert.equal(env.state().a.gun,5);assert.equal(env.state().a.wave,21)
 assert.equal(nodes.game.width,1320);assert.equal(nodes.game.height,2868)
 nodes.siege.onclick();tick();assert.equal(env.state().a.wave,1);assert(nodes.powers.hidden)
 assert.equal(nodes.siege['aria-pressed'],'true');assert(!nodes.fortHUD.hidden)
 nodes.loadout.onclick();assert.equal(nodes.choices.children.length,7);assert(nodes.choices.children[1].disabled)
 nodes.resume.onclick();nodes.play.onclick();tick()
 nodes.frost.onclick();tick();assert(nodes.frost.disabled);assert(env.state().a.freeze>0)
 nodes.pause.onclick();assert.equal(nodes.title.textContent,'PAUSED')
 nodes.retry.onclick();tick();assert.equal(env.state().a.frost,14)
 const fort=env.state().a;fort.distance=.001;tick();assert.equal(env.state().mode,'lost')
 nodes.resume.onclick();tick();assert.equal(env.state().mode,'live')
 const win=env.state().a;win.reserve=100;win.left=1;win.kills=win.total-1
 tick();assert.equal(env.state().mode,'won');assert.equal(saved.get('sb2-stars1'),'3')
 assert.equal(saved.get('sb2-fort'),'2');nodes.resume.onclick();tick()
 assert.equal(env.state().a.wave,2);assert.equal(env.state().mode,'home')
 assert.equal(nodes.mission.textContent,'Castaways');nodes.brief.onclick()
 nodes.hard.onclick();assert(!nodes.choices.children[0].disabled);assert(nodes.choices.children[1].disabled)
 nodes.choices.children[0].onclick();tick();assert(env.state().a.expert)
 nodes.play.onclick();env.state().a.distance=2.21;tick();assert.equal(env.state().mode,'lost')
 nodes.resume.onclick();assert(env.state().a.expert)
 const elite=env.state().a;elite.reserve=100;elite.left=1;elite.kills=elite.total-1;tick()
 assert(saved.has('sb2-eliteTime1')&&saved.has('sb2-stageTime1'));assert.equal(saved.get('sb2-fort'),'2')
 nodes.resume.onclick();assert.equal(nodes.title.textContent,'SIEGE');nodes.normal.onclick()
 assert(!nodes.choices.children[1].disabled);nodes.choices.children[0].onclick();tick()
 assert.equal(saved.get('sb2-round'),'7');assert.equal(saved.get('sb2-level'),'21')
 assert.equal(env.state().a.wave,1);nodes.campaign.onclick();tick()
 nodes.classic.onclick();tick();assert.equal(env.state().a.wave,7);assert(nodes.powers.hidden)
 nodes.game.onpointerdown({isPrimary:true,button:0,pointerId:5,clientX:25,clientY:700})
 tick();assert.equal(env.state().mode,'live');assert(env.state().a.aim<-.9)
 nodes.game.onpointermove({pointerId:5,clientX:410,clientY:700});assert(env.state().a.aim>.9)
 nodes.pause.onclick();const old=env.state().a.time;tick();assert.equal(env.state().a.time,old)
 nodes.resume.onclick();tick();assert(env.state().a.time>old)
 events.pagehide();assert.equal(env.state().mode,'paused')
 nodes.home.onclick();nodes.campaign.onclick();tick();assert.equal(env.state().a.wave,21)
 nodes.loadout.onclick();assert.equal(nodes.choices.children.length,6);nodes.choices.children[1].onclick();tick()
 assert.equal(env.state().a.gun,1);assert.equal(saved.get('sb2-gun'),'1')
 env.innerWidth=956;env.innerHeight=440;events.resize();tick()
 assert.equal(nodes.game.width,2868);assert.equal(nodes.game.height,1320)
 nodes.info.onclick();nodes.settings.onclick();assert.match(nodes.speed.textContent,/90 FPS/)
 nodes.speed.onclick();assert.equal(saved.get('sb2-fps'),'120')
 nodes.speed.onclick();assert.equal(saved.get('sb2-fps'),'60')
 nodes.speed.onclick();assert.equal(saved.get('sb2-fps'),'90')
 if(hybrid){
   const snapshot=[...saved];nodes.benchmark.onclick()
   for(let i=0;i<4060;i++)tick(1000/120)
   assert.equal(nodes.title.textContent,'DEVICE TEST');assert.deepEqual([...saved],snapshot);assert(peak>4000)
   assert.match(nodes.result.textContent,/Static scene · 120.0 callbacks/)
   assert.match(nodes.result.textContent,/90.0 FPS average/)
   nodes.benchmark.onclick()
   for(let i=0;i<37;i++)tick(1000)
   assert.match(nodes.result.textContent,/1000.0 ms/)
   console.log('Simulated stress test',{frames,peak})
 }
 console.log(hybrid?'Hybrid':'Canvas','UI, saves, rotation, pause and controls passed')
}
test(false).then(()=>test(true)).catch(e=>{console.error(e);process.exitCode=1})
