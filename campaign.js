'use strict';
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const worlds=[
 ['Palm Strait','Follow the most advanced red troops. Aim at gold gates to charge them.'],
 ['Frost Ridge','Sliding gates shift the firing lanes. Follow the highlighted gate.'],
 ['Amber Keep','Break brick walls with repeated shots. Your troops can then cross.'],
 ['Steel Harbor','Conveyors speed up the marked lane. Watch for changes.'],
 ['Ember Rift','Lava burns half your force in the marked lane.'],
 ['Neon Narrows','Portals send reinforcements down a second lane. Follow the glowing path.'],
 ['Last Bastion','Shells push the red line forward. Defend the marked lane or use a shield.']
];
const guns=[
 ['Scout','Accurate fire with extra pushback.',1,.145],
 ['Gatling','Rapid fire charges gates faster.',3,.104],
 ['Twin','Alternates a second barrel into a neighboring lane.',6,.154],
 ['Bulwark','Armored units hit harder and resist lava.',11,.148],
 ['Tesla','Lightning jumps to adjacent forces.',16,.138],
 ['Plasma','Pierces shields and punches through to a second lane.',21,.144]
];
const enemies=['Infantry','Runners','Guards','Giants','Medics','Commanders','Siege tanks'];
const bosses=[
 ['Riptide','Calls a runner rush.'],['White Fang','Freezes one gate for a second.'],
 ['Rampart','Rebuilds a wall.'],['Overdrive','Speeds up all three lanes.'],
 ['Furnace','Ignites a second lane.'],['Mirage','Changes lanes through a portal.'],
 ['Dreadnought','Bombards all lanes.']
];
const N=9, limit=35;
function rng32(seed){let state=seed>>>0;return ()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296}}
function targetLane(v){return clamp(Math.round(v)+1,0,2)}
class Campaign{
 constructor(wave,events=()=>{},gun=0,seed=1){
  this.wave=wave;this.events=events;this.gun=gun;this.seed=seed;this.random=rng32(seed);
  this.zone=Math.floor((wave-1)/5);this.battle=(wave-1)%5;
  this.time=this.cooldown=this.aim=this.x=this.kills=this.shield=this.streak=this.fires=this.pauseGate=0;
  this.energy=35;this.status='live';this.slow=0;this.heat=0;this.left=this.total=0;
  this.lanes=[0,0,0];this.rows=new Float32Array(N*3);this.strength=new Int32Array(N*3);
  this.amount=[0,0,0];this.special=[0,0,0];this.types=[0,0,0];this.wall=[0,0,0];this.shots=[];this.blues=[];
  this.reserve=[];this.lastHit=-10;this.lastLane=-1;this.pulse=-1;this.hazard=-1;this.nextPulse=5;
  this.boss=this.battle===4?{lane:(this.zone+1)%3,hp:900+this.zone*160,max:900+this.zone*160,next:5}:null;
  this.obstacles=[-1,-1,-1];this.offset=0;this.modLane=-1;this.mod='';this.tick=0;this.proj=0;this.barrel=0;
  this.gates=[[99,8,7],[20,0,0],[999,22,2]].map(([mult,need,maxBurst])=>({mult,need,maxBurst,hits:0,burst:0,flash:0}));
  if(wave>1){
   for(let i=2;i>0;i--){let k=Math.floor(this.random()*(i+1));[this.gates[i],this.gates[k]]=[this.gates[k],this.gates[i]]}
  }
  const formation=Math.floor(this.random()*3);
  for(let i=0;i<3;i++){
   const base=Math.round((1350+wave*135+this.zone*190)*(wave===1?1:.84+.32*this.random()));
   const kind=wave===1?0:1+((Math.floor(this.random()*7)+i)%Math.min(6,wave-1));
   this.types[i]=kind;this.special[i]=kind?[0,150,260,440,190,250,460][kind]+this.zone*20:0;
   for(let j=0;j<N;j++){
    const k=i*N+j;
    this.rows[k]=.14+this.random()*.075+(formation===0?.13*(1-Math.abs(j-4)/4):formation===1?.13*j/8:.07*(i%2));
    this.strength[k]=Math.floor(base/N)+(j<base%N?1:0);
    this.amount[i]+=this.strength[k]
   }
   if(this.zone===2)this.wall[i]=i===1?3:5;
  }
  this.sync();this.total=this.left;
  this.rushLane=wave===1?-1:Math.floor(this.random()*3);this.nextRush=3.5+this.random()*2;
  this.route=Math.floor(this.random()*3);
  if(this.wave>=4){
   this.obstacles[this.route]=2+Math.floor(this.random()*5);
   if(this.wave>12)this.obstacles[(this.route+1)%3]=2+Math.floor(this.random()*5)
  }
  this.stepRate=Float32Array.from({length:27},(_,k)=>1+.1*Math.sin(k*23))
 }
 sync(){
  this.left=this.boss?this.boss.hp:0;
  for(let i=0;i<3;i++){
   let v=-1;
   for(let j=i*N;j<(i+1)*N;j++)if(this.strength[j])v=Math.max(v,this.rows[j]);
   if(this.boss?.lane===i&&this.boss.hp>0)v=Math.max(v,this.boss.front??.21);
   this.lanes[i]=v;this.left+=this.amount[i]
  }
 }
 most(){let a=this.lanes;return a[0]>=a[1]&&a[0]>=a[2]?0:a[1]>=a[2]?1:2}
 live(i){return this.amount[i]>0||(this.boss?.hp>0&&this.boss.lane===i)}
 dest(i){
  if(this.zone===5&&i===this.hazard)i=(i+1)%3;
  return this.live(i)?i:this.most()
 }
 get selected(){return targetLane(this.x-this.offset)}
 pool(list,src){
  const s=this.reserve.pop()||{};
  s.p=0;s.x=this.x;s.i=src;s.from=src;s.n=1;s.column=clamp(Math.floor((this.x-this.offset-src+1.5)*N),0,N-1);
  list.push(s);return s
 }
 take(list,k){this.reserve.push(list[k]);list.splice(k,1)}
 hit(i,column){
  const g=this.gates[i];g.flash=1;
  if(this.pauseGate>0&&i===this.ice)return;
  if(this.wall[i]){
   this.wall[i]=Math.max(0,this.wall[i]-(this.gun===3?2:1));
   this.events(this.wall[i]?'brick':'break',i,this.wall[i]);return
  }
  if(g.need){
   if(!g.burst){
    g.hits++;if(g.hits===g.need){g.burst=g.maxBurst;g.hits=0;this.events('open',i,g.mult)}
    else {this.events('charge',i,g.hits);return}
   }
   g.burst--
  }
  let n=g.mult;
  if(i===this.modLane){
   if(this.mod==='×5')n*=5;
   if(this.mod==='÷2')n=Math.ceil(n/2);
   if(this.mod==='−50')n=Math.max(0,n-50)
  }
  if(this.zone===4&&this.gun!==3&&(i===this.hazard||this.heat>0&&i===(this.hazard+1)%3))n=Math.ceil(n/2);
  if(this.gun===3)n=Math.round(n*1.65);
  if(!n){this.events('burn',i);return}
  if(!this.live(i)&&!(this.zone===5&&i===this.hazard))return;let s=this.pool(this.blues,i);s.n=n;s.column=column;s.i=this.live(i)?i:this.dest(i);
  if(this.zone===5&&i===this.hazard&&this.dest(i)!==s.i){
   const portal=this.pool(this.blues,i);
   portal.n=Math.ceil(n*.55);portal.i=this.dest(i);portal.target=4;portal.column=4
  }
  const obstacle=this.obstacles[s.i];
  if(obstacle>=0&&Math.abs(column-obstacle)<2)s.column=obstacle+(column<obstacle?-2:2);
  s.target=s.column;
  let cost=Infinity;
  for(let k=0;k<N;k++){
   if(!this.strength[s.i*N+k])continue;
   const score=Math.abs(k-s.column)*.027-this.rows[s.i*N+k];
   if(score<cost){s.target=k;cost=score}
  }
  this.events('burst',i,n)
 }
 damage(i,n,column=4,extra=false){
  if(!this.live(i))i=this.most();
  const b=this.boss,gun=this.gun;
  if(!this.live(i))return;
  const power=n;
  if(this.special[i]>0){
   const t=this.types[i];
   if(!extra&&gun!==5&&t===2)n=Math.ceil(n*.6);
   if(!extra&&gun!==5&&t===3&&n<50)n=Math.ceil(n*.55);
   this.special[i]=Math.max(0,this.special[i]-n);
   if(!this.special[i])this.events('down',i,t)
  }
  let lost=0;
  if(b&&b.hp&&b.lane===i){
   const part=Math.min(b.hp,this.amount[i]?Math.ceil(n*.64):n);
   b.hp-=part;n-=part;lost+=part;b.front=Math.max(-.04,(b.front??.21)-part*.0006);
   if(!b.hp){this.events('boss',i);this.slow=.6}
  }
  const focus=i*N+column;
  const push=Math.min(.85,.036+power*.00165)*(gun===0?1.2:gun===3?1.35:1);
  for(let k=i*N;k<i*N+N;k++){
   const d=Math.abs(k-focus);
   this.rows[k]=Math.max(-.22,this.rows[k]-push*(.57+.43/(1+d)));
  }
  for(let step=0;step<2*N&&n>0;step++){
   let j=column+(step%2?(step+1)/2:-step/2);if(j<0||j>=N)continue;
   let k=i*N+j,l=Math.min(this.strength[k],n);
   this.strength[k]-=l;this.amount[i]-=l;lost+=l;n-=l
  }
  this.sync();this.kills+=lost;this.energy=Math.min(100,this.energy+lost*.018);
  if(lost)this.events('impact',i,lost);
  if(!extra){
   if(this.time-this.lastHit<1.5&&this.lastLane!==i)this.streak++;else if(this.time-this.lastHit>=1.5)this.streak=1;
   this.lastHit=this.time;this.lastLane=i;
   if(this.streak>=3){this.streak=0;this.events('chain',i);for(let j=0;j<3;j++)if(this.live(j))this.damage(j,90,4,true)}
   if(gun===4||gun===5){
    let j=(i+1)%3;if(!this.live(j))j=(i+2)%3;
    if(this.live(j)){
     this.events(gun===4?'arc':'pierce',i,j);
     this.damage(j,Math.ceil(power*(gun===4?.26:.19)),column,true)
    }
   }
   if(power>=900)this.slow=Math.max(this.slow,.17);
  }
 }
 power(type){
  if(this.status!=='live'||this.energy<100)return false;
  this.energy=0;
  if(type==='shield'){this.shield=4;this.events('shield',1)}
  else{this.events('strike',1);for(let i=0;i<3;i++)if(this.live(i))this.damage(i,500,4,true);this.slow=.42}
  if(this.left===0)this.status='won';return true
 }
 terrain(dt){
  const b=this.boss;
  this.offset=this.zone===1?.39*Math.sin(this.time*1.95):this.wave>=3?.21*Math.sin(this.time*1.6):0;
  if(this.time>this.nextRush){
   this.rushLane=(this.rushLane+1+Math.floor(this.random()*2))%3;
   if(!this.live(this.rushLane))this.rushLane=this.most();
   this.nextRush=this.time+3+this.random()*2
  }
  let tick=Math.floor(this.time/4.5);
  if(tick!==this.pulse){
   this.pulse=tick;this.hazard=(tick+this.route)%3;
   this.modLane=this.wave>=2?(this.hazard+1)%3:-1;
   this.mod=this.gates[this.modLane]?.mult===20?'×5':(tick%2?'÷2':'−50');
   if(this.zone===6&&tick&&this.shield<=0&&this.live((this.hazard+2)%3))this.bomb((this.hazard+2)%3,.18);
  }
  this.pauseGate-=dt;this.heat-=dt;
  if(b?.hp&&this.time>=b.next){
   b.next=this.time+6;this.events('skill',b.lane,this.zone);
   switch(this.zone){
    case 0:this.rushLane=b.lane;this.heat=2;break;
    case 1:this.ice=b.lane;this.pauseGate=1;break;
    case 2:this.wall[b.lane]=4;break;
    case 3:case 4:this.heat=2;break;
    case 5:b.lane=(b.lane+1)%3;break;
    case 6:if(this.shield<=0)for(let i=0;i<3;i++)this.bomb(i,.10)
   }
  }
 }
 bomb(i,n){this.events('bomb',i);for(let k=i*N;k<i*N+N;k++)this.rows[k]+=n;if(this.boss?.lane===i)this.boss.front=(this.boss.front??.21)+n}
 step(dt){
  if(this.status!=='live')return;
  this.time+=dt;this.shield=Math.max(0,this.shield-dt);
  this.terrain(dt);
  this.x+=clamp(this.aim-this.x,-dt*6,dt*6);
  this.cooldown-=dt;
  if(this.cooldown<=0){
   this.cooldown+=guns[this.gun][3];const i=this.selected;
   this.pool(this.shots,i);this.events('fire',i);
   if(this.gun===2&&(this.fires++%2===0)){
    const j=i===1?(this.barrel++%2)*2:1;
    this.pool(this.shots,j).column=4
   }
  }
  for(const g of this.gates)g.flash=Math.max(0,g.flash-6*dt);
  for(let k=this.shots.length-1;k>=0;k--){
   const s=this.shots[k];s.p+=dt/.34;
   if(s.p>=1){this.hit(s.i,s.column);this.take(this.shots,k)}
  }
  for(let k=this.blues.length-1;k>=0;k--){
   const s=this.blues[k];s.p+=dt/.57;
   if(!this.live(s.i)){s.i=this.most();s.target=4}
   const p=N*s.i+s.target;
   let contact=this.strength[p]?this.rows[p]:this.lanes[s.i];
   if(this.boss?.lane===s.i&&this.boss.hp)contact=Math.max(contact,this.boss.front??.21);
   if(s.p>=1-Math.max(-.25,contact)*.84){
    this.damage(s.i,s.n,s.target);this.take(this.blues,k)
   }
  }
  if(!this.left){this.status='won';return}
  const pace=.049+this.wave*.00135+Math.min(.017,this.time*.00032);
  const buff=this.types.some((t,i)=>t===5&&this.amount[i]&&this.special[i]>0);
  for(let i=0;i<3;i++){
   const t=this.special[i]>0?this.types[i]:0;
   let rate=pace*(this.rushLane===i?1.34:1)*(buff?1.13:1);
   if(t===1&&this.time%3<.96)rate*=1.85;
   if(t===6&&this.time%3<.5)rate*=2.15;
   if(t===6&&this.shield===0&&Math.floor(this.time/5)!==Math.floor((this.time-dt)/5))this.bomb(i,.045);
   if(this.zone===3&&this.hazard===i)rate*=1.45;
   if(this.heat>0&&(this.zone===3||this.zone===0&&i===this.rushLane))rate*=1.45;
   if(this.shield>0)rate=0;
   if(t===4&&this.amount[i]&&Math.floor(this.time)!==Math.floor(this.time-dt)){
    let heal=Math.min(35,this.total-this.left);if(heal){this.strength[i*N+4]+=heal;this.amount[i]+=heal;this.left+=heal;this.events('heal',i)}
   }
   for(let k=i*N;k<i*N+N;k++){
    if(!this.strength[k])continue;
    let avg=0,count=0;
    if(k%N&&this.strength[k-1]){avg+=this.rows[k-1];count++}
    if(k%N<N-1&&this.strength[k+1]){avg+=this.rows[k+1];count++}
    this.rows[k]+=dt*(rate*this.stepRate[k]+(count?(avg/count-this.rows[k])*.56:0))
   }
   if(this.boss?.lane===i&&this.boss.hp)this.boss.front=(this.boss.front??.21)+dt*rate*.93
  }
  this.sync();
  for(let i=0;i<3;i++)if(this.lanes[i]>=1){this.breach=i;this.status='lost';break}
 }
}
if(typeof module!=='undefined')module.exports={Campaign,worlds,guns,bosses};

